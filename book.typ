// The dense layout of tex/dense.tex + tex/preview_style.tex in Typst. Builds a book from one or more suttas.
// The one layout of the books (app.js).
// The texts: /data/book.json; the cover: /data/cover.json, [{t, size, style}] from cover.js. Inputs, all strings: eng=yes|no paper=letter|a4 fold=yes|no (half-size pages for a booklet)
// pali=11 english=9 (sizes) font spacing=x-tight|tight|normal
// contents=yes|no start=page|on (each sutta on a new page) own=yes (the reader's own English)
#let get(k, d) = sys.inputs.at(k, default: d)
#let P = float(get("pali", "11")) * 0.99626pt        // TeX's pt is a little smaller
#let E = float(get("english", "9")) * 0.99626pt
#let font = get("font", "EB Garamond")
#let with-eng = get("eng", "yes") == "yes"
#let sheet = if get("paper", "letter") == "a4" { (210mm, 297mm) } else { (8.5in, 11in) }
#let (W, H) = if get("fold", "no") == "yes" { (sheet.at(1) / 2, sheet.at(0)) } else { sheet }
#let suttas = json("/data/book.json")                   // [(p: a Pāli entry, e: its English entry or none)]
#let contents = get("contents", "no") == "yes"

#let up = 0.8
#let down = 0.23
#let L = if with-eng { E } else { P }                 // the size of a pair's last line

// ---- spacing: x-tight (the user's 2018 booklet), normal (usual book setting), tight = exactly halfway between them
#let folded = get("fold", "no") == "yes"
#let x-tight = (
  line: 1.03,                                         // line spacing, x font size
  in-pair: 0.09, pair: 0.24,                          // added between Pāli and its English, and between pairs, x Pāli size
  side: 0.41in, top: 0.28in, bottom: 0.4in,           // margins; bottom: to the last line of text
  number: 11pt,                                       // from the last line down to the page number
  above: 8pt, below: 3.6pt)                           // around a sutta's heading
#let normal = (
  line: 1.2, in-pair: 0.12, pair: 0.55,
  side: if folded { 0.7in } else { 1in }, top: if folded { 0.65in } else { 0.9in }, bottom: if folded { 0.8in } else { 1in },
  number: 24pt, above: 18pt, below: 7pt)
#let share = ("x-tight": 0, tight: 0.5, normal: 1).at(get("spacing", "x-tight"))
#let sp = x-tight.pairs().map(((k, v)) => (k, v + (normal.at(k) - v) * share)).to-dict()

#let shrink = 0.6pt                                   // as TeX's: gaps start this much smaller, then fill the page
#let lead = sp.line - up - down                       // between the lines of one text, x its size
#let in-pair = sp.line * E + sp.in-pair * P - down * P - up * E
#let gap = (sp.line + sp.pair) * P - up * P - down * L - shrink
#set text(font: font, size: P, top-edge: up * 1em, bottom-edge: -down * 1em, hyphenate: false, lang: "en")
#set par(leading: lead * P, spacing: 0pt, justify: false, linebreaks: "simple")
#set block(spacing: 0pt)
#set page(width: W, height: H, margin: (x: sp.side, top: sp.top - gap, bottom: sp.bottom - down * L),
  footer-descent: 0pt,
  footer: context {
    let n = counter(page).get().first()
    if n > 1 and n < counter(page).final().first() {
      v(sp.number - down * L)
      align(if calc.odd(n) { right } else { left }, text(size: 9pt, top-edge: "baseline", str(n)))
    }
  })

#let eng(s) = pad(left: 14pt, { set par(leading: lead * E); set text(size: E); s })
#let dash(s) = s.replace(" -", "\u{A0}-")                // a closing dash never stands alone on the next line
#let unmark(s) = dash(s.replace(regex("[¶¦]"), ""))
#let pair(p, e, space) = {
  let body = {
    v(space)
    if p != "" { text(size: P, p); parbreak() }
    if p != "" and e != "" { v(in-pair) }
    if e != "" { eng(e) }
  }
  // a pair stays on one page, unless it is so long that moving it would leave a big hole
  if p.len() + e.len() < 400 { block(width: 100%, breakable: false, body) } else {
    layout(area => {
      let tall = measure(block(width: area.width, body)).height > (H - sp.top - sp.bottom) / 4
      block(width: 100%, breakable: tall, body)
    })
  }
}

// Pāli alone: VRI's own paragraphs (¶) and verse lines (¦), running on from page to page
#let running(lines) = {
  let first = true
  for para in dash(lines.filter(l => l != "").join(" ")).split("¶") {
    let rows = para.split("¦").map(x => x.trim()).filter(x => x != "")
    if rows.len() == 0 { continue }
    let space = if first { 0pt } else { gap }
    if not first { v(1fr, weak: true) }
    first = false
    set text(size: P)
    if rows.len() > 1 {                                 // a verse
      block(width: 100%, breakable: rows.len() > 8, { v(space); pad(left: 14pt, rows.join(linebreak())) })
    } else if rows.first().len() < 90 and rows.first().find(regex("[.,;?!…”’–-]")) == none {      // VRI's heading inside a sutta
      block(width: 100%, sticky: true, { v(space + 0.3 * P); text(weight: 600, rows.first()) })
    } else {
      block(width: 100%, { v(space); rows.first() })
    }
  }
}

// cover
// Cinzel lacks the dotted letters: letter + dot, as \dotbelow and \dotabove in tex/preamble.tex
#let below = (ṭ: "t", ḍ: "d", ṇ: "n", ḷ: "l", Ṭ: "T", Ḍ: "D", Ṇ: "N", Ḷ: "L")
#let above = (ṁ: "m", ṅ: "n", Ṁ: "M", Ṅ: "N")
// the box ends at the baseline: versions of Typst differ in where they put a box that goes below it
#let dotted(c, dy) = box({ set text(bottom-edge: "baseline"); c; place(center + bottom, dy: dy, box(".")) })
#let cinzel(size, s) = text(font: "Cinzel", size: size, for c in s.clusters() {
  if c in below { dotted(below.at(c), 0.27em) } else if c in above {
    dotted(above.at(c), if c in "ṁṅ" { -0.68em } else { -0.8em })
  } else { c }
})
// Cinzel has no italic: those lines are in EB Garamond's
#let cover-line(r, k: 1) = {
  let size = k * (large: 25pt, medium: 17pt, small: 13pt).at(r.size)
  let bold = r.style in ("bold", "both")
  r.t.trim().split("\n").map(x => if r.style in ("italic", "both") {
    text(font: "EB Garamond", size: size * 1.08, style: "italic", weight: if bold { 600 } else { 400 }, x)
  } else { text(weight: if bold { 700 } else { 400 }, cinzel(size, x)) }).join(linebreak())
}
#page(footer: none, layout(area => {
  let rows = json("/data/cover.json")
  let rank = (large: 2, medium: 1, small: 0)
  let body = align(center, for (i, r) in rows.enumerate() {
    // what is smaller belongs to the line above it
    if i > 0 { v(if rank.at(r.size) < rank.at(rows.at(i - 1).size) { 9pt } else { 20pt }) }
    set par(leading: 0.35em)
    // a word wider than the page (saddhammappatirūpakasuttaṁ) makes its line smaller, until it fits
    let wide = calc.max(1pt, ..r.t.split(regex("\s+")).filter(x => x != "").map(x => measure(cover-line((..r, t: x))).width))
    block(width: 100%, cover-line(r, k: calc.min(1, 0.98 * area.width / wide)))
  })
  let tall = measure(block(width: area.width, body)).height
  v(calc.max(0pt, calc.min(area.height * 30%, (area.height - tall) / 2)))
  body
}))

#show heading: it => it.body
#if contents {
  set text(size: 10pt)
  show outline.entry: it => block(above: 3pt, below: 0pt, link(it.element.location(), it.element.supplement + box(width: 1fr, repeat(gap: 3pt)[.]) + " " + it.page()))
  text(size: 12pt, weight: 600)[Contents]; v(6pt)
  outline(title: none)
  v(100000fr)
  pagebreak()
}

#for (k, s) in suttas.enumerate() {
  let new = get("start", "on") == "page"
  let name = if s.p.title == "" { s.p.ref } else { s.p.title + ", " + s.p.ref }
  let both = with-eng and s.e != none
  if k > 0 { if new { v(100000fr); pagebreak() } else { v(1fr, weak: true) } }
  block(breakable: false, sticky: true, {
    v(gap + if k > 0 and not new { sp.above } else { 0pt })
    heading(supplement: name, text(size: 12pt, weight: 600, name)); parbreak()
    if both and s.e.title != "" { v(lead * E); eng(s.e.title) }
    v(sp.below)
  })
  if both {
    for (i, p) in s.p.lines.enumerate() {
      if i > 0 { v(1fr, weak: true) }                   // weak: gone at the foot of a page, so the text reaches it
      pair(unmark(p), s.e.lines.at(i), if i > 0 { gap } else { 0pt })
    }
  } else { running(s.p.lines) }
}
#v(100000fr)
#pagebreak()
#align(center + horizon, text(size: 8pt, {
  set par(spacing: 6pt)
  [Pāli: Chaṭṭha Saṅgāyana Tipiṭaka (Vipassana Research Institute).]
  if with-eng {
    for src in suttas.filter(s => s.e != none).map(s => s.e.source).filter(x => x != "").dedup() { parbreak(); src }
    if get("own", "no") != "yes" { parbreak(); [For personal study; not for distribution.] }
  }
}))
