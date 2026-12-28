"""Two extra experiments. Everything is still invented data.

1. Tuning. Try 1,771 ways to weigh the four factors on 200 practice datasets (seeds 5000 to 5199).
   The chosen mix is then judged by bag_model.py on 500 datasets it has never seen (seeds 1000 to 1499).
2. Hiding. What happens if some resellers learn to behave like honest clients?
Run:  python experiments.py      (after bag_model.py)
"""
import json
from pathlib import Path
import numpy as np
import pandas as pd
from joblib import Parallel, delayed
from sklearn.metrics import roc_auc_score
from bag_model import FAIR_SIGNALS, N_BAGS, N_CLIENTS, TUNED_WEIGHTS, WEIGHTS, fit_risk, measure, pct, run, score, top

FACTORS = ["spend", "loyalty", "wait", "trust"]
MIXES = np.array([(a, b, c, 20 - a - b - c) for a in range(21) for b in range(21 - a) for c in range(21 - a - b)]) * 5
MIN_WAIT = 16      # my choice: chosen clients must have waited clearly longer than under a random draw (about 12 months)


def try_mixes(now, risk):
    """Resellers, visitors' rate, locals' rate, waiting, spend and years for every mix."""
    ranks = np.c_[pct(now.spend_eur), pct(now.years_client), pct(now.months_waiting), pct(-risk)]
    chosen = np.argsort(-np.round(MIXES / 100 @ ranks.T, 9), axis=1, kind="stable")[:, :N_BAGS]
    v, col = now.visitor.to_numpy(), lambda c: now[c].to_numpy()[chosen]
    return np.c_[col("true_reseller").sum(1), v[chosen].sum(1) / v.sum(), (1 - v[chosen]).sum(1) / (1 - v).sum(),
                 col("months_waiting").mean(1), col("spend_eur").mean(1), col("years_client").mean(1)]


def richer(df):
    """The fair signals plus spend and years as a client."""
    return df[FAIR_SIGNALS].assign(log_spend=np.log(df.spend_eur.clip(lower=10)), log_years=np.log1p(df.years_client))


def practice(seed):
    now, hist, _, out, auc = run(seed)
    a, b = richer(hist), richer(now)
    a["resale_confirmed"] = hist.resale_confirmed
    risk = fit_risk(a, list(b.columns), "resale_confirmed").predict_proba(b)[:, 1]
    return (try_mixes(now, now.risk_fair_ai.to_numpy()), try_mixes(now, risk), list(out["random"].values()),
            auc["fair_ai"], roc_auc_score(now.true_reseller, risk))


def best_mix(avg, base):
    """Most spend, with no more resellers and no less loyalty than the fair AI, and a wait of at least MIN_WAIT."""
    ok = (avg[:, 0] <= base[0]) & (avg[:, 5] >= base[5]) & (avg[:, 3] >= MIN_WAIT)
    return int(np.where(ok, avg[:, 4], -1).argmax())


def find(weights):
    return int(np.where((MIXES == [round(weights[f] * 100) for f in FACTORS]).all(1))[0][0])


def hide(seed, share):
    """A share of today's resellers copy honest buying habits. The AI still learns from the old records."""
    now, hist, _, _, _ = run(seed)
    rng = np.random.default_rng(seed + 90_000)
    r = now.true_reseller.to_numpy() == 1
    hidden = r & (rng.random(N_CLIENTS) < share)
    now["repeat_buys"] = np.where(hidden, rng.poisson(0.5, N_CLIENTS), now.repeat_buys)
    now["resale_model_share"] = np.where(hidden, np.round(rng.beta(2, 4, N_CLIENTS), 2), now.resale_model_share)
    risk = fit_risk(hist, FAIR_SIGNALS, "resale_confirmed").predict_proba(now[FAIR_SIGNALS])[:, 1]
    return {"fair_ai": measure(now, top(score(now, risk)))["resellers"],
            "tuned": measure(now, top(score(now, risk, TUNED_WEIGHTS)))["resellers"],
            "spender": measure(now, top(now.spend_eur))["resellers"]}


def describe(row):
    return dict(zip(["resellers", "wait", "spend", "years"], (round(float(row[i]), 2) for i in (0, 3, 4, 5))),
                ratio=round(float(row[1] / row[2]), 3))


if __name__ == "__main__":
    here = Path(__file__).parent
    done = Parallel(n_jobs=-1)(delayed(practice)(s) for s in range(5000, 5200))
    simple, rich = (np.mean([d[k] for d in done], axis=0) for k in (0, 1))
    base = simple[find(WEIGHTS)]
    win, win_rich = best_mix(simple, base), best_mix(rich, base)      # the same limits for both models
    tuned = {f: float(MIXES[win][i]) / 100 for i, f in enumerate(FACTORS)}
    assert tuned == TUNED_WEIGHTS, f"Update TUNED_WEIGHTS in bag_model.py to {tuned}"
    shares = [0, .25, .5, .75, 1]
    hidden = [pd.DataFrame(Parallel(n_jobs=-1)(delayed(hide)(s, h) for s in range(1000, 1500))).mean().round(2).to_dict() for h in shares]
    out = {"tuned_weights": tuned, "practice": {"fair_ai": describe(base), "tuned": describe(simple[win])},
           "richer_model": {"auc_simple": round(float(np.mean([d[3] for d in done])), 3), "auc_richer": round(float(np.mean([d[4] for d in done])), 3),
                            "best_mix": MIXES[win_rich].tolist(), **describe(rich[win_rich])},
           "random": [round(float(np.mean([d[2][i] for d in done])), 2) for i in (0, 6)],
           "mixes": [[*map(int, m), round(float(a[0]), 2), round(float(a[4])), round(float(a[3]), 1)] for m, a in zip(MIXES, simple)],
           "hiding": {"share": shares, **{k: [h[k] for h in hidden] for k in hidden[0]}}}
    (here / "experiments.json").write_text(json.dumps(out, separators=(",", ":")))
    print({k: v for k, v in out.items() if k != "mixes"})
