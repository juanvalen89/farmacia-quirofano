// Padrón de proveedores (Más › Proveedores), CUIT, efecto en facturas/órdenes, y botón "Enviar a Xubio" sin claves (no sale de 127.0.0.1).
const Q = require('./lib2'); const { L, T, flat } = Q;
const dv = d => { const w = [5, 4, 3, 2, 7, 6, 5, 4, 3, 2]; let t = 0; for (let i = 0; i < 10; i++)t += w[i] * +d[i]; return 11 - t % 11; };   // 11 -> 0 ; 10 -> CUIT inválido según ARCA
const cuitValido = base => { let d = base; for (; ;) { const r = dv(d); if (r < 10) return d + r; if (r === 11) return d + '0'; d = String(+d + 1); } };
const cuitResto10 = () => { let d = 3071000000; for (; ;) { if (dv(String(d)) === 10) return String(d); d++; } };
(async () => {
  const ag = await Q.per('Agustina Piccoli'); const ext = []; ag.on('request', r => { if (!/127\.0\.0\.1|localhost|^data:|^blob:/.test(r.url())) ext.push(r.url()) });
  const C1 = cuitValido('3071234567'), C2 = cuitValido('3070000001'), R10 = cuitResto10();
  await L.go(ag, 'mas', 'prov'); L.log('PROVEEDORES:', flat(await L.mainText(ag), 0, 700));
  const sv = async (o, n = 1, dbl) => { if (o.edit) { await L.a(ag, 'provedit', `[data-n="${o.edit}"]`); } else { if (await ag.locator('[data-a=provnuevo]').count()) await L.a(ag, 'provnuevo'); await L.fill(ag, '#pv-n', o.n ?? ''); } await L.fill(ag, '#pv-c', o.c ?? ''); await L.fill(ag, '#pv-a', o.a ?? ''); const n0 = L.count('prov'); let t = '';
    if (dbl) { await ag.locator('[data-a=provsave]').dblclick(); await ag.waitForTimeout(600); t = await T(ag); } else for (let i = 0; i < n; i++) { await L.a(ag, 'provsave'); t += (i ? ' || ' : '') + await T(ag); } await L.settle(ag);
    L.log('PROV', JSON.stringify(o), dbl ? '(doble toque)' : '', '->', t, '| nuevos', L.count('prov') - n0, L.count('prov') ? '| último: ' + L.sql("select data->>'nombre', data->>'cuit', (data->'alias')::text from docs where data->>'t'='prov' order by seq desc limit 1") : ''); };
  if (!process.env.SKIP) {
  await sv({ n: '' }); await sv({ n: 'Otro' }); await sv({ n: 'atramat' }); await sv({ n: 'Proveedor Prueba SA', c: '30-12345678-0' }); await sv({ n: 'Proveedor Prueba SA', c: '123' });
  await sv({ n: 'Proveedor Prueba SA', c: R10 + '9' }); L.log('   (CUIT con resto 10 — ARCA no lo emite — probado:', R10 + '9', ')');
  await sv({ n: 'Proveedor Prueba SA', c: C1, a: 'Prueba Sociedad Anónima, PRUEBA SA, Prueba Sociedad Anónima' }, 1, true);
  await sv({ n: 'Proveedor  Prueba  SA', c: '' }); await sv({ n: 'Proveedor Prueba S.A.', c: '' }); await sv({ n: 'Otro Proveedor Prueba', c: C1 }); await sv({ n: 'Otro Proveedor Prueba', c: '', a: 'Atramat' });
  await sv({ edit: 'Atramat', c: C2, a: 'Atramat SRL' }); await sv({ edit: 'Atramat', c: '', a: '' });
  await L.go(ag, 'mas', 'prov'); L.log('LISTA:', flat(await L.mainText(ag), 0, 900));
  }
  // efecto: ¿aparece para elegir en factura, ingreso y lista de compras?
  await L.go(ag, 'pedidos'); await ag.evaluate(() => { S.pedTab = 'fac'; render() }); L.log('en el selector de proveedor de la factura:', (await ag.locator('[data-fac=prov] option').allTextContents()).join(' | '));
  // factura completa para Xubio con el proveedor nuevo
  const set = async (k, v) => { const sel = `[data-fac="${k}"]`; await ag.evaluate(() => document.querySelectorAll('#main details').forEach(d => d.open = true)); const tag = await ag.locator(sel).first().evaluate(e => e.tagName); if (tag === 'SELECT') await ag.selectOption(sel, v); else await L.fill(ag, sel, v); await ag.waitForTimeout(80); };
  const det = { count: async () => 0 };
  await set('prov', 'Proveedor Prueba SA'); await ag.waitForTimeout(200); L.log('CUIT que propone la factura al elegir el proveedor:', await ag.inputValue('[data-fac=i_cuit]').catch(() => '(campo oculto)'));
  await set('nro', '3-77'); await set('total', '121.000'); await set('i_letra', 'A').catch(e => L.log('sin letra', e.message.slice(0, 60))); await set('i_n21', '100.000'); await set('i_iva21', '21.000');
  const n0 = L.count('fac'); await L.a(ag, 'facsave'); let t = await T(ag); if (/de nuevo/.test(t)) { await L.a(ag, 'facsave'); t += ' || ' + await T(ag); } await L.settle(ag); L.log('FACTURA ->', t, '| nuevas', L.count('fac') - n0, L.sql("select data->>'prov', data->>'nro', data->>'total', (data->'imp')::text from docs where data->>'t'='fac' order by seq desc limit 1"));
  const fid = L.sql("select id from docs where data->>'t'='fac' order by seq desc limit 1"); await ag.evaluate(id => openSheet(shFac(id)), fid); await ag.waitForTimeout(1200);
  L.log('HOJA factura, sección Xubio:', ((await L.sheetText(ag)).match(/XUBIO[\s\S]{0,260}/) || [''])[0].replace(/\n+/g, ' | '), '| botón Enviar:', await ag.locator('#sheet [data-a=xubioenv]').count(), '| estado:', JSON.stringify(await ag.evaluate(() => fetch('/api/xubio/estado').then(r => r.json()))));
  if (await ag.locator('#sheet [data-a=xubioenv]').count()) { await ag.locator('#sheet [data-a=xubioenv]').dblclick(); await ag.waitForTimeout(1500); L.log('  Enviar a Xubio (doble toque) ->', await T(ag), '| registros xubio en base:', L.count('xubio')); }
  // factura con CUIT inválido escrito a mano
  await ag.evaluate(() => closeSheet()); await L.go(ag, 'pedidos'); await ag.evaluate(() => { S.pedTab = 'fac'; render() }); if (await det.count()) await det.first().click().catch(() => { });
  await set('prov', 'GF Sur'); await set('nro', '3-78'); await set('total', '121.000'); await set('i_letra', 'A').catch(() => { }); await set('i_cuit', '30-11111111-1'); await set('i_n21', '100.000'); await set('i_iva21', '21.000'); const n1 = L.count('fac'); await L.a(ag, 'facsave'); L.log('FACTURA con CUIT inválido 30-11111111-1 ->', await T(ag), '| nuevas', L.count('fac') - n1);
  // otros perfiles
  const pa = await Q.per('Paula'), jo = await Q.per('Johana'); await L.go(pa, 'mas', 'prov'); await L.go(jo, 'mas', 'prov');
  L.log('Paula (jefa): botón guardar', await pa.locator('[data-a=provsave]').count(), '| Johana (circ): pantalla', flat(await L.mainText(jo), 0, 120), '| guardar', await jo.locator('[data-a=provsave]').count());
  await L.go(jo, 'mas', 'ing'); L.log('proveedor nuevo en Ingreso de mercadería (Johana):', (await jo.locator('#ing-prov option').allTextContents()).includes('Proveedor Prueba SA'));
  L.log('pedidos a direcciones externas durante la prueba:', ext.length ? ext.join(' ') : 'ninguno'); L.log('log del servidor (xubio):', require('child_process').execSync("grep -ci xubio /tmp/audit2/srv-4101.log || true").toString().trim());
  await L.close();
})();
