import argparse
import asyncio
import csv
import hashlib
import json
import os
import re
from pathlib import Path
from typing import Dict, List, Optional, Tuple

import edge_tts

# ==========================================================
# SETTINGS
# ==========================================================
VOICE = "de-DE-KatjaNeural"
CONCURRENCY = 4
CSV_DIR = Path("csv")
CSV_FILES = [
    ("A1", CSV_DIR / "a1.csv"),
    ("A2", CSV_DIR / "a2.csv"),
    ("B1", CSV_DIR / "b1.csv"),
]
AUDIO_ROOT = Path("audio")
OUTPUT_JSON = Path("vocab.json")
OUTPUT_GRAMMAR_JSON = Path("grammar.json")


def read_text_auto(path: Path) -> str:
    """Read CSV safely across UTF-8-BOM, UTF-8, GB18030, or CP1252."""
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
    """MD5 hash path so existing MP3s are reused automatically."""
    h = hashlib.md5(f"{VOICE}::{tts_text}".encode("utf-8")).hexdigest()[:12]
    return f"audio/{h[:2]}/{h}.mp3"


def register_audio(audio_jobs: Dict[str, str], raw_text: str) -> str:
    tts_text = clean_for_tts(raw_text)
    if not tts_text:
        return ""
    rel = audio_rel_path(tts_text)
    audio_jobs[rel] = tts_text
    return rel


# ==========================================================
# 1. WORD VOCABULARY LOADER (a1.csv / a2.csv / b1.csv)
#    Optional Col 5: Chinese sentence translation (exz)
# ==========================================================
def load_all_entries(limit_per_file: Optional[int] = None, audio_jobs: Optional[Dict[str, str]] = None):
    entries = []
    if audio_jobs is None:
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
            exz = row[4].strip() if len(row) > 4 else ""
            en = row[5].strip() if len(row) > 5 else ""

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

            w_audio = register_audio(audio_jobs, word)
            ex_audio = register_audio(audio_jobs, example) if example else ""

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
            if exz:
                item["exz"] = exz
            if en:
                item["en"] = en

            entries.append(item)

        e_note = f", {len(einheiten_seen)} Einheiten" if einheiten_seen else ""
        print(f"✅ {level}: {count_in_file} Wörter aus {csv_path} geladen (Trennzeichen: {repr(delim)}{e_note})")

    return entries, audio_jobs


# ==========================================================
# 2. TEXTBOOK GRAMMAR / VERB / PREP LOADER -> grammar.json
# ==========================================================
def split_double_pipe(val: str) -> Tuple[str, str]:
    if "||" in val:
        left, right = val.split("||", 1)
        return left.strip(), right.strip()
    return val.strip(), ""


def load_grammar_bundle(limit_per_file: Optional[int] = None, audio_jobs: Optional[Dict[str, str]] = None):
    if audio_jobs is None:
        audio_jobs = {}

    units_map: Dict[str, dict] = {}
    units_order: List[str] = []
    irregular_verbs: List[dict] = []
    prep_verbs: List[dict] = []

    if not CSV_DIR.exists():
        return {"units": [], "irregularVerbs": [], "prepVerbs": []}, audio_jobs

    # 2a. Units, Redemittel, Transforms, Clozes, Phonetik (csv/grammar_*.csv)
    # Optional Col 9: Chinese sentence translation (exz)
    grammar_files = sorted(CSV_DIR.glob("grammar_*.csv"))
    for gpath in grammar_files:
        text = read_text_auto(gpath)
        lines = [ln for ln in text.splitlines() if ln.strip()]
        if not lines:
            continue
        delim = ";" if ";" in lines[0] else detect_delimiter(text)
        reader = csv.reader(lines, delimiter=delim)
        row_count = 0

        for row_idx, row in enumerate(reader):
            if not row or all(not c.strip() for c in row):
                continue
            lvl = row[0].strip().upper() if len(row) > 0 else ""
            if row_idx == 0 and lvl in ("LVL", "LEVEL", "NIVEAU"):
                continue
            if not lvl:
                continue

            unit = row[1].strip() if len(row) > 1 else ""
            title = row[2].strip() if len(row) > 2 else ""
            kind = row[3].strip().lower() if len(row) > 3 else ""
            rule = row[4].strip() if len(row) > 4 else ""
            prompt = row[5].strip() if len(row) > 5 else ""
            answer = row[6].strip() if len(row) > 6 else ""
            extra = row[7].strip() if len(row) > 7 else ""
            exz = row[8].strip() if len(row) > 8 else ""

            row_count += 1
            if limit_per_file and row_count > limit_per_file:
                break

            uid = f"{lvl}_{unit}"
            if uid not in units_map:
                units_map[uid] = {
                    "id": uid,
                    "lvl": lvl,
                    "unit": unit,
                    "title": title or unit,
                    "redemittel": [],
                    "transforms": [],
                    "clozes": [],
                    "phonetik": [],
                    "dialogs": [],
                }
                units_order.append(uid)
            elif title and units_map[uid]["title"] == unit:
                units_map[uid]["title"] = title

            u_obj = units_map[uid]

            if kind == "redemittel":
                idx = len(u_obj["redemittel"]) + 1
                tip, opt_raw = split_double_pipe(extra)
                opts = [o.strip() for o in opt_raw.split("|") if o.strip()] if opt_raw else []
                a_path = register_audio(audio_jobs, prompt)
                rec = {
                    "id": f"r_{uid.lower()}_{idx:02d}",
                    "cat": rule,
                    "de": prompt,
                    "gap": answer,
                    "tip": tip,
                    "a": a_path,
                }
                if opts:
                    rec["opts"] = opts
                if exz:
                    rec["exz"] = exz
                u_obj["redemittel"].append(rec)

            elif kind == "transform":
                idx = len(u_obj["transforms"]) + 1
                if "||" in answer:
                    prefix, chunk_str = split_double_pipe(answer)
                else:
                    prefix, chunk_str = "", answer
                chunks = [c.strip() for c in chunk_str.split("|") if c.strip()]
                trap, tip = split_double_pipe(extra)
                full_sent = f"{prefix} {' '.join(chunks)}".strip() if prefix else " ".join(chunks)
                a_path = register_audio(audio_jobs, full_sent)
                rec = {
                    "id": f"t_{uid.lower()}_{idx:02d}",
                    "rule": rule,
                    "prompt": prompt,
                    "prefix": prefix,
                    "chunks": chunks,
                    "trap": trap,
                    "tip": tip,
                    "a": a_path,
                }
                if exz:
                    rec["exz"] = exz
                u_obj["transforms"].append(rec)

            elif kind == "cloze":
                idx = len(u_obj["clozes"]) + 1
                opt_raw, tip = split_double_pipe(extra)
                opts = [o.strip() for o in opt_raw.split("|") if o.strip()]
                if answer and answer not in opts:
                    opts = [answer] + opts
                full_sent = re.sub(r"_{2,}", answer, prompt)
                a_path = register_audio(audio_jobs, full_sent)
                rec = {
                    "id": f"c_{uid.lower()}_{idx:02d}",
                    "rule": rule,
                    "s": prompt,
                    "ans": answer,
                    "opts": opts,
                    "tip": tip,
                    "a": a_path,
                }
                if exz:
                    rec["exz"] = exz
                u_obj["clozes"].append(rec)

            elif kind == "phonetik":
                idx = len(u_obj["phonetik"]) + 1
                a_path = register_audio(audio_jobs, prompt)
                rec = {
                    "id": f"p_{uid.lower()}_{idx:02d}",
                    "focus": rule,
                    "s": prompt,
                    "target": answer,
                    "tip": extra,
                    "a": a_path,
                }
                if exz:
                    rec["exz"] = exz
                u_obj["phonetik"].append(rec)

            elif kind == "dialog":
                idx = len(u_obj["dialogs"]) + 1
                opt_raw, tip = split_double_pipe(extra)
                opts = [o.strip() for o in opt_raw.split("|") if o.strip()]
                if answer and answer not in opts:
                    opts = [answer] + opts
                aq_path = register_audio(audio_jobs, prompt)
                a_path = register_audio(audio_jobs, answer)
                rec = {
                    "id": f"d_{uid.lower()}_{idx:02d}",
                    "cat": rule,
                    "q": prompt,
                    "ans": answer,
                    "opts": opts,
                    "tip": tip,
                    "aq": aq_path,
                    "a": a_path,
                }
                if exz:
                    rec["exz"] = exz
                u_obj["dialogs"].append(rec)

        print(f"📘 Grammatik-Datei {gpath.name}: {row_count} Einträge geladen")

    # 2b. Irregular Verbs (csv/verbs_*.csv) -> includes ap3 audio for er/es/sie!
    verb_files = sorted(CSV_DIR.glob("verbs_*.csv"))
    for vpath in verb_files:
        text = read_text_auto(vpath)
        lines = [ln for ln in text.splitlines() if ln.strip()]
        if not lines:
            continue
        delim = ";" if ";" in lines[0] else detect_delimiter(text)
        reader = csv.reader(lines, delimiter=delim)
        v_count = 0

        for row_idx, row in enumerate(reader):
            if not row or all(not c.strip() for c in row):
                continue
            lvl = row[0].strip().upper() if len(row) > 0 else ""
            if row_idx == 0 and lvl in ("LVL", "LEVEL", "NIVEAU"):
                continue
            inf = row[1].strip() if len(row) > 1 else ""
            p3 = row[2].strip() if len(row) > 2 else ""
            prt = row[3].strip() if len(row) > 3 else ""
            prf_raw = row[4].strip() if len(row) > 4 else ""
            if not inf or not prt or not prf_raw:
                continue

            v_count += 1
            if limit_per_file and v_count > limit_per_file:
                break

            is_sein = prf_raw.endswith("*")
            prf_clean = prf_raw.rstrip("*").strip()
            if not prf_clean.startswith(("hat ", "ist ")):
                prf_full = f"{'ist' if is_sein else 'hat'} {prf_clean}"
            else:
                prf_full = prf_clean
                is_sein = prf_full.startswith("ist ")

            slug = re.sub(r"[^a-z0-9]+", "_", inf.lower()).strip("_")
            tts_forms = f"{inf}, {prt}, {prf_full}"
            a_path = register_audio(audio_jobs, tts_forms)
            ap3_path = register_audio(audio_jobs, f"er, es, sie {p3}") if p3 else ""

            rec = {
                "id": f"iv_{lvl.lower()}_{slug}_{v_count:03d}",
                "lvl": lvl,
                "inf": inf,
                "p3": p3,
                "prt": prt,
                "prf": prf_full,
                "sein": is_sein,
                "a": a_path,
            }
            if ap3_path:
                rec["ap3"] = ap3_path
            irregular_verbs.append(rec)

        print(f"⚡ Verben-Datei {vpath.name}: {v_count} unregelmäßige Verben geladen")

    # 2c. Verbs with Prepositions (csv/prep_verbs_*.csv)
    # Optional Col 6: Chinese sentence translation (exz)
    prep_files = sorted(CSV_DIR.glob("prep_verbs_*.csv"))
    for ppath in prep_files:
        text = read_text_auto(ppath)
        lines = [ln for ln in text.splitlines() if ln.strip()]
        if not lines:
            continue
        delim = ";" if ";" in lines[0] else detect_delimiter(text)
        reader = csv.reader(lines, delimiter=delim)
        p_count = 0

        for row_idx, row in enumerate(reader):
            if not row or all(not c.strip() for c in row):
                continue
            lvl = row[0].strip().upper() if len(row) > 0 else ""
            if row_idx == 0 and lvl in ("LVL", "LEVEL", "NIVEAU"):
                continue
            v = row[1].strip() if len(row) > 1 else ""
            p = row[2].strip() if len(row) > 2 else ""
            kasus = row[3].strip() if len(row) > 3 else ""
            ex = row[4].strip() if len(row) > 4 else ""
            exz = row[5].strip() if len(row) > 5 else ""
            if not v or not p:
                continue

            p_count += 1
            if limit_per_file and p_count > limit_per_file:
                break

            a_path = register_audio(audio_jobs, ex if ex else f"{v} {p}")
            rec = {
                "id": f"pv_{lvl.lower()}_{p_count:03d}",
                "lvl": lvl,
                "v": v,
                "p": p,
                "kasus": kasus,
                "ex": ex,
                "a": a_path,
            }
            if exz:
                rec["exz"] = exz
            prep_verbs.append(rec)

        print(f"🎯 Präpositions-Datei {ppath.name}: {p_count} Verben geladen")

    units_list = [units_map[uid] for uid in units_order]
    return {
        "units": units_list,
        "irregularVerbs": irregular_verbs,
        "prepVerbs": prep_verbs,
    }, audio_jobs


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
    parser = argparse.ArgumentParser(description="Build vocab.json, grammar.json, and German Katja MP3 audio.")
    parser.add_argument("--limit", type=int, default=None, help="Nur N Einträge pro CSV testen")
    parser.add_argument("--no-audio", action="store_true", help="Nur JSONs aktualisieren, ohne MP3s")
    parser.add_argument("--grammar-only", action="store_true", help="Nur grammar.json + Grammatik-Audio erstellen")
    args = parser.parse_args()

    audio_jobs: Dict[str, str] = {}
    entries = []

    if not args.grammar_only:
        entries, audio_jobs = load_all_entries(limit_per_file=args.limit, audio_jobs=audio_jobs)
        if entries:
            OUTPUT_JSON.write_text(json.dumps(entries, ensure_ascii=False, separators=(",", ":")), encoding="utf-8")
            print(f"📄 {OUTPUT_JSON} gespeichert ({len(entries)} Einträge).")
        else:
            print("⚠️  Keine Wort-CSVs gefunden (csv/a1.csv, a2.csv, b1.csv).")

    grammar_bundle, audio_jobs = load_grammar_bundle(limit_per_file=args.limit, audio_jobs=audio_jobs)
    has_grammar = bool(
        grammar_bundle["units"] or grammar_bundle["irregularVerbs"] or grammar_bundle["prepVerbs"]
    )
    if has_grammar:
        OUTPUT_GRAMMAR_JSON.write_text(
            json.dumps(grammar_bundle, ensure_ascii=False, separators=(",", ":")),
            encoding="utf-8",
        )
        print(
            f"📘 {OUTPUT_GRAMMAR_JSON} gespeichert "
            f"({len(grammar_bundle['units'])} Einheiten, "
            f"{len(grammar_bundle['irregularVerbs'])} Verben, "
            f"{len(grammar_bundle['prepVerbs'])} Präp.-Verben)."
        )

    if not entries and not has_grammar:
        print("❌ Keine CSV-Daten gefunden!")
        return

    print(f"🎵 Gesamt einzigartige Audio-Clips in der Warteschlange: {len(audio_jobs)}")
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