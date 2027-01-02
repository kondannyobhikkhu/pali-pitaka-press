// The book as a LaTeX file (LuaLaTeX or XeLaTeX): the layout of book.typ in TeX, complete in one file, with macros that are easy to change.
// books: as for book.typ, [{p: {ref, title, lines}, e: {title, source, lines} or null}]; o: the choices of the Books page, with the cover, [{t, size, style}]
const SPECIAL = { '\\': '\\textbackslash{}', '{': '\\{', '}': '\\}', $: '\\$', '&': '\\&', '#': '\\#', '%': '\\%', _: '\\_', '^': '\\textasciicircum{}', '~': '\\textasciitilde{}' };
const t = s => s.replace(/[¶¦]/g, '').trim().replace(/[\\{}$&#%_^~]/g, c => SPECIAL[c]).replace(/ -/g, '~-');      // a closing dash never stands alone on the next line
const n = (x, d = 2) => String(+x.toFixed(d));

// Cinzel lacks the dotted letters: letter + dot
const BELOW = { ṭ: 't', ḍ: 'd', ṇ: 'n', ḷ: 'l', Ṭ: 'T', Ḍ: 'D', Ṇ: 'N', Ḷ: 'L' }, ABOVE = { ṁ: 'm', ṅ: 'n', Ṁ: 'M', Ṅ: 'N' };
const dotted = s => t(s).replace(/[ṭḍṇḷṬḌṆḶ]/g, c => `\\dotbelow{${BELOW[c]}}`).replace(/[ṁṅṀṄ]/g, c => `\\dotabove{${ABOVE[c]}}`);

function coverLines(rows) {
  const size = { large: 25, medium: 17, small: 13 };
  return rows.map((r, i) => {
    const slant = r.style === 'italic' || r.style === 'both', z = size[r.size] * (slant ? 1.08 : 1), font = { normal: 'CoverFont', bold: 'CoverBold', italic: 'CoverItalic', both: 'CoverBoldItalic' }[r.style];
    return `${i ? `\\vspace{${size[r.size] < size[rows[i - 1].size] ? 9 : 20}pt}` : ''}{\\${font}\\fontsize{${n(z)}}{${n(z * 1.2)}}\\selectfont ${r.t.trim().split('\n').map(x => [x, (slant ? t : dotted)(x)]).map(([x, y]) => !y ? '\\strut' : /\s/.test(x.trim()) ? y : `\\Fit{${y}}`).join('\\\\{}\n  ')}\\par}`;
  }).join('\n');
}

const FONTS = {                                   // files as in TeX Live, then the name of the font installed on the computer
  'EB Garamond': ['EBGaramond-Regular.otf', 'EBGaramond-SemiBold.otf'],
  'Libertinus Serif': ['LibertinusSerif-Regular.otf', 'LibertinusSerif-Semibold.otf'],
  'Charis SIL': ['CharisSIL-Regular.ttf', 'CharisSIL-Bold.ttf'],
};

// spacing: the numbers of book.typ
const TIGHT = { line: 1.03, inPair: .09, pair: .24, side: .41, top: .28, bottom: .4, number: 11, above: 8, below: 3.6 };
const normal = folded => ({ line: 1.2, inPair: .12, pair: .55, side: folded ? .7 : 1, top: folded ? .65 : .9, bottom: folded ? .8 : 1, number: 24, above: 18, below: 7 });

function running(lines) {                         // Pāli alone: VRI's paragraphs (¶) and verse lines (¦)
  const out = [];
  for (const para of lines.filter(Boolean).join(' ').split('¶')) {
    const rows = para.split('¦').map(x => x.trim()).filter(Boolean);
    if (!rows.length) continue;
    if (rows.length > 1) out.push(`\\Verse{${rows.map(t).join('\\\\{}\n  ')}}`);
    else if (rows[0].length < 90 && !/[.,;?!…”’–-]/.test(rows[0])) out.push(`\\Heading{${t(rows[0])}}`);
    else out.push(`\\Para{${t(rows[0])}}`);
  }
  return out;
}

export function tex(books, o) {
  const folded = o.fold === 'yes', share = { 'x-tight': 0, tight: .5, normal: 1 }[o.spacing], N = normal(folded);
  const sp = Object.fromEntries(Object.entries(TIGHT).map(([k, v]) => [k, v + (N[k] - v) * share]));
  const [w, h] = o.paper === 'a4' ? [210, 297] : [215.9, 279.4], P = +o.pali, E = +o.english, [reg, bold] = FONTS[o.font], eng = books.some(b => b.e);
  const sources = [...new Set(books.map(b => b.e?.source).filter(Boolean))];
  const out = [`% !TeX program = lualatex
% ${(o.cover[0]?.t ?? 'Suttas').trim().replace(/\s+/g, ' ')}: made with Pali Piṭaka Press, ${new Date().toLocaleDateString('sv')}
% Build it with:  latexmk -lualatex FILE.tex
% The sizes, spacing and the look of each part are set below, before \\begin{document}.${folded ? '\n% The pages are half sheets, in reading order. For a folded booklet print the PDF with your program’s “booklet” setting.' : ''}
\\documentclass[twoside]{article}
\\usepackage[paperwidth=${n(folded ? h / 2 : w)}mm, paperheight=${n(folded ? w : h)}mm, hmargin=${n(sp.side, 3)}in, top=${n(sp.top, 3)}in, bottom=${n(sp.bottom, 3)}in,
  headheight=0pt, headsep=0pt, footskip=${n(sp.number)}pt]{geometry}
\\usepackage{fontspec}
\\usepackage{fancyhdr}
\\usepackage{graphicx}

% ---- fonts: ${o.font}, from TeX Live or from this computer
\\IfFontExistsTF{${reg}}{\\setmainfont{${reg}}\\newfontfamily\\HeadFont{${bold}}}{%
  \\setmainfont{${o.font}}\\newcommand{\\HeadFont}{\\bfseries}}
\\IfFontExistsTF{Cinzel-Regular.ttf}{\\newfontfamily\\CoverFont{Cinzel-Regular.ttf}}{\\newcommand{\\CoverFont}{}}
\\IfFontExistsTF{Cinzel-Bold.ttf}{\\newfontfamily\\CoverBold{Cinzel-Bold.ttf}}{\\newcommand{\\CoverBold}{\\CoverFont\\bfseries}}
\\IfFontExistsTF{EBGaramond-Italic.otf}{\\newfontfamily\\CoverItalic{EBGaramond-Italic.otf}}{\\newcommand{\\CoverItalic}{\\itshape}}   % Cinzel has no italic
\\IfFontExistsTF{EBGaramond-SemiBoldItalic.otf}{\\newfontfamily\\CoverBoldItalic{EBGaramond-SemiBoldItalic.otf}}{\\newcommand{\\CoverBoldItalic}{\\bfseries\\itshape}}

% ---- sizes and spacing
\\newcommand{\\PaliSize}{\\fontsize{${P}}{${n(P * sp.line)}}\\selectfont}
\\newcommand{\\EnglishSize}{\\fontsize{${E}}{${n(E * sp.line)}}\\selectfont}
\\newlength{\\PairGap}\\setlength{\\PairGap}{${n(P * sp.pair)}pt plus 1pt minus 0.6pt}   % between one pair (or paragraph) and the next
\\newlength{\\InPairGap}\\setlength{\\InPairGap}{${n(P * sp.inPair)}pt}                   % between the Pāli and its English
\\newlength{\\Indent}\\setlength{\\Indent}{14pt}                          % of the English, and of verses
\\pagestyle{fancy}\\fancyhf{}\\renewcommand{\\headrulewidth}{0pt}
\\fancyfoot[LE,RO]{\\fontsize{9}{11}\\selectfont\\thepage}
\\raggedright\\flushbottom
\\setlength{\\parindent}{0pt}\\setlength{\\parskip}{0pt}
\\hyphenpenalty=10000 \\exhyphenpenalty=10000 \\clubpenalty=10000 \\widowpenalty=10000 \\lineskiplimit=-4pt

% ---- the parts of the text
\\newcommand{\\Indented}[1]{{\\leftskip=\\Indent\\leavevmode #1\\par}}
\\newcommand{\\Eng}[1]{{\\EnglishSize\\Indented{#1}}}
% \\Pair{Pāli}{English}: kept on one page where it can be; either may be empty
\\newcommand{\\Pair}[2]{\\begingroup\\interlinepenalty=9000
  \\ifx\\relax#1\\relax\\else{\\PaliSize\\leavevmode #1\\par}\\fi
  \\ifx\\relax#1\\relax\\else\\ifx\\relax#2\\relax\\else\\nobreak\\vspace{\\InPairGap}\\nobreak\\fi\\fi
  \\ifx\\relax#2\\relax\\else\\Eng{#2}\\fi
  \\endgroup\\penalty-50\\vspace{\\PairGap}}
\\newcommand{\\Para}[1]{{\\PaliSize\\leavevmode #1\\par}\\vspace{\\PairGap}}
\\newcommand{\\Verse}[1]{{\\PaliSize\\interlinepenalty=500\\Indented{#1}}\\vspace{\\PairGap}}
\\newcommand{\\Heading}[1]{\\vspace{${n(.3 * P)}pt}{\\HeadFont\\PaliSize\\leavevmode #1\\par}\\nobreak\\vspace{\\PairGap}\\nobreak}
% \\Sutta{name and number}{English title}
\\newcommand{\\Sutta}[2]{\\penalty-300\\vspace{${n(sp.above)}pt}%
  {\\HeadFont\\fontsize{12}{14.5}\\selectfont\\leavevmode #1\\par}\\addcontentsline{toc}{subsection}{#1}%
  \\ifx\\relax#2\\relax\\else\\nobreak\\Eng{#2}\\fi\\nobreak\\vspace{${n(sp.below)}pt}\\nobreak}
\\newcommand{\\dotbelow}[1]{\\ooalign{#1\\cr\\hidewidth\\raisebox{-.55ex}{.}\\hidewidth\\cr}}   % Cinzel has no dotted letters
\\newcommand{\\dotabove}[1]{\\ooalign{#1\\cr\\hidewidth\\raisebox{\\dimexpr\\fontcharht\\font\`#1+.12ex\\relax}{.}\\hidewidth\\cr}}

\\newcommand{\\Fit}[1]{\\sbox0{#1}\\ifdim\\wd0>\\linewidth\\resizebox{\\linewidth}{!}{\\usebox0}\\else\\usebox0\\fi}   % a cover word wider than the page is made smaller

\\begin{document}
% ---- cover
\\thispagestyle{empty}
{\\centering\\vspace*{${o.cover.length > 8 ? '.08' : '.3'}\\textheight}
${coverLines(o.cover)}
}\\vfill\\clearpage`];
  if (o.contents === 'yes') out.push('\\renewcommand{\\contentsname}{Contents}\n{\\fontsize{10}{13}\\selectfont\\tableofcontents\\vfill\\clearpage}');
  books.forEach(({ p, e }, k) => {
    const name = p.title ? `${p.title}, ${p.ref}` : p.ref;
    out.push('', `% ======== ${p.ref}`);
    if (k && o.start === 'page') out.push('\\vfill\\clearpage');
    out.push(`\\Sutta{${t(name)}}{${t(e?.title ?? '')}}`);
    out.push(...e ? p.lines.map((x, i) => `\\Pair{${t(x)}}{${t(e.lines[i])}}`) : running(p.lines));
  });
  out.push('', '% ---- last page', '\\vfill\\clearpage\\thispagestyle{empty}',
    '{\\centering\\fontsize{8}{14}\\selectfont\\vspace*{\\fill}', 'Pāli: Chaṭṭha Saṅgāyana Tipiṭaka (Vipassana Research Institute).\\par',
    ...sources.map(s => t(s) + '\\par'), ...(eng && o.own !== 'yes' ? ['For personal study; not for distribution.\\par'] : []), '\\vspace*{\\fill}}', '\\end{document}', '');
  return out.join('\n');
}

/** Only the text, for \\input or \\include in somebody's own document: \\Sutta, then \\Pair for each line (Pāli alone: \\Para, \\Verse, \\Heading). */
export function pairs(books) {
  const body = books.flatMap(({ p, e }) => ['', `\\Sutta{${t(p.title ? `${p.title}, ${p.ref}` : p.ref)}}{${t(e?.title ?? '')}}`, '',
    ...e ? p.lines.map((x, i) => `\\Pair{${t(x)}}{${t(e.lines[i])}}`) : running(p.lines)]);
  const LOOK = { Sutta: ['[2]', '\\par\\bigskip\\textbf{#1}\\par #2\\par\\medskip', 'name and number, English title'], Pair: ['[2]', '#1\\par #2\\par\\medskip', 'Pāli, English; either may be empty'],
    Para: ['[1]', '#1\\par\\medskip', 'a paragraph of Pāli'], Verse: ['[1]', '#1\\par\\medskip', 'a verse, its lines ended by \\\\'], Heading: ['[1]', '\\textbf{#1}\\par', 'a heading inside a sutta'] };
  const sources = [...new Set(books.map(b => b.e?.source).filter(Boolean))];
  return [`% Text only, from Pali Piṭaka Press, ${new Date().toLocaleDateString('sv')}. Pāli: Chaṭṭha Saṅgāyana Tipiṭaka (Vipassana Research Institute).${sources.length ? ` ${sources.join('; ').replace(/\s+/g, ' ')}.` : ''}`,
    '% In your own document:  \\input{this-file}   (or \\include, which starts a new page). Use LuaLaTeX or XeLaTeX and a font with the Pāli letters.',
    '% The look is yours: define these commands with \\newcommand in your preamble. What stands here is used only where you have not.',
    ...Object.entries(LOOK).filter(([k]) => body.some(x => x.startsWith(`\\${k}{`))).map(([k, [args, look, what]]) => `\\providecommand{\\${k}}${args}{${look}}   % ${what}`),
    ...body, ''].join('\n');
}
