import argparse
import asyncio
import csv
import hashlib
import json
import os
import re
from pathlib import Path
from typing import Optional

import edge_tts

# ==========================================================
# SETTINGS
# ==========================================================
VOICE = "de-DE-KatjaNeural"
CONCURRENCY = 4
CSV_FILES = [
    ("A1", Path("csv/a1.csv")),
    ("A2", Path("csv/a2.csv")),
    ("B1", Path("csv/b1.csv")),
]
AUDIO_ROOT = Path("audio")
OUTPUT_JSON = Path("vocab.json")


def read_text_auto(path: Path) -> str:
    """Read CSV safely across UTF-8, UTF-8-BOM, Chinese GB18030, or Windows-1252."""
    raw = path.read_bytes()
    for enc in ("utf-8-sig", "utf-8", "gb18030", "cp1252"):
        try:
            return raw.decode(enc)
        except UnicodeDecodeError:
            continue
    return raw.decode("utf-8", errors="replace")


def detect_delimiter(text: str) -> str:
    """Detect tab vs semicolon vs comma cleanly."""
    sample_lines = [ln for ln in text.splitlines()[:10] if ln.strip()]
    if not sample_lines:
        return ","
    tab_count = sum(ln.count("\t") for ln in sample_lines)
    semi_count = sum(ln.count(";") for ln in sample_lines)
    if tab_count >= len(sample_lines) * 2:
        return "\t"
    if semi_count >= len(sample_lines) * 2:
        return ";"
    return ","


def detect_gender(word: str) -> str:
    low = word.strip().lower()
    if low.startswith("der "):
        return "der"
    if low.startswith("die "):
        return "die"
    if low.startswith("das "):
        return "das"
    return "other"


def clean_for_tts(text: str) -> str:
    """Make German text sound natural in TTS."""
    t = text.strip()
    t = re.sub(r"\s*/\s*", ", ", t)
    t = re.sub(r"\s+", " ", t)
    return t


def audio_rel_path(tts_text: str) -> str:
    """Identical content hash to v1 -> keeps all existing MP3s untouched!"""
    h = hashlib.md5(f"{VOICE}::{tts_text}".encode("utf-8")).hexdigest()[:12]
    return f"audio/{h[:2]}/{h}.mp3"


def load_all_entries(limit_per_file: Optional[int] = None):
    entries = []
    audio_jobs = {}

    for level, csv_path in CSV_FILES:
        if not csv_path.exists():
            print(f"⚠️  Übersprungen (nicht gefunden): {csv_path}")
            continue

        text = read_text_auto(csv_path)
        delim = detect_delimiter(text)
        reader = csv.reader(text.splitlines(), delimiter=delim)

        count_in_file = 0
        einheiten_seen = set()

        for row_idx, row in enumerate(reader):
            if not row or all(not cell.strip() for cell in row):
                continue

            word = row[0].strip() if len(row) > 0 else ""
            zh = row[1].strip() if len(row) > 1 else ""
            example = row[2].strip() if len(row) > 2 else ""
            einheit = row[3].strip() if len(row) > 3 else ""

            # Skip header row
            low_w = word.lower()
            if row_idx == 0 and ("german" in low_w or "wort" in low_w or "word" in low_w):
                continue
            if not word:
                continue

            count_in_file += 1
            if limit_per_file and count_in_file > limit_per_file:
                break

            if einheit:
                einheiten_seen.add(einheit)

            w_tts = clean_for_tts(word)
            w_audio = audio_rel_path(w_tts)
            audio_jobs[w_audio] = w_tts

            ex_audio = ""
            if example:
                ex_tts = clean_for_tts(example)
                ex_audio = audio_rel_path(ex_tts)
                audio_jobs[ex_audio] = ex_tts

            item = {
                "id": f"{level.lower()}_{count_in_file:04d}",
                "lvl": level,
                "g": detect_gender(word),
                "w": word,
                "zh": zh,
                "ex": example,
                "aw": w_audio,
                "aex": ex_audio,
            }
            if einheit:
                item["u"] = einheit

            entries.append(item)

        e_note = f", {len(einheiten_seen)} Einheiten" if einheiten_seen else ""
        print(f"✅ {level}: {count_in_file} Wörter aus {csv_path} geladen (Trennzeichen: {repr(delim)}{e_note})")

    return entries, audio_jobs


async def generate_one(sem: asyncio.Semaphore, rel_path: str, text: str, stats: dict):
    out_path = Path(rel_path)
    if out_path.exists() and out_path.stat().st_size > 400:
        stats["skipped"] += 1
        return

    out_path.parent.mkdir(parents=True, exist_ok=True)
    tmp_path = out_path.with_suffix(".tmp")

    async with sem:
        for attempt in range(1, 4):
            try:
                comm = edge_tts.Communicate(text, VOICE)
                await comm.save(str(tmp_path))
                if tmp_path.exists() and tmp_path.stat().st_size > 400:
                    os.replace(tmp_path, out_path)
                    stats["created"] += 1
                    done = stats["created"] + stats["skipped"] + stats["failed"]
                    if stats["created"] % 25 == 0 or done == stats["total"]:
                        print(f"🎧 Fortschritt: {done}/{stats['total']} (neu: {stats['created']}, vorhanden: {stats['skipped']}, Fehler: {stats['failed']})")
                    return
            except Exception as err:
                if tmp_path.exists():
                    tmp_path.unlink(missing_ok=True)
                if attempt < 3:
                    await asyncio.sleep(1.5 * attempt)
                else:
                    stats["failed"] += 1
                    print(f"❌ Fehler bei '{text[:40]}': {err}")


async def main():
    parser = argparse.ArgumentParser(description="Build vocab.json (with optional Einheit col 4) and German MP3 audio.")
    parser.add_argument("--limit", type=int, default=None, help="Nur N Wörter pro CSV testen")
    parser.add_argument("--no-audio", action="store_true", help="Nur vocab.json aktualisieren, ohne MP3s")
    args = parser.parse_args()

    entries, audio_jobs = load_all_entries(limit_per_file=args.limit)
    if not entries:
        print("❌ Keine Wörter gefunden! Lege deine CSVs in den Ordner 'csv/' (a1.csv, a2.csv, b1.csv).")
        return

    OUTPUT_JSON.write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
    print(f"📄 {OUTPUT_JSON} gespeichert ({len(entries)} Einträge, {len(audio_jobs)} einzigartige Audio-Clips).")

    if args.no_audio:
        return

    print(f"🎙️ Starte Audio-Erstellung mit Stimme '{VOICE}'...")
    sem = asyncio.Semaphore(CONCURRENCY)
    stats = {"total": len(audio_jobs), "created": 0, "skipped": 0, "failed": 0}
    tasks = [generate_one(sem, rel, txt, stats) for rel, txt in audio_jobs.items()]
    await asyncio.gather(*tasks)

    print(f"\n🎉 Fertig! Neu: {stats['created']} | Bereits vorhanden: {stats['skipped']} | Fehler: {stats['failed']}")


if __name__ == "__main__":
    asyncio.run(main())