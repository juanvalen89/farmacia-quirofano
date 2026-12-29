// Conecta la aplicación con el servidor propio (reemplaza la base de datos de Claude).
// - Lee los datos del servidor cada pocos segundos.
// - Lo que se guarda sin conexión queda en el celular y se envía solo cuando vuelve el wifi.
(function () {
  "use strict";
  // En el portal del médico (window.FQ_MED) se usa /m/... y una copia local aparte, para no mezclar datos en un mismo navegador.
  const MED = window.FQ_MED || null, BASE = MED ? "/m" : "", LSP = MED ? "fqm_" + MED.nombre + "_" : "fqs_";
  const LS_CACHE = LSP + "cache", LS_SEQ = LSP + "seq", LS_PEND = LSP + "pend", LS_RECH = LSP + "rech";
  const POLL_MS = 5000;
  const get = (k, d) => { try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : d; } catch (e) { return d; } };
  const put = (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); return true; } catch (e) { return false; } };

  /* Copia local en IndexedDB (auditoría DAT-01 / ARQ-01 / RND-01): localStorage tiene unos 5 MB y, al llenarse, la app abría
     casi vacía. IndexedDB tiene cientos de MB. La copia y el número de secuencia se guardan juntos, en una sola operación:
     nunca queda un número "adelantado" sin sus datos. */
  const IDB = (() => {
    let dbp = null;
    const open = () => dbp || (dbp = new Promise((ok, ko) => {
      try { const r = indexedDB.open("fq_datos", 1); r.onupgradeneeded = () => r.result.createObjectStore("kv"); r.onsuccess = () => ok(r.result); r.onerror = () => ko(r.error); } catch (e) { ko(e); }
    }));
    const get = async k => { const d = await open(); return new Promise((ok, ko) => { const q = d.transaction("kv").objectStore("kv").get(k); q.onsuccess = () => ok(q.result); q.onerror = () => ko(q.error); }); };
    const putMany = async obj => { const d = await open(); return new Promise((ok, ko) => { const tx = d.transaction("kv", "readwrite"), st = tx.objectStore("kv"); for (const k in obj) st.put(obj[k], k); tx.oncomplete = () => ok(); tx.onerror = tx.onabort = () => ko(tx.error); }); };
    return { get, putMany };
  })();
  let idbOk = false, sinLugar = false;
  let cache = {};                     // { "col/id": data } tal como lo tiene el servidor
  let seq = "0";
  let pv = "";                        // qué perfil leyó esta copia (el servidor manda a cada perfil solo lo que puede ver)
  const ready = (async () => {
    try {
      const c = await IDB.get(LSP + "cache"), sq = await IDB.get(LSP + "seq");
      if (c && sq) { cache = c; seq = sq; pv = (await IDB.get(LSP + "pv")) || ""; }
      else {
        // Primera vez con IndexedDB: se muestra lo que había en el celular, pero se vuelve a leer todo desde el servidor,
        // porque la copia vieja pudo haber quedado incompleta.
        cache = get(LS_CACHE, {}) || {}; seq = "0";
        await IDB.putMany({ [LSP + "cache"]: cache, [LSP + "seq"]: seq });
      }
      idbOk = true;
      try { localStorage.removeItem(LS_CACHE); localStorage.removeItem(LS_SEQ); } catch (e) {}
    } catch (e) {
      // Sin IndexedDB (modo privado viejo): localStorage, y el número solo se guarda si la copia entró.
      cache = get(LS_CACHE, {}) || {}; seq = Object.keys(cache).length ? get(LS_SEQ, "0") : "0"; pv = get(LSP + "pv", "");
    }
  })();
  let guardando = Promise.resolve();
  function guardarCopia() {
    guardando = guardando.then(async () => {
      if (idbOk) {
        try { await IDB.putMany({ [LSP + "cache"]: cache, [LSP + "seq"]: seq, [LSP + "pv"]: pv }); sinLugar = false; return; }
        catch (e) { console.error("No se pudo guardar la copia local", e); }
      } else if (put(LS_CACHE, cache)) { put(LS_SEQ, seq); put(LSP + "pv", pv); sinLugar = false; return; }
      try { localStorage.removeItem(LS_SEQ); } catch (e) {}
      sinLugar = true; // funciona mientras la app siga abierta; al reabrir vuelve a leer todo
    });
    return guardando;
  }
  let nk = get(LSP + "nk", null);     // portal: nombres unidos a la cuenta; si cambian, se vuelve a leer todo
  let pend = get(LS_PEND, []);        // [{k, op, col, id, data}] en orden
  let rech = get(LS_RECH, []);        // registros que el servidor rechazó: se guardan y se avisa, no se pierden en silencio
  let online = false, synced = false, flushing = false;
  const subs = [];                    // [{col, cb}]

  function view(col) {
    const m = {};
    for (const key in cache) { const i = key.indexOf("/"); if (key.slice(0, i) === col) m[key.slice(i + 1)] = cache[key]; }
    for (const o of pend) if (o.col === col) m[o.id] = o.op === "set" ? o.data : o.op === "create" ? (m[o.id] || o.data) : { ...(m[o.id] || {}), ...o.data };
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

  // Auditoría de uso: marca el minuto como "en uso" solo si la app está en pantalla, con el usuario elegido (clave común).
  let usoPrimera = true;
  function usoQ() {
    if (!usoPrimera || document.hidden) return "";
    usoPrimera = false;
    let u = ""; try { u = JSON.parse(localStorage.getItem("fq_user") || "null") || ""; } catch (e) {}
    return "&vis=1" + (u ? "&u=" + encodeURIComponent(u) : "");
  }
  async function pull() {
    usoPrimera = true;
    try {
      let more = true, changed = false;
      while (more) {
        const r = await api(BASE + "/api/docs?since=" + encodeURIComponent(seq) + (MED ? "&nk=" + encodeURIComponent(nk || "") : "&pv=" + encodeURIComponent(pv) + usoQ()));
        // La base se restauró desde una copia: se descarta lo leído y se vuelve a leer todo (lo pendiente de enviar se conserva).
        // También si cambió el perfil que lee (otro usuario en este celular o permisos nuevos): se vuelve a leer lo que le corresponde.
        if (r.reset) { cache = {}; seq = "0"; if (r.pv != null) pv = r.pv; changed = true; more = true; continue; }
        if (r.pv != null) pv = r.pv;
        if (MED && r.nk != null && r.nk !== nk) { nk = r.nk; put(LSP + "nk", nk); changed = true; }
        for (const d of r.docs) { cache[d.col + "/" + d.id] = d.data; changed = true; }
        more = r.more != null ? !!r.more : r.docs.length >= 5000; seq = r.seq;
      }
      if (changed) await guardarCopia();
      const first = !synced; online = true; synced = true;
      if (changed || first) notify(); else badge();
    } catch (e) { online = false; badge(); }
  }

  /* Cola de envío (auditoría DAT-04, TST-05/06, FIN-02, INT-04): si el servidor rechaza un lote, se reenvía de a uno para
     encontrar el registro malo; solo ese queda como "no se guardó" (y se le informa al servidor), los demás se guardan.
     Un registro que da error 500 varias veces mientras el servidor está sano también se aparta, para no trabar la cola. */
  const fallos = {};
  function apartar(o, status) {
    rech.push(Object.assign({ at: new Date().toISOString(), status }, o)); put(LS_RECH, rech);
    pend = pend.filter(x => x.k !== o.k); put(LS_PEND, pend);
    fetch(BASE + "/api/rechazo", { method: "POST", credentials: "same-origin", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ status, op: o }).slice(0, 90000) }).catch(() => {});
    console.error("Registro rechazado por el servidor", status, o);
  }
  async function sano() { try { return (await fetch("/healthz", { cache: "no-store" })).ok; } catch (e) { return false; } }
  async function flush() {
    if (flushing || !pend.length) return;
    flushing = true;
    let solo = false;
    try {
      while (pend.length) {
        const batch = pend.slice(0, solo ? 1 : 50);
        let r;
        try {
          r = await api(BASE + "/api/write", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ops: batch }) });
        } catch (e) {
          const st = e.status || 0;
          if (st === 400 || st === 403 || st === 409 || st === 413) { if (batch.length > 1) { solo = true; continue; } apartar(batch[0], st); continue; }
          if (st >= 500) {
            if (batch.length > 1) { solo = true; continue; }
            fallos[batch[0].k] = (fallos[batch[0].k] || 0) + 1;
            if (fallos[batch[0].k] >= 3 && await sano()) { apartar(batch[0], st); continue; }
          }
          online = false; break;
        }
        const done = new Set(r.done);
        // Lo enviado pasa a la copia local en el momento: si no, hasta la próxima lectura se vería (y se compararía) lo viejo.
        for (const o of batch) if (done.has(o.k)) { const key = o.col + "/" + o.id; cache[key] = o.op === "set" ? o.data : o.op === "create" ? (cache[key] || o.data) : { ...(cache[key] || {}), ...o.data }; }
        pend = pend.filter(o => !done.has(o.k)); put(LS_PEND, pend);
        online = true;
      }
      if (!pend.length) await pull();
    } finally { flushing = false; badge(); }
  }

  function queue(op, col, id, data) {
    data = JSON.parse(JSON.stringify(data).replace(/\\u0000/g, "")); // fechas a texto, igual que el servidor; sin caracteres nulos (FIN-02)
    const o = { k: Date.now().toString(36) + Math.random().toString(36).slice(2, 8), op, col, id, data };
    if (op === "update" && data.t !== "cxb") { // el borrador de lo usado (cxb) se junta campo por campo: no hay conflicto que avisar
      // Cómo se veía cada campo antes del cambio (lo guardado más lo pendiente): si otra persona lo cambió mientras tanto,
      // el servidor avisa en vez de pisar; si los dos agregaron a una lista, suma los dos (E1-5).
      let base = cache[col + "/" + id];
      for (const x of pend) if (x.col === col && x.id === id) base = x.op === "set" ? x.data : x.op === "create" ? (base || x.data) : { ...(base || {}), ...x.data };
      if (base) { o.prev = {}; for (const k in data) o.prev[k] = base[k] === undefined ? null : JSON.parse(JSON.stringify(base[k])); }
    }
    pend.push(o);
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
          // create: solo si el registro no existe (no pisa lo que otro celular ya guardó con ese id).
          return { set: data => queue("set", col, id, data), update: data => queue("update", col, id, data), create: data => queue("create", col, id, data) };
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

  /* Estado de conexión (auditoría 2026-12-11): una línea en el encabezado ("En línea · todo guardado") y, solo si hace falta,
     una franja debajo del encabezado que no tapa nada. Los registros rechazados quedan avisados hasta que alguien los ve. */
  let el = null, open = false;
  const TXT = { cx: "una cirugía", ing: "un ingreso", ped: "un faltante", oc: "una orden", fac: "una factura", pago: "un pago", egr: "una salida de caja", ingr: "una entrada de caja", mcargo: "un cargo a un médico", mcobro: "un pago de un médico", aj: "un ajuste de stock" };
  function badge() {
    const modo = document.getElementById("modo");
    if (modo) modo.textContent = !synced && !pend.length ? "Conectando…" : pend.length ? (online ? "Enviando " + pend.length + "…" : "Sin conexión · " + pend.length + " sin enviar") : online ? "● En línea · todo guardado" : "Sin conexión · mostrando lo último";
    if (!el) {
      if (!document.body) return;
      el = document.createElement("div"); el.id = "syncbar"; el.setAttribute("role", "status");
      el.addEventListener("click", () => { if (rech.length) { if (open) { rech = []; put(LS_RECH, rech); open = false; } else open = true; } pull(); flush(); badge(); });
      document.body.appendChild(el);
    }
    let t = "", cls = "";
    if (rech.length) { cls = "crit"; t = open ? "No se guardó: " + rech.map(r => (TXT[r.data && r.data.t] || "un registro") + (r.data && r.data.fecha ? " del " + r.data.fecha.split("-").reverse().join("/") : "") + (r.status === 409 ? " (otra persona lo cambió antes: revisalo)" : r.status === 403 ? " (tu usuario no tiene permiso)" : "")).join(", ") + ". Cargalo de nuevo si hace falta y avisale a Juan. Tocá para cerrar este aviso." : rech.length + " registro(s) no se pudieron guardar · tocá para ver"; }
    else if (pend.length && !online) { cls = "warn"; t = "Sin conexión · " + pend.length + " registro(s) guardados en este celular. Se envían solos al volver el wifi."; }
    else if (!online && synced) { cls = "warn"; t = "Sin conexión · mostrando lo último que se vio"; }
    else if (sinLugar) { cls = "warn"; t = "El celular no tiene lugar para guardar la copia: si cerrás la app, al abrirla necesita wifi para cargar todo."; }
    el.className = cls; el.textContent = t; el.hidden = !t;
  }
  window.FQ_BADGE = badge;
  window.FQ_PULL = pull; // al abrir una cirugía se lee en el momento lo que cargó otro celular
  window.addEventListener("beforeunload", e => { if (pend.length) { e.preventDefault(); e.returnValue = ""; } });
  window.addEventListener("online", () => { pull(); flush(); });
  document.addEventListener("visibilitychange", () => { if (!document.hidden) { pull(); flush(); } });
  document.addEventListener("DOMContentLoaded", badge);

  ready.then(() => { notify(); return pull(); }).then(flush);
  setInterval(() => { if (!document.hidden) { pull(); flush(); } }, POLL_MS);
})();
