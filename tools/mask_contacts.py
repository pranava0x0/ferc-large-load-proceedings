#!/usr/bin/env python3
"""Mask private individuals' contact details in filing text.

  python3 tools/mask_contacts.py            check the committed text; exit 1 if anything is unmasked
  python3 tools/mask_contacts.py --write    mask the committed text in place

The filings are public, and eLibrary keeps the originals. This site does not need a private person's email,
phone number or street address, so its text drops them. Law firm, company and agency contacts stay.

Three rules:
  1. In every filing, an address at a personal mail provider is masked, with any phone number or street
     address in the same signature block, unless the block names a firm. An address at a private filer's own
     domain (OWN_DOMAIN) is masked the same way, whether or not the block names a firm.
  2. In a filing eLibrary lists under "Individual No Affiliation", every email, phone number and street
     address is masked, except those of agencies and grid operators.
  3. A passage on a private person's family or health is dropped from the filings in PRIVATE_PASSAGES.

A private person who appears in someone else's filing with an address at their own domain is not
caught until that domain is added to OWN_DOMAIN.
"""
from __future__ import annotations

import argparse
from functools import lru_cache
import json
import logging
from pathlib import Path
import re
import sys

ROOT = Path(__file__).resolve().parents[1]
S = ROOT / "sources"

EMAIL_MASK, PHONE_MASK, STREET_MASK = "[email removed]", "[phone removed]", "[street address removed]"
EMAIL = re.compile(r"[A-Za-z0-9._%+'-]+@[A-Za-z0-9-]+(?:\.[A-Za-z0-9-]+)*\.[A-Za-z]{2,}")
# Mail providers for the public. q.com is left out: it is QTS Data Centers' own domain in this record.
PERSONAL = re.compile(r"@(?:gmail|googlemail|yahoo|ymail|rocketmail|hotmail|outlook|live|msn|icloud|me|mac|aol|comcast|verizon|att"
                      r"|sbcglobal|bellsouth|cox|charter|earthlink|juno|netzero|optonline|frontier|frontiernet|windstream|centurylink"
                      r"|roadrunner|protonmail|proton|pm|tutanota|gmx|fastmail|hey|zoho|mail)\.(?:com|net|me|org|us|co\.uk)$", re.I)
# Domains of people who file for themselves, so their details are also masked in other people's service lists.
# Add one here when a new private filer uses their own domain.
OWN_DOMAIN = re.compile(r"@(?:poweradvisorsllc\.com|frontdoortech\.co|persistenceanalyticsgroup\.com|nicholasneal\.com|shaunneal\.com"
                        r"|hedleycompany\.com|wccrd\.com|theherkimerrecord\.org|aethellogic\.com|mtyche\.com|eq\.systems)$", re.I)
PUBLIC_BODY = re.compile(r"\.gov$|\.mil$|@(?:[\w-]+\.)*(?:nerc\.net|pjm\.com|misoenergy\.org|spp\.org|caiso\.com|nyiso\.com|iso-ne\.com|ferc\.gov)$", re.I)
PHONE = re.compile(r"(?<![\w./-])(?:\+?1[ .-]?)?(?:\(\d{3}\)[ \u00a0]?|\d{3}[ .\u2010-\u2015-])\d{3}[ .\u2010-\u2015-]\d{4}(?![\w-])")
_NAME = r"(?:[NSEW]\.? )?(?:(?:[A-Z][\w'-]*\.?|\d{1,3}(?:st|nd|rd|th)) ){1,4}"
_SUFFIX = (r"(?:Street|St|Avenue|Ave|Road|Rd|Drive|Dr|Lane|Ln|Boulevard|Blvd|Court|Ct|Way|Place|Pl|Circle|Cir|Parkway|Pkwy|Terrace|Ter"
           r"|Trail|Trl|Highway|Hwy|Pike)(?: (?:North|South|East|West|[NS][EW])\b)?")
STREET = re.compile(rf"\b\d{{1,5}} {_NAME}{_SUFFIX}\b\.?")
STREET_CAPS = re.compile(r"\b\d{1,5} (?:[NSEW] )?(?:[A-Z][A-Z'-]+ |\d{1,3}(?:ST|ND|RD|TH) ){1,4}(?:STREET|ST|AVENUE|AVE|ROAD|RD|DRIVE|DR|LANE|LN|BOULEVARD|BLVD|COURT|CIRCLE|CIR|PARKWAY|PKWY|TERRACE|TRAIL|HIGHWAY|HWY)\b\.?")
# FERC, DOE, and PJM, whose addresses open and close many letters.
PUBLIC_STREET = re.compile(r"^(?:888 (?:N\.? ?E\.? )?First|1000 Independence|2750 Monroe)\b", re.I)
FIRM = re.compile(r"\b(?:Inc|LLC|L\.L\.C|LLP|L\.L\.P|PLLC|Corp|Corporation|Company|Alliance|Association|Counsel|Attorney|University|Group|Commission|P\.?O\.? Box)\b", re.I)

# eLibrary lists these under "Individual No Affiliation", but each is an organization's or several firms' letter.
FILED_BY_ORGANIZATIONS = {
    "20260709-5287",  # New Era Energy & Digital Inc.
    "20260821-5315",  # joint statement of PJM sector representatives
    "20260903-5195",  # Virginia's Chief Energy Officer
    "20261221-5323",  # Ohio Federal Energy Advocate
    "20251110-5121",  # Texas Blockchain Council
    "20251114-5063",  # VEIR
}
# Passages on a private person's family or health, dropped from the named filings: accession -> (first words, last words).
PRIVATE_MASK = "[personal circumstances removed]"
PRIVATE_PASSAGES = {
    "20261228-5354": ("An unexpected family", "intervention on time."),
    "20261228-5362": ("Extraordinary circumstances prevented", "my protest on time."),
}
# A private filer's P.O. box, with the town and ZIP code that follow it.
PO_BOX = re.compile(r"\bP\.? ?O\.? Box \d+(?:,?\s+[A-Z][A-Za-z.' -]+,? [A-Z][A-Za-z.]+ \d{5}(?:-\d{4})?)?", re.I)
UNAFFILIATED = re.compile(r"Individual No Affiliation", re.I)


@lru_cache(maxsize=1)
def individual_accessions() -> frozenset[str]:
    """Accessions a private person filed, read from the three lists that carry eLibrary's filer name."""
    rows = [(d["accession"], d.get("filer") or "") for d in json.loads((ROOT / "pipeline/filings/refresh-documents.json").read_text(encoding="utf-8"))]
    rows += [(d["accession"], d["filer"]) for d in json.loads((S / "filings/record-tier.json").read_text(encoding="utf-8"))]
    rows += [(d["acc"], d["org"]) for d in json.loads((S / "comments/rm26-4-comments.json").read_text(encoding="utf-8"))["comments"]]
    found = frozenset(a for a, who in rows if UNAFFILIATED.search(who)) - FILED_BY_ORGANIZATIONS
    if not found:
        raise ValueError("no filing by a private person found: the filer lists changed shape")
    return found


def _private(email: str) -> bool:
    return bool(PERSONAL.search(email) or OWN_DOMAIN.search(email))


def _streets(text: str) -> str:
    def swap(m: re.Match) -> str:
        return m[0] if PUBLIC_STREET.match(m[0]) else STREET_MASK
    return STREET_CAPS.sub(swap, STREET.sub(swap, text))


def mask(text: str, individual: bool = False) -> str:
    """Return text with private contact details replaced. Running it twice changes nothing."""
    if individual:
        text = EMAIL.sub(lambda m: m[0] if PUBLIC_BODY.search(m[0]) else EMAIL_MASK, text)
        return _streets(PO_BOX.sub(STREET_MASK, PHONE.sub(PHONE_MASK, text)))
    lines = text.split("\n")
    hits = [i for i, line in enumerate(lines) if any(_private(e) for e in EMAIL.findall(line))]
    for i in hits:
        # The block is the lines around the address, up to a page break or another person's email.
        lo = i
        while lo > 0 and i - lo < 5 and not lines[lo - 1].startswith("--- PAGE") and not EMAIL.search(lines[lo - 1]):
            lo -= 1
        hi = i
        while hi + 1 < len(lines) and hi - i < 2 and not lines[hi + 1].startswith("--- PAGE") and not EMAIL.search(lines[hi + 1]):
            hi += 1
        block = "\n".join(lines[lo:hi + 1])
        emails = EMAIL.findall(block)
        # "Primary Person or Counsel of Record" heads every row of eLibrary's service lists.
        firm = FIRM.search(block.replace("Person or Counsel", "")) or any(not _private(e) for e in emails)
        if any(OWN_DOMAIN.search(e) for e in emails) or not firm:
            for j in range(lo, hi + 1):
                lines[j] = _streets(PHONE.sub(PHONE_MASK, lines[j]))
    for i in hits:
        lines[i] = EMAIL.sub(lambda m: EMAIL_MASK if _private(m[0]) else m[0], lines[i])
    return "\n".join(lines)


def drop_private_passage(text: str, accession: str | None) -> str:
    """Cut the passage named for this accession, keeping any page marker inside it."""
    if accession not in PRIVATE_PASSAGES:
        return text
    first, last = (r"\s+".join(map(re.escape, words.split())) for words in PRIVATE_PASSAGES[accession])
    return re.sub(rf"{first}.*?{last}", lambda m: PRIVATE_MASK + "".join(f"\n{mark}\n" for mark in re.findall(r"^--- PAGE \d+ ---$", m[0], re.M)), text, flags=re.S)


def mask_filing(text: str, accession: str | None) -> str:
    return mask(drop_private_passage(text, accession), accession in individual_accessions())


def committed_text() -> list[tuple[Path, str | None]]:
    """Every committed filing text with its accession."""
    rows: list[tuple[Path, str | None]] = [(p, p.name[:13]) for p in sorted((S / "filings/text").glob("*.txt"))]
    rows += [(ROOT / d["text"], d["accession"]) for d in json.loads((S / "abeyance-manifest.json").read_text(encoding="utf-8"))["documents"]]
    rows += [(p, p.parent.name.split("__")[0]) for p in sorted((S / "comments/files").glob("*/*.txt"))]
    rows += [(p, p.stem) for p in sorted((S / "comments/ocr").glob("*.txt"))]
    rows += [(p, p.name[:13]) for p in sorted((S / "originals").glob("*.txt"))]
    return rows


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--write", action="store_true", help="mask in place")
    args = ap.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    rows = committed_text()
    if not rows:
        logging.error("no filing text found")
        return 1
    dirty = 0
    for path, accession in rows:
        # newline="" keeps the carriage returns some committed extractions carry.
        with path.open(encoding="utf-8", newline="") as f:
            old = f.read()
        new = mask_filing(old, accession)
        if new == old:
            continue
        dirty += 1
        if args.write:
            with path.open("w", encoding="utf-8", newline="") as f:
                f.write(new)
        logging.info("%s %s", "masked" if args.write else "unmasked contact details:", path.relative_to(ROOT))
    logging.info("%d files checked, %d %s", len(rows), dirty, "masked" if args.write else "with private contact details")
    if dirty and not args.write:
        logging.error("run: python3 tools/mask_contacts.py --write, then sh tools/refresh.sh")
    return 1 if dirty and not args.write else 0


if __name__ == "__main__":
    sys.exit(main())
