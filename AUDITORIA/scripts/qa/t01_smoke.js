// Barrido: cada usuario (clave común) entra y recorre todas las pantallas; se anotan errores JS y textos rotos.
const L = require('./lib');
(async () => {
  const users = ['Paula', 'Johana', 'Brenda', 'Otra circulante', 'Agustina Piccoli', 'Juan', 'Directores (solo ver)'];
  for (const u of users) {
    const p = await L.open(u, { vp: { width: 1280, height: 900 } });
    const tabs = await p.evaluate(() => [...document.querySelectorAll('nav [data-a=go], #tabs [data-a=go], [data-a=go]')].map(b => b.dataset.v + (b.dataset.s ? '/' + b.dataset.s : '') + ':' + b.innerText.replace(/\s+/g, ' ').slice(0, 25)));
    L.log('==', u, 'tabs:', [...new Set(tabs)].join(' | '));
    await L.go(p, 'mas'); const mas = await p.evaluate(() => [...document.querySelectorAll('#main [data-a=go]')].map(b => b.dataset.v + (b.dataset.s ? '/' + b.dataset.s : '')));
    L.log('   Más:', mas.join(' '));
    for (const vs of [...new Set([...tabs.map(t => t.split(':')[0]), ...mas])]) { const [v, s] = vs.split('/'); await L.go(p, v, s); const t = await L.mainText(p); const bad = t.match(/undefined|NaN|\[object|false|null/g); if (bad) L.log('   TEXTO ROTO en', vs, bad.slice(0, 5), t.slice(Math.max(0, t.search(/undefined|NaN|\[object|null/) - 60)).slice(0, 160).replace(/\n/g, ' ')); }
    await p.context().close();
  }
  await L.close();
})();
