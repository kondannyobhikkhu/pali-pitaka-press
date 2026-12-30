// A short meaning under each word of any Pāli line, looked up when it is asked for. The words: gloss/, made by bin/gloss.py from the Digital Pāli Dictionary.
// Gloss.link(text) -> the text as nodes, each word a link to the dictionary (dpdict.net) in a new tab; nothing is loaded for it.
// Gloss.line(text) -> promise of [{ w: word as printed, g: meaning or null }]; Gloss.fill(element, text) puts the glossed text into the element.
window.Gloss = (() => {
  const at = document.currentScript.src.replace(/[^/]*$/, ''), PUNCT = '“”‘’"\'.,;:!?()[]-—–…', known = new Map(), files = new Map(), pairs = new Map(); let first = [];
  const load = name => { if (!files.has(name)) files.set(name, new Promise((ok, no) => { const s = document.createElement('script'); s.src = `${at}gloss/${name}.js`; s.onload = ok; s.onerror = () => { files.delete(name); s.remove(); no(new Error('gloss')); }; document.head.append(s); })); return files.get(name); };
  const strip = s => { let a = 0, b = s.length; while (a < b && PUNCT.includes(s[a])) a++; while (b > a && PUNCT.includes(s[b - 1])) b--; return s.slice(a, b); };
  // the same words as words() in bin/gloss.py; a quotation's ti is no word of its own
  function words(text) {
    const out = [];
    for (const raw of text.replace(/\{[^{}]*\}/g, ' ').normalize('NFC').split(/\s+/)) {
      const core = strip(raw), q = /^(.*?)[”’]+(n?)(ti|tipi|tveva)$/.exec(core), form = q ? q[1] + (q[2] ? 'ṃ' : '') : core, k = [...form.toLowerCase()].filter(c => !PUNCT.includes(c)).join('').replaceAll('ṁ', 'ṃ');
      if (k && !/[\d<>|=*/_]/.test(k)) out.push({ k, w: raw }); else if (raw && out.length) out.at(-1).w += ' ' + raw;
    }
    return out;
  }
  const file = k => { let a = 0, b = first.length; while (a < b) { const m = (a + b) >> 1; if (first[m] <= k) a = m + 1; else b = m; } return a - 1; };
  async function line(text) {
    await load('common');
    const w = words(text), need = new Set(w.filter(x => !known.has(x.k)).map(x => file(x.k)).filter(n => n >= 0));
    await Promise.all([...need].map(n => load(String(n).padStart(2, '0'))));
    const u = w.map(x => ({ w: x.w, g: known.get(x.k) ?? null }));
    for (let i = 0; i < w.length; i++) for (const n of [4, 3, 2]) if (i + n <= w.length) for (const [j, g] of pairs.get(w.slice(i, i + n).map(x => x.k).join(' ')) ?? []) {
      if (j >= 0) u[i + j].g = g; else { u[i] = { w: w.slice(i, i + n).map(x => x.w).join(' '), g }; for (let m = 1; m < n; m++) u[i + m].w = ''; }
    }
    return u.filter(x => x.w);
  }
  // the word without its marks, and without the ti of a quotation, is looked up; what is no word stays plain text. Not reached with Tab, so that the buttons are
  const link = text => text.split(/(\s+)/).filter(Boolean).map(s => { const k = words(s)[0]?.k; if (!k || k === 'pe') return s; const a = document.createElement('a'); a.className = 'dpd'; a.href = 'https://dpdict.net/?q=' + encodeURIComponent(k); a.target = '_blank'; a.rel = 'noopener noreferrer'; a.tabIndex = -1; a.textContent = s; return a; });
  // the text of the element, each word with its meaning under it; false if the words could not be loaded
  async function fill(box, text) {
    const make = (c, t, l) => { const e = document.createElement('span'); e.className = c; e.textContent = t; if (l) e.lang = l; return e; };
    let a; try { a = await line(text); } catch { return false; }
    box.replaceChildren(...a.flatMap(x => { const e = make('gl', ''); const g = make('gw', '', 'pi'); g.append(...link(x.w)); e.append(g, ' ', make('gm', x.g ?? '–', 'en')); return [e, ' ']; })); return true;
  }
  return {
    start(w, p, f) { for (const k in w) known.set(k, w[k]); for (const k in p) pairs.set(k, p[k]); first = f; }, add(_, w) { for (const k in w) known.set(k, w[k]); }, line, fill, link
  };
})();
