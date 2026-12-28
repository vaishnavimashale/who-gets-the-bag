# Who Gets the Bag? Fair and Explainable AI for Luxury Allocation

**A boutique has 50 bags and 500 clients who want one. This project builds an AI that suggests who to offer them to, explains why, and tests whether the choice is fair.**

![The demo site: people cut from 19th-century fashion prints circle one enormous black handbag with needlepoint roses, on a pink background](docs/demo.png)

Project for an MSc in AI for Business Transformation. Python, scikit-learn, JavaScript.

> **All data is invented.** Maison Orvane, its clients and its sales do not exist. The results show how the method behaves in a simulation, not how any real brand behaves.

## The finding

The first AI gave visitors only 66% of the chance that local clients had, even though it was never told where anyone lives. Two things misled it:

- **Biased records.** Staff had wrongly suspected honest visitors of reselling far more often than honest locals.
- **A stand-in signal.** Visitors contact more boutiques, so that number gave them away.

Training on confirmed resales and dropping that signal restored equal chances on average.

| Rule | Bags to resellers, out of 50 | Visitors' chance compared with locals' | Average spend of chosen clients |
| --- | ---: | ---: | ---: |
| Biggest spender | 11.0 | 100% | €47,497 |
| Random draw | 6.0 | 98% | €15,423 |
| First AI | 1.8 | 66% | €30,444 |
| Fair AI | 1.7 | 100% | €30,446 |
| **Tuned AI** | **1.7** | **100%** | **€34,222** |

Averages over 500 invented datasets. The tuned AI is the fair AI with better weights, chosen on 200 separate practice datasets. Its clients spend 12% more, but have waited 3.5 months less.

![Every mix of weights plotted by average spend and bags to resellers, with the fair and tuned AI marked](docs/weights.png)

## Does it hold up?

- **Without planted unfairness**, the first AI gives visitors 99% of the locals' chance. The gap grows steadily with the unfairness in the records, down to 66%.
- **A stronger model does not help.** Gradient boosting let 1.8 bags reach resellers instead of 1.7, and trained on the unfair records it gave visitors 58% instead of 66%.
- **On real shoppers**, the same scoring was tried on 3,345 customers of a UK online gift shop, choosing 1 in 10. The records do not say who resells, so the model predicted who would buy again, and waiting time was left out.

| Rule on real shoppers | Overseas customers' chance compared with UK customers' | Likely range (90%) | Bought again within three months |
| --- | ---: | ---: | ---: |
| Biggest spender | 208% | 166% to 254% | 90% |
| Fair scoring | 107% | 79% to 137% | 94% |

This tests the ranking and the fairness check on real people. It does not test whether the AI can spot resellers.

## Try the demo

Download the repository and open `demo/index.html` in a browser. Press **Take the tour** for a six-step guide. The site has four parts:

1. **Choose:** compare five rules for 10 to 150 bags, and look up any client to see what would change the answer.
2. **Decide:** act as the manager, with a ranked queue, written reasons and a decision log.
3. **Test:** see how the first AI treated visitors unfairly, what fixed it, and what happens when resellers learn to hide.
4. **Cost:** compare what each rule gives up, try any of 1,771 weight mixes, and estimate whether a pilot would pay for itself.

## Run the study

```bash
pip install -r requirements.txt
python code/bag_model.py         # data and main results
python code/experiments.py       # weight tuning and hiding resellers
python code/robustness.py        # stronger model, no planted unfairness
python code/make_demo_data.py    # refreshes the demo
python tests/test_results.py     # recalculates the example separately
```

To repeat the real-shopper check, download [Online Retail](https://archive.ics.uci.edu/dataset/352/online+retail), save it as CSV, and add its path: `python code/robustness.py online-retail.csv`.

Or open `who_gets_the_bag.ipynb`, which explains each step.

## How it works

1. Invent 500 clients and 4,000 past sales.
2. Estimate resale risk with logistic regression.
3. Rank clients on spend, loyalty, waiting time and low resale risk.
4. Measure resellers, spend, waiting time and equal chances for each rule, over 500 datasets.

| | Spend | Loyalty | Waiting | Low resale risk |
| --- | ---: | ---: | ---: | ---: |
| Fair AI | 30% | 25% | 25% | 20% |
| Tuned AI | 40% | 25% | 15% | 20% |

The written reasons come from fixed rules based on the score, not from a chatbot. A manager always makes the final decision.

## Limits

- I planted the unfairness on purpose, to test whether the method finds and fixes it.
- The model ranks a reseller above an honest client 82% of the time on invented data. It is untested on real resellers.
- The data assumes that resellers spend more and are newer clients. Without that, the biggest spender rule gives them 5.9 bags, a random draw 6.0 and the fair AI 2.5.
- Equal on average is not equal every time. Visitors fall below 80% of the locals' chance in 21% of single runs with the fair AI, and 24% with a random draw.
- If every reseller learns to buy like an honest client, the fair AI gives them 4.9 bags.
- The tuned weights depend on my choice that chosen clients should have waited at least 16 months on average.
- The real shoppers are gift-shop customers, many of them wholesalers, not luxury clients. Their spending varies far more than in the invented data.
- No interviews or user tests have been done yet.
- Real use would need a legal and privacy review.

## Research behind it

- Barocas, S. and Selbst, A. D. (2016). [Big Data's Disparate Impact](https://papers.ssrn.com/abstract=2477899). *California Law Review*, 104, 671. How unfair records and stand-in signals make a model unfair.
- Obermeyer, Z., Powers, B., Vogeli, C. and Mullainathan, S. (2019). [Dissecting racial bias in an algorithm used to manage the health of populations](https://doi.org/10.1126/science.aax2342). *Science*, 366(6464), 447-453. A real case of learning from the wrong label.
- Rudin, C. (2019). [Stop explaining black box machine learning models for high stakes decisions and use interpretable models instead](https://doi.org/10.1038/s42256-019-0048-x). *Nature Machine Intelligence*, 1(5), 206-215. Why this project uses a simple, readable model.
- Kapferer, J.-N. (2012). [Abundant rarity: The key to luxury growth](https://doi.org/10.1016/j.bushor.2012.04.002). *Business Horizons*, 55(5), 453-462. How luxury brands use rarity as they grow.
- Lewis, T. L. and Haas, B. (2014). [Managing an iconic old luxury brand in a new luxury economy: Hermès handbags in the US market](https://doi.org/10.1386/gfb.1.167_1). *Global Fashion Brands: Style, Luxury & History*, 167-178. Scarcity, purchase history and resale.

## What is in the repository

| Path | Contents |
| --- | --- |
| `code/` | The study, its data and its results |
| `demo/` | The interactive site |
| `tests/` | A separate recalculation of the example |
| `who_gets_the_bag.ipynb` | The study, step by step |
| `invented_clients.xlsx` | The clients, with weights you can change |

## Credits

Real-shopper check: Chen, D. (2015). [Online Retail](https://doi.org/10.24432/C5BW33) [Dataset]. UCI Machine Learning Repository, CC BY 4.0. Only summary results are stored here.

The photographs and prints in `demo/photos` are in the public domain (CC0), from Smithsonian Open Access. They do not show Orvane products, premises or clients, because Orvane is fictional.

- `bag-*.webp`: [black handbag with floral needlepoint](https://nmaahc.si.edu/object/nmaahc_2007.3.1058), [cream handbag with floral fabric](https://nmaahc.si.edu/object/nmaahc_2007.3.1097) and [brown handbag with tortoiseshell print](https://nmaahc.si.edu/object/nmaahc_2007.3.1088). Backdrops removed, shadows redrawn, and a museum tag removed from the needlepoint bag.
- All bags: Collection of the Smithsonian National Museum of African American History and Culture, Gift of the Black Fashion Museum founded by Lois K. Alexander-Lane.
- `cursor*.png`: drawn for this project.
- `figure-*.webp`: people cut out from fashion prints at Cooper Hewitt, Smithsonian Design Museum. Costume Parisien: [1807](https://collection.cooperhewitt.org/view/objects/asitem/id/168679), [1807](https://collection.cooperhewitt.org/view/objects/asitem/id/168655), [1815](https://collection.cooperhewitt.org/view/objects/asitem/id/168827), [1818](https://collection.cooperhewitt.org/view/objects/asitem/id/105362). Modes de Paris, 1830: [parasol](https://collection.cooperhewitt.org/view/objects/asitem/id/131337), [shawl](https://collection.cooperhewitt.org/view/objects/asitem/id/170344). Paris, 1851: [top hat and four women](https://collection.cooperhewitt.org/view/objects/asitem/id/131366). Europe, 19th century: [men in checked trousers](https://collection.cooperhewitt.org/view/objects/asitem/id/100183), [five women](https://collection.cooperhewitt.org/view/objects/asitem/id/100185).
