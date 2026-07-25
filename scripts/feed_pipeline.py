#!/usr/bin/env python3
"""
Feed Content Pipeline — Faro Knowledge Feed
=============================================
Scrapes Wikipedia (free, no API key) to populate knowledge_posts
for the TikTok-style educational feed.
Stores the Wikipedia article's main image URL in image_base64
so the feed shows real photos, not placeholders.

Usage:
    python scripts/feed_pipeline.py --lang en --count 10
    python scripts/feed_pipeline.py --lang pt --count 5 --category SCIENCE
    python scripts/feed_pipeline.py --all-langs --count 3
    python scripts/feed_pipeline.py --all-langs --count 3 --add-images

No AI, no paid APIs. Just Wikipedia + direct DB insert.
"""

import os
import sys
import json
import random
import argparse
import urllib.request
import urllib.error
import urllib.parse
import time

import psycopg2
from dotenv import load_dotenv

load_dotenv()

DATABASE_URL = os.getenv("DATABASE_URL")
if not DATABASE_URL:
    print("[ERRO] DATABASE_URL não encontrada no .env.local")
    sys.exit(1)

# ============================================================
# LANGUAGES SUPPORTED
# ============================================================
LANGUAGES = {
    "en": "English",
    "es": "Spanish",
    "fr": "French",
    "pt": "Portuguese",
    "de": "German",
    "it": "Italian",
    "ja": "Japanese",
    "ko": "Korean",
    "zh": "Mandarin",
    "ru": "Russian",
    "ar": "Arabic",
    "nl": "Dutch",
}

# ============================================================
# CATEGORY MAPPING
# Wikipedia categories -> our 5 categories
# ============================================================
WIKI_CATEGORY_MAP = {
    "technology": "TECHNOLOGY",
    "computing": "TECHNOLOGY",
    "engineering": "TECHNOLOGY",
    "electronics": "TECHNOLOGY",
    "software": "TECHNOLOGY",
    "internet": "TECHNOLOGY",
    "artificial intelligence": "TECHNOLOGY",
    "telecommunications": "TECHNOLOGY",
    "robotics": "TECHNOLOGY",
    "history": "HISTORY",
    "historical": "HISTORY",
    "ancient": "HISTORY",
    "medieval": "HISTORY",
    "war": "HISTORY",
    "civilization": "HISTORY",
    "archaeology": "HISTORY",
    "biography": "HISTORY",
    "science": "SCIENCE",
    "physics": "SCIENCE",
    "chemistry": "SCIENCE",
    "biology": "SCIENCE",
    "astronomy": "SCIENCE",
    "mathematics": "SCIENCE",
    "medicine": "SCIENCE",
    "nature": "SCIENCE",
    "earth": "SCIENCE",
    "geology": "SCIENCE",
    "climate": "SCIENCE",
    "psychology": "SCIENCE",
    "neuroscience": "SCIENCE",
    "space": "SCIENCE",
    "culture": "CULTURE",
    "art": "CULTURE",
    "music": "CULTURE",
    "film": "CULTURE",
    "literature": "CULTURE",
    "philosophy": "CULTURE",
    "religion": "CULTURE",
    "language": "CULTURE",
    "food": "CULTURE",
    "sport": "CULTURE",
    "architecture": "CULTURE",
    "tradition": "CULTURE",
}

# ============================================================
# BG GRADIENTS
# ============================================================
BG_GRADIENTS = [
    "from-slate-900 to-black",
    "from-sky-900 to-black",
    "from-purple-900 to-black",
    "from-emerald-900 to-black",
    "from-rose-900 to-black",
    "from-amber-900 to-black",
    "from-cyan-900 to-black",
    "from-indigo-900 to-black",
    "from-teal-900 to-black",
    "from-orange-900 to-black",
    "from-pink-900 to-black",
    "from-lime-900 to-black",
    "from-blue-900 to-black",
    "from-red-900 to-black",
    "from-fuchsia-900 to-black",
]

# ============================================================
# CEFR LEVEL ESTIMATION (based on summary length & complexity)
# ============================================================
def estimate_cefr(text: str) -> str:
    word_count = len(text.split())
    avg_word_len = sum(len(w) for w in text.split()) / max(word_count, 1)

    if word_count < 30 and avg_word_len < 5:
        return "A2"
    elif word_count < 60 and avg_word_len < 6:
        return "B1"
    elif word_count < 100 and avg_word_len < 7:
        return "B2"
    elif avg_word_len > 7:
        return "C1"
    else:
        return "B1"


# ============================================================
# WIKIPEDIA API HELPERS
# ============================================================
USER_AGENT = "FaroFeed/1.0 (educational app; faro.app)"
API_BASE = "https://{lang}.wikipedia.org/w/api.php"


def wiki_api_call(params: dict, lang: str, retries: int = 3) -> dict | None:
    """Make a MediaWiki API call with retries and backoff."""
    params["format"] = "json"
    params["origin"] = "*"
    url = API_BASE.format(lang=lang) + "?" + urllib.parse.urlencode(params)
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": USER_AGENT})
            with urllib.request.urlopen(req, timeout=15) as resp:
                return json.loads(resp.read().decode("utf-8"))
        except urllib.error.HTTPError as e:
            if e.code == 429:
                wait = 2 ** (attempt + 1)
                print(f"  [RATE-LIMIT] Waiting {wait}s...")
                time.sleep(wait)
            else:
                if attempt < retries - 1:
                    time.sleep(1)
        except Exception as e:
            print(f"  [AVISO] Tentativa {attempt+1} falhou: {e}")
            if attempt < retries - 1:
                time.sleep(1)
    return None


def fetch_random_wiki_summary(lang: str, retries: int = 5) -> dict | None:
    """Fetch a random Wikipedia article with its extract and main image."""
    for _ in range(retries):
        data = wiki_api_call({
            "action": "query",
            "list": "random",
            "rnnamespace": 0,
            "rnlimit": 1,
        }, lang)
        if not data:
            continue
        pages = data.get("query", {}).get("random", [])
        if not pages:
            continue
        title = pages[0]["title"]

        # Single combined query: extract + page URL + page image
        page_data = wiki_api_call({
            "action": "query",
            "titles": title,
            "prop": "extracts|info|pageimages",
            "exintro": True,
            "explaintext": True,
            "exlimit": 1,
            "inprop": "url",
            "piprop": "thumbnail",
            "pithumbsize": 800,
            "pilimit": 1,
        }, lang)
        if not page_data:
            continue
        qpages = page_data.get("query", {}).get("pages", {})
        for pid, page in qpages.items():
            if pid == "-1":
                continue
            extract = page.get("extract", "")
            description = page.get("description", "")
            page_url = page.get("fullurl", "")
            thumbnail = page.get("thumbnail", {})
            image_url = thumbnail.get("source", "") if thumbnail else ""

            return {
                "title": title,
                "extract": extract,
                "description": description,
                "page_url": page_url,
                "image_url": image_url,
            }

        time.sleep(1)
    return None


def get_wiki_categories(page_title: str, lang: str, retries: int = 2) -> list[str]:
    """Fetch page categories via the MediaWiki API."""
    data = wiki_api_call({
        "action": "query",
        "titles": page_title,
        "prop": "categories",
        "cllimit": 20,
    }, lang, retries)
    if not data:
        return []
    pages = data.get("query", {}).get("pages", {})
    for pid, page in pages.items():
        if pid == "-1":
            continue
        cats = page.get("categories", [])
        return [c["title"].replace("Category:", "").lower() for c in cats]
    return []


def classify_category(categories: list[str]) -> str:
    for cat in categories:
        for keyword, mapped in WIKI_CATEGORY_MAP.items():
            if keyword in cat:
                return mapped
    return random.choice(["TECHNOLOGY", "HISTORY", "SCIENCE", "CULTURE", "RANDOM"])


def select_languages(all_langs: bool, lang_arg: str | None) -> list[str]:
    if all_langs:
        return list(LANGUAGES.keys())
    if lang_arg:
        return [lang_arg]
    print("[INFO] No --lang specified. Using 'en'.")
    return ["en"]


# ============================================================
# MAIN
# ============================================================
def log(msg: str):
    """Print with unicode-safe output."""
    try:
        print(msg)
    except UnicodeEncodeError:
        sys.stdout.buffer.write((msg + "\n").encode("utf-8", errors="replace"))


def main():
    parser = argparse.ArgumentParser(description="Faro Feed Content Pipeline")
    parser.add_argument("--lang", type=str, default=None, help="Código da língua (ex: en, pt, ja)")
    parser.add_argument("--all-langs", action="store_true", help="Processar todas as línguas")
    parser.add_argument("--count", type=int, default=5, help="Artigos por língua (default: 5)")
    parser.add_argument("--category", type=str, default=None,
                        help="Forçar categoria (TECHNOLOGY|HISTORY|SCIENCE|CULTURE|RANDOM)")
    parser.add_argument("--dry-run", action="store_true", help="Apenas mostrar o que seria inserido")
    args = parser.parse_args()

    langs = select_languages(args.all_langs, args.lang)

    log("=" * 60)
    log("  FEED PIPELINE - Wikipedia Scraper")
    log(f"  Linguas: {', '.join(langs)}")
    log(f"  Artigos/lingua: {args.count}")
    log(f"  Categoria forcada: {args.category or 'auto-detect'}")
    log(f"  Dry-run: {args.dry_run}")
    log("=" * 60)
    log("")

    conn = None
    if not args.dry_run:
        try:
            conn = psycopg2.connect(DATABASE_URL)
            conn.autocommit = True
            log("[DB] Conexão estabelecida.")
        except Exception as e:
            log(f"[ERRO] Falha ao conectar à BD: {e}")
            sys.exit(1)

    total_inserted = 0
    total_skipped = 0

    for lang_code in langs:
        log(f"\n--- {LANGUAGES.get(lang_code, lang_code).upper()} ({lang_code}) ---")

        attempts = 0
        inserted = 0
        while inserted < args.count and attempts < args.count * 8:
            attempts += 1
            summary = fetch_random_wiki_summary(lang_code)
            time.sleep(0.5)  # Be nice to Wikipedia
            if not summary:
                continue

            title = summary.get("title", "")
            extract = summary.get("extract", "")
            description = summary.get("description", "")
            page_url = summary.get("page_url", "")
            image_url = summary.get("image_url", "")

            if not extract or len(extract) < 40:
                log(f"  [SKIP] extract demasiado curto: {title[:40]}")
                total_skipped += 1
                continue

            # Truncate body to 350 chars, 2-3 sentences
            body = extract.strip().replace("\n", " ").strip()
            sentences = body.replace("!", ".").replace("?", ".").split(".")
            # Keep first 2-3 complete sentences
            body_trimmed = ". ".join(s.strip() for s in sentences[:3] if s.strip()) + "."
            if len(body_trimmed) > 350:
                body_trimmed = body_trimmed[:347] + "..."
            if len(body_trimmed) < 20:
                continue

            # Shorten title if needed
            short_title = title[:60] if len(title) > 60 else title

            # Category detection
            if args.category:
                category = args.category
            else:
                wiki_cats = get_wiki_categories(title, lang_code)
                category = classify_category(wiki_cats)

            # CEFR estimation
            cefr = estimate_cefr(body_trimmed)

            # Random bg gradient
            bg = random.choice(BG_GRADIENTS)

            if args.dry_run:
                log(f"\n  [{category}] {short_title}")
                log(f"    Nivel: {cefr} | BG: {bg}")
                log(f"    Body: {body_trimmed[:80]}...")
                continue

            try:
                with conn.cursor() as cur:
                    cur.execute("""
                        INSERT INTO public.knowledge_posts
                            (original_source_url, image_base64, target_language, cefr_level,
                             title, category, body, author, author_img, bg_class, status)
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, %s, 'APPROVED')
                        RETURNING id;
                    """, (
                        page_url or None,
                        image_url or None,
                        lang_code,
                        cefr,
                        short_title,
                        category,
                        body_trimmed,
                        "Wikipedia",
                        "https://upload.wikimedia.org/wikipedia/commons/8/80/Wikipedia-logo-v2.svg",
                        bg,
                    ))
                    inserted += 1
                    total_inserted += 1
                    log(f"  [{inserted}/{args.count}] {short_title} [{category}]")
            except Exception as e:
                log(f"  [ERRO] {short_title}: {str(e)[:80]}")
                continue

        if inserted < args.count:
            log(f"  [INFO] So consegui {inserted} de {args.count} artigos para {lang_code}")

    if conn and not args.dry_run:
        conn.close()
        log(f"\n[SUCESSO] {total_inserted} posts inseridos!")

    if total_skipped > 0:
        log(f"[INFO] {total_skipped} artigos ignorados (extract demasiado curto)")
    log("Concluido.")


if __name__ == "__main__":
    main()
