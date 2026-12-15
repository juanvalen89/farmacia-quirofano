const L = require('./lib');
(async () => {
  const p = await L.open(process.argv[2] || 'Agustina Piccoli', { vp: { width: 1280, height: 900 } });
  const pre = process.argv[5]; if (pre) await p.evaluate(pre);
  await L.go(p, process.argv[3], process.argv[4] === '-' ? null : process.argv[4]); if (pre) { await p.evaluate(pre + ';render()'); await p.waitForTimeout(200); }
  L.log((await L.mainText(p)).replace(/\n+/g, ' | ').slice(0, +(process.argv[6] || 1500))); L.log(await L.inspect(p));
  await L.close();
})();
