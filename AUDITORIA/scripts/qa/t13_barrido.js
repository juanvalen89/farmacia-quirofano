// Barrido: cada perfil (usuario personal) recorre todas las pantallas; se anotan errores de página y textos sospechosos.
// Uso: node t13_barrido.js [raros]  -> con "raros" siembra antes registros incompletos (como los que puede dejar una versión vieja o una importación).
const Q = require('./lib2'); const { L, flat } = Q;
(async () => {
  if (process.argv[2] === 'raros') {
    const C = await Q.cookieComun(); const id = () => 'raro' + Math.random().toString(36).slice(2, 10);
    const docs = [
      { t: 'cx', estado: 'cerrada', fecha: '', cirujano: 'Dr. Prueba A', pac: 'Paciente Raro 1', esp: 'Oftalmología', mod: 'of', items: [[68, 1, 800, 0, 0]] },
      { t: 'cx', estado: 'cerrada', fecha: '2026-12-01', pac: 'Paciente Raro 2' },
      { t: 'cx', estado: 'consumo', fecha: '2026-12-01', cirujano: 'Dr. Prueba A', esp: 'Plástica', mod: 'noexiste', items: [[99999, 1, 0, 0, 0]], hIni: '25:99', hFin: 'x' },
      { t: 'ing', prod: 99999, cant: 5, fecha: '2026-12-01' }, { t: 'ing', prod: 68, cant: 'cinco' },
      { t: 'fac', prov: 'Atramat' }, { t: 'fac', total: 1000, fecha: '2026-13-45', nro: 5 },
      { t: 'pago', monto: 100 }, { t: 'mcobro', monto: 1000 }, { t: 'mcargo', med: 'Dr. Prueba A' },
      { t: 'egr', fecha: '2026-12-01' }, { t: 'ingr' }, { t: 'transf', de: 'ARS' }, { t: 'arqueo', cta: 'NOEXISTE', saldo: 'x', fecha: '2026-12-01' },
      { t: 'cierre', per: '2026-11-23', tipo: 'sem' }, { t: 'prov' }, { t: 'oc', nro: 'OC-9999' }, { t: 'ped' }, { t: 'aj', prod: 68 }, { t: 'malias' }, { t: 'kit' }, { t: 'min' }, { t: 'mhist', cirujano: 'Dr. Prueba A' }, { t: 'cxc', fecha: '2026-12-01' }, { t: 'libro' }, { t: 'sueliq' }, { t: 'conteo' },
    ];
    let ok = 0, mal = [];
    for (const d of docs) { const r = await L.api('/api/write', { method: 'POST', cookie: C, body: { ops: [{ k: id(), op: 'set', col: 'mov', id: id(), data: { ...d, por: 'QA raro', ts: new Date().toISOString() } }] } }); if (r.status === 200) ok++; else mal.push(d.t + ':' + r.status + ' ' + JSON.stringify(r.data).slice(0, 90)); }
    L.log('registros raros sembrados (clave común, VALIDACION=registrar):', ok, 'de', docs.length, '| rechazados:', mal.join(' ; ') || 'ninguno');
  }
  const SOSP = /undefined|NaN|\[object|Invalid Date|\bnull\b|\bfalse\b|Infinity/;
  for (const n of ['Juan', 'Agustina Piccoli', 'Paula', 'Johana', 'Otra circulante', 'Directores (solo ver)']) {
    const errs = []; const p = await Q.per(n); p.on('pageerror', e => errs.push(e.message.slice(0, 160))); p.on('console', m => { if (m.type() === 'error' && !/Failed to load resource/.test(m.text())) errs.push('console: ' + m.text().slice(0, 160)); });
    if (n === 'Juan') { await L.go(p, 'mas', 'dir'); await p.waitForTimeout(300); if (await p.locator('#dir-clave').count()) { await p.fill('#dir-clave', 'dir'); await L.a(p, 'dirlogin', '', { wait: 900 }); } }
    const vistas = [['inicio'], ['cx'], ['stock'], ['pedidos'], ['caja'], ['mas']];
    for (const s of 'ing kits libro control min venc mov cta liq farm revm prov rep bal users dir'.split(' ')) vistas.push(['mas', s]);
    const res = [];
    const mira = async tag => { const r = await p.evaluate(() => { try { render(); return { ok: 1, t: document.querySelector('#main').innerText } } catch (e) { return { ok: 0, e: e.message + ' @ ' + (e.stack || '').split('\n')[1] } } }); if (!r.ok) res.push('ROMPE ' + tag + ': ' + r.e.slice(0, 220)); else { const m = r.t.match(SOSP); if (m) res.push('texto "' + m[0] + '" en ' + tag + ': …' + r.t.slice(Math.max(0, m.index - 70), m.index + 40).replace(/\n+/g, ' | ') + '…'); if (r.t.trim().length < 15) res.push('VACÍA ' + tag); } };
    for (const [v, s] of vistas) {
      await p.evaluate(([v, s]) => { try { closeSheet(); S.view = v; S.sub = s || null; } catch (e) { } }, [v, s]); await mira(v + (s ? '/' + s : ''));
      if (v === 'pedidos') for (const t of ['lista', 'ordenes', 'fac']) { await p.evaluate(t => { S.pedTab = t }, t); await mira('pedidos:' + t); }
      if (v === 'caja') { const tabs = await p.evaluate(() => [...document.querySelectorAll('[data-a=cajatab]')].map(b => b.dataset.t)); for (const t of tabs) { await p.evaluate(t => { cajaS().tab = t }, t); await mira('caja:' + t); } res.push('(caja: ' + tabs.length + ' pestañas)'); }
      if (s === 'dir') { await p.waitForTimeout(600); const tabs = await p.evaluate(() => [...document.querySelectorAll('[data-a=dirtab]')].map(b => b.dataset.t)); for (const t of tabs) { await p.locator(`[data-a=dirtab][data-t="${t}"]`).click().catch(() => { }); await p.waitForTimeout(250); await mira('dir:' + t); } res.push('(dirección: ' + tabs.length + ' pestañas)'); }
      if (s === 'cta') { const meds = await p.evaluate(() => { try { return ctaMeds() } catch (e) { return ['ERR ' + e.message] } }); for (const m of meds.slice(0, 8)) { await p.evaluate(m => { S.cta = { med: m } }, m); await mira('cuenta de ' + m); } await p.evaluate(() => { S.cta = { med: null } }); }
      if (s === 'liq') for (const per of ['sem', 'mes']) { await p.evaluate(per => { S.liq = S.liq || {}; S.liq.per = per }, per); await mira('liq:' + per); }
    }
    // hojas de detalle de cada movimiento (las que abre "Movimientos")
    const hojas = await p.evaluate(() => { let bad = [], n = 0; for (const m of S.mov) { try { const h = shMov(m.id); const t = typeof h === 'function' ? h() : h; n++; if (/undefined|NaN|Invalid Date/.test(String(t).replace(/<[^>]+>/g, ' '))) bad.push(m.t + ' ' + m.id + ' texto raro: ' + String(t).replace(/<[^>]+>/g, ' ').match(/.{0,50}(undefined|NaN|Invalid Date).{0,30}/)[0]) } catch (e) { bad.push(m.t + ' ' + m.id + ' ROMPE: ' + e.message) } } return { n, bad } });
    L.log('== ' + n + ' | pantallas:', vistas.length, '| hojas de movimiento abiertas:', hojas.n, '| errores de página:', errs.length);
    for (const r of [...new Set(res)]) L.log('   ', r); for (const e of [...new Set(errs)].slice(0, 8)) L.log('    ERROR', e); for (const h of hojas.bad.slice(0, 10)) L.log('    HOJA', h.slice(0, 220));
    await p.context().close();
  }
  await L.close();
})();
