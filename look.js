// Day or night, and the link at the foot of every page. Day or night: as the computer is set, until the visitor chooses. Loaded in the head, before anything is drawn.
(() => {
  const root = document.documentElement, dark = matchMedia('(prefers-color-scheme: dark)');
  const kept = () => { try { return localStorage.getItem('look'); } catch { return null; } };
  let look = kept();
  const night = () => look ? look === 'night' : dark.matches;
  const show = () => {
    if (look) root.dataset.look = look; else delete root.dataset.look;
    const b = document.getElementById('look');
    if (b) { b.textContent = night() ? '☀\uFE0E Day' : '☾\uFE0E Night'; b.title = night() ? 'Day colours' : 'Night colours'; }
  };
  show();
  dark.addEventListener('change', show);
  addEventListener('storage', e => { if (e.key === 'look') { look = kept(); show(); } });
  addEventListener('pageshow', () => { look = kept() ?? look; show(); });
  document.addEventListener('DOMContentLoaded', () => {
    show();
    // at the foot of every page: the public repository (user, 2026-12-30)
    let foot = document.querySelector('body > footer');
    if (!foot) { foot = document.createElement('footer'); document.querySelector('main').after(foot); }
    const p = foot.appendChild(document.createElement('p')), a = p.appendChild(document.createElement('a'));
    p.id = 'repo'; a.href = 'https://github.com/kondannyobhikkhu/pali-pitaka-press'; a.textContent = 'The repository of this website';
    document.getElementById('look').onclick = () => {
      look = night() ? 'day' : 'night';
      try { localStorage.setItem('look', look); } catch { /* private window */ }
      show();
    };
  });
})();
