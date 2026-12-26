# Restored abbreviations (peyyāla): how it works, and what this page has to do with it

Written 2026-12-25 by the Claude session that did the restoring. In the code since 2026-12-26 and checked in the browser (books in Pāli, with
Bodhi, and with a made-up English of one's own; MN 10, 22, 60, 77, 133, AN 6.63).

## State (2026-12-26)

- Every "…" (`{pe}`) in VRI's Majjhima, and in the 355 substantive suttas of the Aṅguttara, has its words, in
  `PaliTexts/Nikayas_bb_vri/<MN|AN>/data/`.  Left as printed: the Aṅguttara's repetition series and
  name-change suttas, and nearly all of DN, SN and KN.
- Restored by AI and read once by AI: **not approved by the user** (`"peyyala": {"status": "open"}`; `open` in this page's index).
- The text files are never changed.
- This page conforms: `PaliTexts/bin/export_json.py`, `get_suttas.py`, `ids.py`, `forai.js`, `app.js` and `check_public.py` were changed for it on 2026-12-26 (below).

## How a gap was filled

One question per sutta to an AI: for each numbered gap, which passage does it stand for? The AI only *points* to a passage (in the
same sutta or another) and names whole-word swaps (this speaker for that one, eye -> ear). A program then *copies* the words from VRI,
line breaks included. So the Pāli is VRI's own wording, not composed; swapped words and a few hand corrections are the only exceptions.
Nothing was taken from SuttaCentral's text.

## The data

Head of the file, the sutta's **sets** (one repeated passage each, with a plain English name):

    "sets": {"similes for sensual pleasures": {"kind": "l", "show": "first"}, ...}

An entry, on the line where its gap is, and the blocks at the end of the file:

    {"at": "pe", "k": 10, "text": "...", "put": ["R4", "R7"], "kind": "l", "set": "similes for sensual pleasures", ...}
    {"at": "word", "t": 412, "text": "santi kho, puṇṇa,", ...}
    "blocks": {"R4": ["line", "line"], "R7": ["line"]}

- `text` goes in at the gap and belongs to the written line. A `word` entry goes in front of word t: words the line has lost at its beginning. So every
  written line is complete in itself.
- Whole added lines are never in the entry: each different line of the sutta is stored once, in a block. R4.2 = line 2 of block R4. An entry's `put` names its
  blocks in order. `tail`: the written words after the gap start a new row, with these restored words (or none) before them.
- In Python, `sutta_data.load()` gives every entry its `lines` written out; `segments(path, named=True)` gives the names too.
- Other keys (`over`, `back`, `thru`, `more`, `src`): see the top of `PaliTexts/bin/sutta_data.py`.

## The choices (user's rule, 2026-12-25)

| kind | what | choices |
|---|---|---|
| `c` | copied from another sutta, usually one large block | all / off |
| `s` | refrain: the same words again | all / first / off |
| `l` | list: the same frame, one item changed | all / first / off |

- `first` = shown only on the first line of the file that has the set; "…" after that.
- A set's own `show` goes before the choice for its kind. If all kinds are off, nothing is restored, whatever `show` says.
- An entry without a set follows its kind (`first` = all).
- Default: everything shown, except sets marked `first` because they are very long or tiresome.
- The rule lives in ONE place, `chosen(data, modes)` in `sutta_data.py` (`modes`: `{'c': 'all', 's': 'first', 'l': 'all'}`); pvim has
  the same rule in Lua and is tested against it. Call it; do not write it again.

MN 22 is the model: "similes for sensual pleasures" is restored 45 times in the Pāli. It is fully restored, and marked `first`. One setting
turns the whole passage on or off; the other sets of the sutta are not affected.

## What the page gets (2026-12-26)

- `export_json.py` (PaliTexts) keeps the printed lines as `lines`; `put` says which rows take the place of a line when peyyāla is shown, `blocks` holds the added
  lines, and in the English file `face` says which Pāli row an English row belongs to. Described at the top of that script.
- `ids.py` pairs the printed lines with SC's numbers, so a restoration cannot shift a number.
- The page switches peyyāla on and off, Pāli and English separately (`build()` in `texts.js`). `rkey` changes when a restoration is corrected.
- `forai.js`: the AI gets a line with a gap as printed (`28.1`) and in full (`28.1F1`), and each R line once, at its first place; its English is put in at
  every return.
- A set marked `first` is exported as it is shown: written out the first time, "…" after that. The AI's Pāli and the book are always the same text.
- Not built, ask first: letting the reader choose the sets on the page.

## For the AI that translates

- One Pāli line, one English line; R lines count as lines and must fit every place where they return.
- A list where one item changes has separate lines for each item, so the English grammar can follow the item.

## Checks (read-only)

    python3 ../PaliTexts/bin/sutta_data.py --check                 # every data file fits its text
    python3 ../PaliTexts/bin/sutta_data.py --read FILE             # restored lines of a text, everything shown
    python3 ../PaliTexts/bin/peyyala.py --verify --lua             # approved suttas unchanged; Python and nvim agree

Do not edit `PaliTexts` from this folder's session. The one exception is by the user's word: a set's choice, with
`sutta_data.py --show UID "SET" all|first|off|-`.
