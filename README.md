# Content Generator

A React-based tool for generating and translating love/relationship messages at scale using LLM APIs. Built with Vite + React.

## Features

- **Message Generation** — Generate thousands of messages across 16 categories (romantic, good morning, birthday, flirty, etc.) in multiple content types (quotes, messages, letters, poems, status updates).
- **CSV Translation** — Translate generated CSV content into 20+ languages using LLM models (DeepSeek V3.2, Llama 3.3 70B).
- **Batch Processing** — Generate and translate content in configurable batch sizes with progress tracking.
- **Export** — Download results as CSV files ready for database import.

## Tech Stack

- React 18 + Vite
- OpenAI-compatible API (DeepSeek, Llama via OpenRouter/compatible endpoints)
- Python scripts for offline SQL parsing and translation (`translatepy`)

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Copy the environment file and add your API keys:
   ```bash
   cp .env.example .env
   ```
   Edit `.env` with your model endpoints and API keys.

3. Start the dev server:
   ```bash
   npm run dev
   ```

## Environment Variables

| Variable | Description |
|---|---|
| `VITE_MODEL_1` | Primary model ID (e.g. `deepseek-ai/deepseek-v3.2`) |
| `VITE_KEY_1` | API key for Model 1 |
| `VITE_MODEL_2` | Secondary model ID (e.g. `meta/llama-3.3-70b-instruct`) |
| `VITE_KEY_2` | API key for Model 2 |

## Python Scripts

- **`translate_to_csv.py`** — Parses SQL inserts and translates content into multiple languages, outputting a CSV.
- **`fix_csv.py`** — Utilities for cleaning/fixing generated CSV files.

## Project Structure

```
├── love-content-generator-v2.jsx   # Main generator UI
├── csv-translator.jsx              # CSV translation UI
├── src/main.jsx                    # App entry point
├── translate_to_csv.py             # Offline SQL→CSV translator
├── translations/                   # Translation output CSVs
├── generated/                      # Generated content output
└── inserts and csvs/               # Source SQL & CSV files
```
