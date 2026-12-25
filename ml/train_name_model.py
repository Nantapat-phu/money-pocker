"""Teaches the starter model that names a category when neither past entries nor the word list know a name.

    pip install -r requirements.txt
    python ml/train_name_model.py

It writes src/domain/reading/name-model.json, which the browser reads. No entry of any user is in it.
"""

import csv
import json
from pathlib import Path

from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "ml" / "data"
WORDS = ROOT / "src" / "domain" / "reading" / "category-words.json"
MODEL = ROOT / "src" / "domain" / "reading" / "name-model.json"
INCOME = {"Allowance", "Wages", "Gift", "Other"}  # few enough for the word list alone
SURE_ENOUGH = 0.45  # the same as in src/domain/reading/guess-category.ts


def read_names(file: str) -> list[tuple[str, str]]:
    with open(DATA / file, encoding="utf-8", newline="") as rows:
        return [(row["name"].lower(), row["category"]) for row in csv.DictReader(rows)]


def main() -> None:
    words = json.loads(WORDS.read_text(encoding="utf-8"))
    examples = [(word, category) for category, list_ in words.items() if category not in INCOME for word in list_]
    examples += read_names("smart-spend-names.csv") + read_names("kaggle-names.csv")
    names, categories = zip(*examples)

    # Thai has no spaces between words, so the model looks at groups of 1 to 3 characters.
    vectorizer = TfidfVectorizer(analyzer="char_wb", ngram_range=(1, 3), sublinear_tf=True)
    model = LogisticRegression(alpha=1 / 30, max_iter=3000, class_weight="balanced")
    model.fit(vectorizer.fit_transform(names), categories)

    # Whole tenths are enough for the weights and keep the file small. The check below uses them too.
    model.coef_, model.intercept_, vectorizer.idf_ = model.coef_.round(1), model.intercept_.round(3), vectorizer.idf_.round(2)

    tests = read_names("test-names.csv")
    chances = model.predict_proba(vectorizer.transform([name for name, _ in tests]))
    guesses = [model.classes_[row.argmax()] if row.max() >= SURE_ENOUGH else None for row in chances]
    right = sum(guess == category for guess, (_, category) in zip(guesses, tests))
    print(f"{len(examples)} examples. On {len(tests)} new names: {right} right, {guesses.count(None)} not guessed, {len(tests) - right - guesses.count(None)} wrong.")

    MODEL.write_text(
        json.dumps(
            {
                "categories": list(model.classes_),
                "base": model.intercept_.tolist(),
                "groups": list(vectorizer.get_feature_names_out()),
                "rarity": vectorizer.idf_.tolist(),
                "weights": [[round(w * 10) for w in row] for row in model.coef_.tolist()],
            },
            ensure_ascii=False,
            separators=(",", ":"),
        )
        + "\n",
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
