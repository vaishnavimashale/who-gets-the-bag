"""Turns the study's results into the demo's data file, so no number is typed by hand."""
import json
from pathlib import Path
import numpy as np
import pandas as pd
from bag_model import pct
here = Path(__file__).parent
extra = json.loads((here / "experiments.json").read_text())
d, res = pd.read_csv(here / "clients.csv"), json.loads((here / "results.json").read_text())
cols = [d.visitor, d.true_reseller, d.spend_eur, d.years_client, d.months_waiting,
        *[pd.Series(pct(x)).round(1) for x in (d.spend_eur, d.years_client, d.months_waiting, -d.risk_first_ai, -d.risk_fair_ai)],
        (d.risk_fair_ai * 100).round(1)]
rows = [[x.item() if hasattr(x, "item") else x for x in r] for r in zip(*cols)]
out = {"clients": rows, "random": [int(i) for i in np.argsort(d.draw.to_numpy())[:150]], "seed": res["example_seed"], "example": res["example"],
       "repeated": res["repeated"], "flat": res["without_assumptions"],
       "mixes": extra["mixes"], "practiceRandom": extra["random"], "hiding": extra["hiding"]}
(here.parent / "demo" / "data.js").write_text("// Made by code/make_demo_data.py. Every client is invented.\nconst DATA=" + json.dumps(out, separators=(",", ":")) + ";\n")
