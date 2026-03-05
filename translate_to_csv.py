#!/usr/bin/env python3
"""
Parse Amour-content-3160-en.sql, translate the content column into
Spanish, French, Italian, Turkish, Arabic, and Portuguese.

Outputs CSV ready for import into love_content table:
  content, content_type, category, language, is_premium

Uses translatepy which has multiple fallback translation services.
Processes sequentially to avoid rate limiting. Saves each row immediately -> resumable.
"""

import csv
import re
import time
from pathlib import Path

from translatepy import Translator
from tqdm import tqdm

SQL_FILE   = Path(__file__).parent / "inserts and csvs" / "Amour-content-3160-en.sql"
OUT_CSV    = Path(__file__).parent / "inserts and csvs" / "Amour-content-multilang.csv"

# Language code -> translatepy language name
LANGUAGES = {
    "en": None,  # No translation needed
    "es": "Spanish",
    "fr": "French",
    "it": "Italian",
    "tr": "Turkish",
    "ar": "Arabic",
    "pt": "Portuguese",
}

ROW_DELAY  = 0.3   # seconds between rows
RETRY      = 4
RETRY_WAIT = 3

# Parse SQL
ROW_RE = re.compile(
    r"\(\s*'((?:[^']|'')*)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*(true|false)\s*\)",
    re.DOTALL,
)

def parse_sql(path: Path) -> list:
    text = path.read_text(encoding="utf-8")
    return [
        {
            "content":      m.group(1).replace("''", "'"),
            "content_type": m.group(2),
            "category":     m.group(3),
            "is_premium":   m.group(5),
        }
        for m in ROW_RE.finditer(text)
    ]

# Single translation with retries
translator = Translator()

def translate_one(text: str, target_lang: str) -> str:
    for attempt in range(1, RETRY + 1):
        try:
            result = translator.translate(text, target_lang)
            return result.result if result and result.result else text
        except Exception as e:
            if attempt == RETRY:
                tqdm.write(f"  [warn] {target_lang}: {e}")
                return text
            time.sleep(RETRY_WAIT * attempt)
    return text

# CSV matches love_content table schema
FIELDNAMES = ["content", "content_type", "category", "language", "is_premium"]

def load_done_count(path: Path) -> int:
    """Count completed source rows (each source row = 7 CSV rows, one per language)."""
    if not path.exists():
        return 0
    with open(path, encoding="utf-8", newline="") as f:
        csv_rows = sum(1 for _ in csv.DictReader(f))
    return csv_rows // len(LANGUAGES)  # 7 CSV rows per source row

def main():
    print("Parsing SQL ...")
    rows = parse_sql(SQL_FILE)
    print(f"  Found {len(rows)} rows.")

    done = load_done_count(OUT_CSV)
    todo = rows[done:]
    print(f"  Already done : {done}")
    print(f"  Remaining    : {len(todo)}")

    if not todo:
        print("Nothing to do - CSV is already complete.")
        return

    mode = "a" if done else "w"
    with open(OUT_CSV, mode, encoding="utf-8", newline="") as f:
        writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
        if mode == "w":
            writer.writeheader()

        for row in tqdm(todo, desc="Rows", unit="row"):
            en_content = row["content"]
            
            # Write one row per language (7 total)
            for lang_code, lang_name in LANGUAGES.items():
                if lang_name is None:
                    # English - no translation needed
                    content = en_content
                else:
                    # Translate to target language
                    content = translate_one(en_content, lang_name)
                
                writer.writerow({
                    "content":      content,
                    "content_type": row["content_type"],
                    "category":     row["category"],
                    "language":     lang_code,
                    "is_premium":   row["is_premium"],
                })
            
            f.flush()  # save after each source row (7 CSV rows)
            time.sleep(ROW_DELAY)

    print(f"\nDone! -> {OUT_CSV}")
    print(f"  Source rows: {done + len(todo)}")
    print(f"  CSV rows:    {(done + len(todo)) * len(LANGUAGES)}")

if __name__ == "__main__":
    main()
