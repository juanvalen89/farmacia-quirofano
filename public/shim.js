// Conecta la aplicación con el servidor propio (reemplaza la base de datos de Claude).
// - Lee los datos del servidor cada pocos segundos.
// - Lo que se guarda sin conexión queda en el celular y se envía solo cuando vuelve el wifi.
(function () {
  "use strict";
  // En el portal del médico (window.FQ_MED) se usa /m/... y una copia local aparte, para no mezclar datos en un mismo navegador.
  const MED = window.FQ_MED || null, BASE = MED ? "/m" : "", LSP = MED ? "fqm_" + MED.nombre + "_" : "fqs_";
  const LS_CACHE = LSP + "cache", LS_SEQ = LSP + "seq", LS_PEND = LSP + "pend";
  const POLL_MS = 5000;
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} };

  let cache = get(LS_CACHE, {});      // { "col/id": data } tal como lo tiene el servidor
  let seq = get(LS_SEQ, "0");
  let pend = get(LS_PEND, []);        // [{k, op, col, id, data}] en orden
  let online = false, synced = false, flushing = false;
  const subs = [];                    // [{col, cb}]

  function view(col) {
    const m = {};
    for (const key in cache) { const i = key.indexOf("/"); if (key.slice(0, i) === col) m[key.slice(i + 1)] = cache[key]; }
    for (const o of pend) if (o.col === col) m[o.id] = o.op === "set" ? o.data : { ...(m[o.id] || {}), ...o.data };
    return Object.keys(m).map(id => ({ id, data: () => m[id] }));
  }
  function notify() {
    for (const s of subs) { try { s.cb({ docs: view(s.col), metadata: { fromCache: !synced } }); } catch (e) { console.error(e); } }
    badge();
  }

  async function api(path, opts) {
    const r = await fetch(path, Object.assign({ credentials: "same-origin" }, opts));
    if (r.status === 401) { location.href = MED ? "/medico" : "/login"; throw new Error("login"); }
    if (!r.ok) { const e = new Error("http " + r.status); e.status = r.status; throw e; }
    return r.json();
  }

  async function pull() {
    try {
      let more = true, changed = false;
      while (more) {
        const r = await api(BASE + "/api/docs?since=" + encodeURIComponent(seq));
        for (const d of r.docs) { cache[d.col + "/" + d.id] = d.data; changed = true; }
        more = r.docs.length >= 5000; seq = r.seq;
      }
      if (changed) { put(LS_CACHE, cache); put(LS_SEQ, seq); }
      const first = !synced; online = true; synced = true;
      if (changed || first) notify(); else badge();
    } catch (e) { online = false; badge(); }
  }

  async function flush() {
    if (flushing || !pend.length) return;
    flushing = true;
    try {
      const batch = pend.slice(0, 50);
      const r = await api(BASE + "/api/write", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: batch }) });
      const done = new Set(r.done);
      pend = pend.filter(o => !done.has(o.k)); put(LS_PEND, pend);
      online = true;
      await pull();
      if (pend.length) { flushing = false; return flush(); }
    } catch (e) {
      online = false;
      if (e.status === 400) { console.error("Registro rechazado por el servidor", pend[0]); pend.shift(); put(LS_PEND, pend); }
    } finally { flushing = false; badge(); }
  }

  function queue(op, col, id, data) {
    data = JSON.parse(JSON.stringify(data)); // fechas a texto, igual que el servidor
    pend.push({ k: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), op, col, id, data });
    put(LS_PEND, pend);
    notify();
    flush();
    return Promise.resolve();
  }

  const db = {
    collection(col) {
      return {
        onSnapshot(cb) {
          const s = { col, cb }; subs.push(s);
          setTimeout(() => cb({ docs: view(col), metadata: { fromCache: !synced } }), 0);
          return () => { const i = subs.indexOf(s); if (i >= 0) subs.splice(i, 1); };
        },
        doc(id) {
          return { set: data => queue("set", col, id, data), update: data => queue("update", col, id, data) };
        },
      };
    },
  };
  const assets = {
    async upload(file) {
      const r = await fetch(BASE + "/api/blob", { method: "POST", credentials: "same-origin", headers: { "Content-Type": file.type || "application/octet-stream" }, body: file });
      if (!r.ok) throw new Error("upload " + r.status);
      return r.json();
    },
  };
  window.claude = { use: async name => name === "db" ? db : name === "assets" ? assets : null };

  /* aviso chico abajo a la derecha: sin conexión o registros pendientes de enviar */
  let el = null;
  function badge() {
    if (!el) {
      if (!document.body) return;
      el = document.createElement("div");
      el.style.cssText = "position:fixed;top:calc(env(safe-area-inset-top,0px) + 56px);right:8px;z-index:40;padding:6px 10px;border-radius:999px;font:600 12.5px system-ui,sans-serif;box-shadow:0 1px 4px rgba(0,0,0,.2)";
      el.addEventListener("click", () => { pull(); flush(); });
      document.body.appendChild(el);
    }
    if (pend.length) {
      el.textContent = (online ? "Enviando " : "Sin conexión · ") + pend.length + " registro(s) guardados en este celular";
      el.style.background = "#fbeccb"; el.style.color = "#8a5a00"; el.hidden = false;
    } else if (!online && synced) {
      el.textContent = "Sin conexión · mostrando lo último que se vio";
      el.style.background = "#fbdedb"; el.style.color = "#b3261e"; el.hidden = false;
    } else el.hidden = true;
  }
  window.addEventListener("beforeunload", e => { if (pend.length) { e.preventDefault(); e.returnValue = ""; } });
  window.addEventListener("online", () => { pull(); flush(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { pull(); flush(); } });
  document.addEventListener("DOMContentLoaded", badge);

  pull().then(flush);
  setInterval(() => { if (!document.hidden) { pull(); flush(); } }, POLL_MS);
})();
