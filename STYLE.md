# The style of the pages

Everything here is set once, in `base.css`. A page's own file arranges the page; it sets no size, colour or rounding of its own.

**Fonts.** Cinzel: the site's name and the ovals of the homepage. Garamond (EB Garamond): everything else. Technical Details has one more, for code.

**Sizes.** Six; a new page uses these and no others.

| Name | px | For |
|---|---|---|
| `--title` | 34 | the main heading of a page; the word opened on the Words page |
| `--head` | 26 | the site's name, the ovals' names, headings of sections, the sutta's name in the Reader; Sort, Set, Print |
| `--sub` | 21 | smaller headings |
| `--read` | 20 | the Pāli in the Reader |
| `--body` | 18 | all ordinary text, menus, buttons |
| `--small` | 15 | notes, labels, line numbers |

The cover on the Book Maker shows Large, Medium, Small as `--head`, `--sub`, `--body`. The printed book has its own sizes (`book.typ`, `tex.js`).

**Colours.** `--bg --panel --ink --soft --line --accent --on --bad --mark`, each for day and night. Only the homepage has more: one colour for each oval.

**Shapes.** `--round` for boxes, buttons and marks; `--pill` for the labels on the arrows; ovals and round switches.

**Buttons.** All alike. The one main button of a page has `class="first"`: filled with the accent colour.

**Margins.** `--side` at the edges of every page.

Pali Issues and Technical Details are written in PaliTexts with sizes of their own; `bin/get_report.py` (`SIZES`) turns them into these, and stops at one it does not know.

To check: `grep -nE "font(-size)?: ?[^;}]*[0-9](px|rem|em)" *.css` shows only `base.css`.
