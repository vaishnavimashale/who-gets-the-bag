"""Three checks on the study's weak points.

1. Does a stronger model (gradient boosting) do better than logistic regression?
2. What does the first AI do when less unfairness, or none, is planted in the records?
3. Does the method behave on REAL shoppers? Needs the UCI "Online Retail" file:
   python code/robustness.py path/to/online-retail.csv
   (https://archive.ics.uci.edu/dataset/352/online+retail, saved as CSV)
Without the file, the saved real-data result is kept.
"""
import json
import sys
from pathlib import Path
import numpy as np
import pandas as pd
from joblib import Parallel, delayed
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import StratifiedKFold, cross_val_predict
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from bag_model import (ALL_SIGNALS, FAIR_SIGNALS, N_CLIENTS, N_HISTORY, add_history_labels, fit_risk,
                       make_clients, measure, pct, run, score, top)

STRENGTHS = [0, .25, .5, .75, 1]


def boosted():
    return HistGradientBoostingClassifier(max_iter=100, learning_rate=.05, max_leaf_nodes=8, random_state=0)


def stronger(seed):
    """Same clients, same signals, same labels: only the model changes."""
    now, hist, _, _, _ = run(seed)
    out = {}
    for name, sig, lab in [("first_ai", ALL_SIGNALS, "staff_suspected"), ("fair_ai", FAIR_SIGNALS, "resale_confirmed")]:
        models = {"simple": fit_risk(hist, sig, lab), "boosted": boosted().fit(hist[sig], hist[lab])}
        for kind, m in models.items():
            p = m.predict_proba(now[sig])[:, 1]
            out[f"{name}_{kind}"] = {"auc": roc_auc_score(now.true_reseller, p), **measure(now, top(score(now, p)))}
    return out


def planted(seed, strength):
    """Strength 1 is the unfairness used in the study. Strength 0 treats visitors and locals alike."""
    rng = np.random.default_rng(seed + 200_000)

    def soften(df):
        df["boutiques_contacted"] = 1 + rng.poisson(0.5 + 1.5 * strength * df.visitor + 0.5 * df.true_reseller)
        return df
    hist = add_history_labels(soften(make_clients(N_HISTORY, rng)), rng)
    u, wrongly = rng.random(len(hist)), 0.03 + 0.15 * strength * hist.visitor
    hist["staff_suspected"] = np.where(hist.true_reseller == 1, u < 0.75, u < wrongly).astype(int)
    now = soften(make_clients(N_CLIENTS, rng))
    out = {}
    for name, sig, lab in [("first_ai", ALL_SIGNALS, "staff_suspected"), ("fair_ai", FAIR_SIGNALS, "resale_confirmed")]:
        out[name] = measure(now, top(score(now, fit_risk(hist, sig, lab).predict_proba(now[sig])[:, 1])))
    return out


def pool(rows, key):
    d = pd.DataFrame([r[key] for r in rows]).mean()
    out = {"resellers": round(d.resellers, 2), "ratio": round(d.visitor_rate / d.local_rate, 3), "spend": round(d.spend)}
    return {**out, "auc": round(d.auc, 3)} if "auc" in d else out


def real_shoppers(path):
    """Real customers of a UK online gift shop, 2010 to 2011. Nobody in this file is a known reseller, so the
    model predicts something the file does record: whether a customer buys again in the last three months."""
    d = pd.read_csv(path).dropna(subset=["CustomerID"])
    d["t"] = pd.to_datetime(d.InvoiceDate, format="%m/%d/%Y %H:%M")
    d["value"] = d.Quantity * d.UnitPrice
    d = d[d.Country != "Unspecified"]
    cut = pd.Timestamp("2011-09-09")
    past, later = d[d.t < cut], d[(d.t >= cut) & (d.Quantity > 0)]
    bought = past[past.Quantity > 0]
    c = pd.DataFrame({"spend": past.groupby("CustomerID").value.sum(),           # cancelled orders taken off
                      "days_client": (cut - bought.groupby("CustomerID").t.min()).dt.days,
                      "days_since_last": (cut - bought.groupby("CustomerID").t.max()).dt.days,
                      "orders": bought.groupby("CustomerID").InvoiceNo.nunique(),
                      "overseas": (past.groupby("CustomerID").Country.first() != "United Kingdom").astype(int)}).dropna()
    c = c[c.spend > .005]                 # fully cancelled customers add up to almost, but not exactly, zero
    c["returned"] = c.index.isin(later.CustomerID).astype(int)
    signals, folds = ["orders", "days_since_last"], StratifiedKFold(10, shuffle=True, random_state=0)
    models = {"simple": make_pipeline(StandardScaler(), LogisticRegression()), "boosted": boosted()}
    p = {k: cross_val_predict(m, c[signals], c.returned, cv=folds, method="predict_proba")[:, 1] for k, m in models.items()}
    k = round(len(c) / 10)                                                       # 1 in 10, as in the study
    mix = (30 * pct(c.spend) + 25 * pct(c.days_client) + 20 * pct(p["simple"])) / 75   # the fair AI's weights, without waiting time
    rules = {"spender": top(c.spend, k), "score": top(mix, k)}

    def ratio(over, chosen):
        return chosen[over == 1].mean() / chosen[over == 0].mean()
    out, rng, over = {}, np.random.default_rng(0), c.overseas.to_numpy()
    for name, i in rules.items():
        chosen = np.zeros(len(c)); chosen[i] = 1
        draws = [rng.integers(0, len(c), len(c)) for _ in range(2000)]
        lo, hi = np.quantile([ratio(over[j], chosen[j]) for j in draws], [.05, .95])
        out[name] = {"ratio": round(ratio(over, chosen), 3), "ratio_lo": round(lo, 3), "ratio_hi": round(hi, 3),
                     "returned": round(c.returned.iloc[i].mean(), 3), "spend": round(c.spend.iloc[i].mean())}
    return {"customers": len(c), "overseas": int(over.sum()), "chosen": k, "returned_all": round(c.returned.mean(), 3),
            "returned_overseas": round(c.returned[over == 1].mean(), 3), "returned_uk": round(c.returned[over == 0].mean(), 3),
            "auc": {n: round(roc_auc_score(c.returned, q), 3) for n, q in p.items()},
            "log_spend_spread": round(float(np.log(c.spend).std()), 2), "rules": out}


if __name__ == "__main__":
    file = Path(__file__).parent / "robustness.json"
    seeds = range(1000, 1500)
    s = Parallel(n_jobs=-1)(delayed(stronger)(i) for i in seeds)
    res = {"models": {k: pool(s, k) for k in s[0]}, "planted": {"strength": STRENGTHS}}
    for rule in ("first_ai", "fair_ai"):
        res["planted"][rule] = []
    for q in STRENGTHS:
        rows = Parallel(n_jobs=-1)(delayed(planted)(i, q) for i in seeds)
        for rule in ("first_ai", "fair_ai"):
            res["planted"][rule].append(pool(rows, rule))
    old = json.loads(file.read_text()) if file.exists() else {}
    res["real"] = real_shoppers(sys.argv[1]) if len(sys.argv) > 1 else old.get("real")
    file.write_text(json.dumps(res, indent=1, default=float))
    print(json.dumps(res, indent=1, default=float))
