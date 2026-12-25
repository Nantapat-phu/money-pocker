# The two models

Small models, trained with scikit-learn. Neither one calls an outside service.

## Forecast

[`forecast.py`](forecast.py) works out how much a user will still spend on wants this month. Each user gets a ridge regression of their own, taught again every night. It sees nothing but daily totals: no names, no categories, no notes.

For each day it knows the weekday, the part of the month, the days since money last came in, and the average of the seven days before.

It has to earn its place. Every night both the model and the plain daily average are tried on days that are already over, knowing only what was known then. The model is used after 60 days of entries, and only when it was closer. A tie goes to the average, because that is easier to explain.

[`api/forecast.py`](../api/forecast.py) is the endpoint. The schedule in the database calls the site at night, and the site calls this.

## Category guess

[`train_name_model.py`](train_name_model.py) teaches a model to put a name such as "iced tea" in a category. It looks at groups of one to three letters, because Thai has no spaces between words.

It is the last of three steps. The site first looks at how the user logged that name before, then in a list of words, and only then asks the model. The model runs in the browser, so guessing sends nothing anywhere.

On 66 names it had not seen, in [`test-names.csv`](data/test-names.csv), it got 38 right and 2 wrong, and made no guess for 26.

```bash
pip install -r requirements.txt
python ml/train_name_model.py
```

This writes `src/domain/reading/name-model.json` and prints the result on the test names.

## Training data

| File | From | Licence |
|---|---|---|
| `src/domain/reading/category-words.json` | Written for this site | |
| `data/smart-spend-names.csv` | [smart-spend](https://github.com/puttibenz/smart-spend) | [MIT](data/smart-spend-names.LICENSE.txt) |
| `data/kaggle-names.csv` | [Personal Expense Classification Dataset](https://www.kaggle.com/datasets/sahideseker/personal-expense-classification-dataset) | [CC BY-SA 4.0](data/kaggle-names.LICENSE.txt) |

No entry of any user is in it.
