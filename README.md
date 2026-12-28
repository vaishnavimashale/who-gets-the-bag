# Who Gets the Bag? Fair and Explainable AI for Luxury Allocation

**A boutique has 50 bags and 500 clients who want one. This project builds an AI that suggests who to offer them to, explains why, and tests whether the choice is fair.**

![The demo site: a black vintage handbag with needlepoint roses on a deep red background, with a short description and a button for the guided tour](docs/demo.png)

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
python code/make_demo_data.py    # refreshes the demo
python tests/test_results.py     # recalculates the example separately
```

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
- The model ranks a reseller above an honest client 82% of the time on invented data. It is untested on real people.
- The data assumes that resellers spend more and are newer clients. Without that, the biggest spender rule gives them 5.9 bags, a random draw 6.0 and the fair AI 2.5.
- Equal on average is not equal every time. Visitors fall below 80% of the locals' chance in 21% of single runs with the fair AI, and 24% with a random draw.
- If every reseller learns to buy like an honest client, the fair AI gives them 4.9 bags.
- The tuned weights depend on my choice that chosen clients should have waited at least 16 months on average.
- Real use would need a legal and privacy review.

## What is in the repository

| Path | Contents |
| --- | --- |
| `code/` | The study, its data and its results |
| `demo/` | The interactive site |
| `tests/` | A separate recalculation of the example |
| `who_gets_the_bag.ipynb` | The study, step by step |
| `invented_clients.xlsx` | The clients, with weights you can change |

## Credits

Built with help from Claude, an AI assistant.

The photographs and prints in `demo/photos` are in the public domain (CC0), from Smithsonian Open Access. They do not show Orvane products, premises or clients, because Orvane is fictional.

- `bag-*.webp`: [black handbag with floral needlepoint](https://nmaahc.si.edu/object/nmaahc_2007.3.1058), [cream handbag with floral fabric](https://nmaahc.si.edu/object/nmaahc_2007.3.1097) and [brown handbag with tortoiseshell print](https://nmaahc.si.edu/object/nmaahc_2007.3.1088). Backdrops removed, shadows redrawn, and a museum tag removed from the needlepoint bag.
- `cloth-*.jpg`: close-ups of the needlepoint and floral bags above, a [floral brocade handbag](https://nmaahc.si.edu/object/nmaahc_2007.3.676) and a [paisley print handbag](https://nmaahc.si.edu/object/nmaahc_2007.3.674). Cropped.
- All bags: Collection of the Smithsonian National Museum of African American History and Culture, Gift of the Black Fashion Museum founded by Lois K. Alexander-Lane.
- `paper.jpg`: blank paper from a [French print of 1792](https://collection.cooperhewitt.org/view/objects/asitem/id/128617). Cooper Hewitt, Smithsonian Design Museum. Tinted and made to repeat.
- `plate-1.jpg` to `plate-5.jpg`: French fashion plates, 1830-1843. Cooper Hewitt. Cropped. Plates [1](https://collection.cooperhewitt.org/view/objects/asitem/id/170344), [2](https://collection.cooperhewitt.org/view/objects/asitem/id/172119), [3](https://collection.cooperhewitt.org/view/objects/asitem/id/131345), [4](https://collection.cooperhewitt.org/view/objects/asitem/id/131337), [5](https://collection.cooperhewitt.org/view/objects/asitem/id/131347).
- `chair.jpg`: [Side Chair, House of Hector Guimard, Paris, after 1909](https://collection.cooperhewitt.org/view/objects/asitem/id/115758). Cooper Hewitt, Smithsonian Design Museum, Gift of Madame Hector Guimard. Cropped.
