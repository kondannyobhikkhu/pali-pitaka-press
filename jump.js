// Pali Issues: the row of sections stays at the top of the window, shows which section one is in, and has a Top button
(() => {
  const bar = document.getElementById('jump'), links = [...bar.querySelectorAll('a')], parts = links.map(a => document.querySelector(a.hash));
  const top = Object.assign(document.createElement('button'), { type: 'button', textContent: '↑ Top', id: 'top' });
  top.onclick = () => { history.replaceState(null, '', location.pathname); scrollTo(0, 0); };
  bar.append(top);
  const high = () => document.documentElement.style.setProperty('--jump', bar.offsetHeight + 'px');
  let last;
  const mark = () => {
    const y = bar.offsetHeight + 40, end = innerHeight + scrollY >= document.documentElement.scrollHeight - 2;
    const n = end ? parts.length - 1 : parts.findLastIndex(p => p.getBoundingClientRect().top <= y);
    if (n === last) return;
    last = n; links.forEach((a, i) => i === n ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current'));
    if (n >= 0) bar.scrollTo({ left: links[n].offsetLeft - bar.offsetLeft - 40 });
  };
  addEventListener('scroll', mark, { passive: true }); addEventListener('resize', () => { high(); mark(); });
  document.fonts.ready.then(high); high(); mark();
})();
