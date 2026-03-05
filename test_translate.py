#!/usr/bin/env python3
"""Test translation with first 2 rows"""
import csv, re, time
from pathlib import Path
from translatepy import Translator

SQL_FILE = Path(__file__).parent / "inserts and csvs" / "Amour-content-3160-en.sql"
OUT_CSV  = Path(__file__).parent / "inserts and csvs" / "Amour-content-multilang.csv"

LANGUAGES = {"en": None, "es": "Spanish", "fr": "French", "it": "Italian", 
             "tr": "Turkish", "ar": "Arabic", "pt": "Portuguese"}

ROW_RE = re.compile(
    r"\(\s*'((?:[^']|'')*)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*'([^']*)'\s*,\s*(true|false)\s*\)",
    re.DOTALL,
)

text = SQL_FILE.read_text("utf-8")
rows = [{"content": m.group(1).replace("''","'"), "content_type": m.group(2), 
         "category": m.group(3), "is_premium": m.group(5)} for m in ROW_RE.finditer(text)]
print(f"Parsed {len(rows)} rows, testing with first 2...")

translator = Translator()
FIELDNAMES = ["content", "content_type", "category", "language", "is_premium"]

with open(OUT_CSV, "w", encoding="utf-8", newline="") as f:
    writer = csv.DictWriter(f, fieldnames=FIELDNAMES)
    writer.writeheader()
    for row in rows[:2]:
        en = row["content"]
        for lc, lang_name in LANGUAGES.items():
            content = en if lang_name is None else translator.translate(en, lang_name).result
            writer.writerow({"content": content, "content_type": row["content_type"], 
                             "category": row["category"], "language": lc, "is_premium": row["is_premium"]})
        print(f"  Done: {en[:50]}...")
print("Test complete!")
