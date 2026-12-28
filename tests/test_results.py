"""Recalculates the saved example without using the project's own scoring code.
Run:  python tests/test_results.py
"""
import csv
import json
from pathlib import Path

CODE = Path(__file__).resolve().parent.parent / "code"
ROWS = list(csv.DictReader(open(CODE / "clients.csv")))
RESULTS = json.loads((CODE / "results.json").read_text())["example"]
PICKS = json.loads((CODE / "picks.json").read_text())


def column(name):
    return [float(r[name]) for r in ROWS]


def rank(values):
    n = len(values)
    return [(sum(b < a for b in values) + 0.5 * sum(b == a for b in values)) / n * 100 for a in values]


def test_rankings_and_fairness():
    spend, years, wait = rank(column("spend_eur")), rank(column("years_client")), rank(column("months_waiting"))
    visitor = [int(r["visitor"]) for r in ROWS]
    for rule in ["first_ai", "signal_fix", "label_fix", "fair_ai", "tuned"]:
        w1, w2, w3, w4 = (.40, .25, .15, .20) if rule == "tuned" else (.30, .25, .25, .20)
        trust = rank([-x for x in column("risk_fair_ai" if rule == "tuned" else "risk_" + rule)])
        score = [round(w1 * a + w2 * b + w3 * c + w4 * d, 9) for a, b, c, d in zip(spend, years, wait, trust)]
        top = sorted(range(len(ROWS)), key=lambda i: (-score[i], i))[:50]
        assert sorted(top) == sorted(PICKS[rule]), rule
        v = sum(visitor[i] for i in top) / sum(visitor)
        l = sum(1 - visitor[i] for i in top) / (len(ROWS) - sum(visitor))
        assert abs(v / l - RESULTS[rule]["ratio"]) < 1e-9, rule



def test_page_quotes_the_saved_checks():
    r = json.loads((CODE / "robustness.json").read_text())
    page = (CODE.parent / "demo" / "index.html").read_text(encoding="utf-8")
    block = page[page.index('id="checks"'):page.index('id="cost-part"')]
    real, shares = r["real"]["rules"], [r["planted"]["first_ai"][i]["ratio"] for i in (0, 2, 4)]
    shares += [r["models"][m]["ratio"] for m in ("first_ai_boosted", "first_ai_simple")]
    for x in shares:
        assert f"{x * 100:.0f}%" in block, x
    for x in (real["spender"]["ratio"], real["score"]["ratio"], real["score"]["ratio_lo"], real["score"]["ratio_hi"]):
        assert f"{x:.1f}" in block, x
    assert f"{r['real']['customers']:,}" in block


if __name__ == "__main__":
    test_rankings_and_fairness()
    test_page_quotes_the_saved_checks()
    print("All rankings and fairness ratios match.")
