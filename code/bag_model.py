"""Who gets the bag?  A fair-allocation study on invented data.

Maison Orvane, every client and every sale here are made up.
Run:  python bag_model.py      (writes the results and data files next to this script)
"""
import json
from pathlib import Path
import numpy as np
import pandas as pd
from joblib import Parallel, delayed
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import roc_auc_score
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler

WEIGHTS = {"spend": 0.30, "loyalty": 0.25, "wait": 0.25, "trust": 0.20}
# Found by code/experiments.py on 200 practice datasets, never on the 500 datasets used for the results.
TUNED_WEIGHTS = {"spend": 0.40, "loyalty": 0.25, "wait": 0.15, "trust": 0.20}
N_CLIENTS, N_BAGS, N_HISTORY = 500, 50, 4000
VISITOR_SHARE, RESELLER_RATE = 0.40, 0.12      # the reseller rate is the SAME in both groups
ALL_SIGNALS = ["repeat_buys", "resale_model_share", "boutiques_contacted"]
FAIR_SIGNALS = ["repeat_buys", "resale_model_share"]   # leaves out the stand-in for "visitor"


def make_clients(n, rng, typical=True):
    """Invent n clients. If typical, resellers spend more and are newer clients. Both are assumptions."""
    visitor = rng.random(n) < VISITOR_SHARE
    reseller = rng.random(n) < RESELLER_RATE
    # Resellers tend to be newer clients. Long-standing clients have usually spent more.
    years = np.round(rng.gamma(1.6, np.where(reseller & typical, 2.0, 3.4)), 1)
    spend = np.exp(rng.normal(8.7 + 0.35 * np.log1p(years) + 0.5 * (reseller & typical), 0.75))
    return pd.DataFrame({
        "visitor": visitor.astype(int),
        "true_reseller": reseller.astype(int),
        "spend_eur": np.round(spend, -1).astype(int),
        "years_client": years,
        # Most people joined the list recently. Nobody waits more than five years.
        "months_waiting": np.minimum(60, rng.gamma(1.5, 8.0, n)).round().astype(int),
        # Honest clients also buy a model twice, for example as a gift, so the signals overlap.
        "repeat_buys": rng.poisson(0.5 + 0.8 * reseller),
        "resale_model_share": np.round(rng.beta(2 + 1.2 * reseller, 4 - 1.0 * reseller), 2),
        # Travellers naturally contact more boutiques, so this quietly stands in for "visitor".
        "boutiques_contacted": 1 + rng.poisson(0.5 + 1.5 * visitor + 0.5 * reseller),
    })


def add_history_labels(df, rng):
    """Two kinds of past record. Staff suspicion is unfair to visitors ON PURPOSE."""
    r, v, u = df.true_reseller == 1, df.visitor == 1, rng.random(len(df))
    df["staff_suspected"] = np.where(r, u < 0.75, np.where(v, u < 0.18, u < 0.03)).astype(int)
    df["resale_confirmed"] = (r & (rng.random(len(df)) < 0.60)).astype(int)
    return df


def fit_risk(history, signals, label):
    return make_pipeline(StandardScaler(), LogisticRegression()).fit(history[signals], history[label])


def pct(x):
    """Percentile rank from 0 to 100 (ties share the average rank)."""
    return (pd.Series(x).rank(method="average").to_numpy() - 0.5) / len(x) * 100


def score(df, risk, w=WEIGHTS):
    return (w["spend"] * pct(df.spend_eur) + w["loyalty"] * pct(df.years_client)
            + w["wait"] * pct(df.months_waiting) + w["trust"] * pct(-np.asarray(risk)))


def top(values, k=N_BAGS):
    """Row numbers of the k highest values. Equal values keep the client-list order."""
    return np.argsort(-np.round(np.asarray(values, dtype=float), 9), kind="stable")[:k]


def measure(df, chosen):
    c = df.iloc[chosen]
    v, l = (df.visitor == 1).sum(), (df.visitor == 0).sum()
    rv, rl = (c.visitor == 1).sum() / v, (c.visitor == 0).sum() / l
    return {"resellers": int(c.true_reseller.sum()), "visitor_rate": rv * 100, "local_rate": rl * 100,
            "ratio": rv / rl if rl else np.nan, "wait": c.months_waiting.mean(),
            "years": c.years_client.mean(), "spend": c.spend_eur.mean()}


def run(seed, typical=True):
    rng = np.random.default_rng(seed)
    hist = add_history_labels(make_clients(N_HISTORY, rng, typical), rng)
    now = make_clients(N_CLIENTS, rng, typical)
    risks = {
        "first_ai": (ALL_SIGNALS, "staff_suspected"),
        "signal_fix": (FAIR_SIGNALS, "staff_suspected"),
        "label_fix": (ALL_SIGNALS, "resale_confirmed"),
        "fair_ai": (FAIR_SIGNALS, "resale_confirmed"),
    }
    out, picks, auc = {}, {}, {}
    for name, (sig, lab) in risks.items():
        p = fit_risk(hist, sig, lab).predict_proba(now[sig])[:, 1]
        now["risk_" + name] = p
        auc[name] = roc_auc_score(now.true_reseller, p)
        now["score_" + name] = score(now, p)
        picks[name] = top(now["score_" + name])
    now["score_tuned"] = score(now, now.risk_fair_ai, TUNED_WEIGHTS)   # same model as the fair AI, new weights
    picks["tuned"] = top(now.score_tuned)
    picks["spender"] = top(now.spend_eur)
    now["draw"] = np.argsort(rng.permutation(N_CLIENTS))   # each client's place in the random draw
    picks["random"] = np.argsort(now.draw.to_numpy())[:N_BAGS]
    for k, i in picks.items():
        out[k] = measure(now, i)
    return now, hist, picks, out, auc


def repeat(n=500, typical=True):
    seeds, rows = range(1000, 1000 + n), []
    for s, (_, _, _, out, auc) in zip(seeds, Parallel(n_jobs=-1)(delayed(run)(s, typical) for s in seeds)):
        rows += [{"seed": s, "rule": k, "auc": auc.get(k), **m} for k, m in out.items()]
    return pd.DataFrame(rows)


def summary(rep):
    """Pooled ratio = average visitor rate / average local rate, so small samples don't distort it."""
    g, out = rep.groupby("rule"), {}
    for k, d in g:
        out[k] = {m: round(float(d[m].mean()), 3) for m in ["resellers", "visitor_rate", "local_rate", "wait", "years", "spend"]}
        out[k]["ratio"] = round(float(d.visitor_rate.mean() / d.local_rate.mean()), 3)
        out[k]["ratio_lo"], out[k]["ratio_hi"] = (round(float(q), 3) for q in d.ratio.quantile([.05, .95]))
        out[k]["resellers_lo"], out[k]["resellers_hi"] = (float(q) for q in d.resellers.quantile([.05, .95]))
        out[k]["below_080"] = round(float((d.ratio < 0.8).mean()), 3)
        if d.auc.notna().any():
            out[k]["auc"] = round(float(d.auc.mean()), 3)
    return out


def typical_seed(rep):
    """The demo shows the run closest to the 500-run averages, so it is neither lucky nor unlucky."""
    wide = rep.pivot(index="seed", columns="rule", values=["ratio", "resellers"])
    gap = 0
    for rule in ["first_ai", "fair_ai", "spender"]:
        d = rep[rep.rule == rule]
        pooled = d.visitor_rate.mean() / d.local_rate.mean()
        gap = gap + ((wide["ratio"][rule] - pooled) / d.ratio.std()) ** 2
        gap = gap + ((wide["resellers"][rule] - d.resellers.mean()) / d.resellers.std()) ** 2
    return int(gap.idxmin())


if __name__ == "__main__":
    here = Path(__file__).parent
    rep, flat = repeat(500), repeat(500, typical=False)
    seed = typical_seed(rep)
    now, hist, picks, out, auc = run(seed)
    res = {"example_seed": seed, "example": out, "example_auc": auc, "repeated": summary(rep), "without_assumptions": summary(flat)}
    (here / "results.json").write_text(json.dumps(res, indent=1, default=float))
    now.insert(0, "client_id", [f"C{i + 1:03d}" for i in range(len(now))])
    now.to_csv(here / "clients.csv", index=False)
    hist.to_csv(here / "past_sales.csv", index=False)
    rep.round(4).to_csv(here / "repeated_runs.csv", index=False)
    (here / "picks.json").write_text(json.dumps({k: [int(i) for i in v] for k, v in picks.items()}))
    print(pd.DataFrame(res["repeated"]).T.to_string())
    print(pd.DataFrame(res["example"]).T.to_string())
    print(pd.DataFrame(res["without_assumptions"]).T[["resellers", "ratio"]].to_string())
