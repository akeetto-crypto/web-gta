#!/usr/bin/env python3
"""Convert a local MSKL american.gxt into a hash-keyed JSON translation pack.

The original GXT/TXD/font files are not copied into this repository. Run this
script against a locally extracted MSKL american.gxt file.
"""
from __future__ import annotations

import argparse
import json
import struct
from pathlib import Path

MSKL_CHARS = {
    0x28: "ё", 0x40: "Ё",
    0x80: "Б", 0x81: "Ф", 0x82: "Г", 0x83: "Д", 0x84: "Ж", 0x85: "И", 0x86: "Й", 0x87: "Л",
    0x88: "З", 0x89: "Ц", 0x8A: "Щ", 0x8B: "В", 0x8C: "П", 0x8D: "Ч", 0x8E: "Ш", 0x8F: "Т",
    0x90: "Ъ", 0x91: "Ы", 0x92: "Ь", 0x93: "Э", 0x94: "Ю", 0x95: "Я", 0x96: "М", 0x97: "б",
    0x98: "ф", 0x99: "г", 0x9A: "д", 0x9B: "ж", 0x9C: "и", 0x9D: "й", 0x9E: "л", 0x9F: "з",
    0xA0: "ц", 0xA1: "щ", 0xA2: "в", 0xA3: "п", 0xA4: "ч", 0xA5: "ш", 0xA6: "т", 0xA7: "ъ",
    0xA8: "ы", 0xA9: "ь", 0xAA: "э", 0xAB: "ю", 0xAC: "я", 0xAD: "Н", 0xAE: "н", 0xAF: "м",
}


def u32(data: bytes, offset: int) -> int:
    if offset < 0 or offset + 4 > len(data):
        raise ValueError(f"GXT offset outside file: {offset}")
    return struct.unpack_from("<I", data, offset)[0]


def decode_mskl(raw: bytes) -> str:
    # Preserve unassigned bytes as Latin-1 rather than silently deleting them.
    return "".join(MSKL_CHARS.get(byte, chr(byte)) for byte in raw)


def read_table(data: bytes, table_offset: int, skip_name: bool) -> dict[str, str]:
    tkey = table_offset + (8 if skip_name else 0)
    if data[tkey:tkey + 4] != b"TKEY":
        raise ValueError(f"Expected TKEY at 0x{tkey:X}")
    key_size = u32(data, tkey + 4)
    if key_size % 8:
        raise ValueError(f"Invalid TKEY size {key_size} at 0x{tkey:X}")
    tdat = tkey + 8 + key_size
    if data[tdat:tdat + 4] != b"TDAT":
        raise ValueError(f"Expected TDAT at 0x{tdat:X}")
    text_base = tdat + 8
    entries: dict[str, str] = {}
    for index in range(key_size // 8):
        text_offset, hash_value = struct.unpack_from("<II", data, tkey + 8 + index * 8)
        start = text_base + text_offset
        if start >= len(data):
            continue
        end = data.find(b"\0", start)
        if end < 0:
            continue
        entries[f"{hash_value:08X}"] = decode_mskl(data[start:end])
    return entries


def convert(path: Path) -> tuple[dict[str, str], dict[str, int]]:
    data = path.read_bytes()
    if data[4:8] != b"TABL":
        raise ValueError("Not a GXT TABL file")
    directory_size = u32(data, 8)
    if directory_size % 12:
        raise ValueError(f"Invalid TABL directory size: {directory_size}")
    all_entries: dict[str, str] = {}
    counts: dict[str, int] = {}
    for index in range(directory_size // 12):
        at = 12 + index * 12
        name = data[at:at + 8].split(b"\0", 1)[0].decode("ascii", "replace")
        offset = u32(data, at + 8)
        entries = read_table(data, offset, skip_name=name != "MAIN")
        counts[name] = len(entries)
        # Match the game's lookup order: MAIN takes priority over mission tables.
        for key, value in entries.items():
            all_entries.setdefault(key, value)
    if "MAIN" not in counts:
        raise ValueError("GXT has no MAIN table")
    return all_entries, counts


def main() -> None:
    parser = argparse.ArgumentParser()
    parser.add_argument("gxt", type=Path, help="Path to the locally extracted MSKL american.gxt")
    parser.add_argument("-o", "--output", type=Path, default=Path("mskl-russian-translations.json"))
    args = parser.parse_args()
    entries, tables = convert(args.gxt)
    payload = {
        "format": "mskl-all-tables-hash-catalog-v1",
        "source": "MSKL american.gxt",
        "tableCounts": tables,
        "entries": entries,
        "attribution": {
            "translator": "Данил «Masakovske» Масуфранов",
            "testing": [
                "Данил «Masakovske» Масуфранов",
                "Юрий «SaH4RoK» Фадеев",
                "Ирек «Harahetagu» Сафин",
                "Эрик «stabzi» Галстян",
                "Максим «666daisuke666» Попов",
            ],
            "project": "Masakovske's Localisation (MSKL) for Grand Theft Auto: San Andreas",
            "vk": "https://vk.com/msklocalisations",
            "discord": "https://discord.gg/nJqBa62GJx",
            "source_page": "https://libertycity.ru/files/gta-san-andreas/195788-mskl-rusifikator.html",
        },
        "license": "CC BY-NC-SA 4.0",
        "modification_notice": (
            "Modified format: extracted from MSKL american.gxt, decoded MSKL-specific "
            "character bytes, and converted into a JSON catalog keyed by GXT hashes. "
            "This derivative remains under CC BY-NC-SA 4.0."
        ),
    }
    args.output.write_text(json.dumps(payload, ensure_ascii=False, indent=2), encoding="utf-8")
    print(f"Exported {len(entries)} unique hashes from {len(tables)} GXT tables to {args.output}")
    print("Per-table counts:", ", ".join(f"{name}={count}" for name, count in tables.items()))


if __name__ == "__main__":
    main()
