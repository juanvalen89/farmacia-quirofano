// Lectura automática de la agenda de quirófanos de Treelan (pedido de Juan, 2026-12-11).
// Solo lee: entra con un usuario de Treelan (variables TREELAN_USER y TREELAN_PASS en Render), pide la agenda
// diaria de los quirófanos de la sede CG (Turnos, "Todos") y guarda por día: quirófano, hora, cirujano, cirugía,
// color del turno (verde = recepcionado, rojo = todavía no) y anestesia. No trae datos de pacientes.
"use strict";
const http = require("http");
const https = require("https");

const BASE = (process.env.TREELAN_URL || "http://cdelgolf.dyndns.org/treelan/").replace(/\/?$/, "/");
const USER = process.env.TREELAN_USER || process.env.TREELAN_USUARIO || "";
const PASS = process.env.TREELAN_PASS || process.env.TREELAN_PASSWORD || process.env.TREELAN_CLAVE || "";
const configurado = () => !!(USER && PASS);

/* ---------- pedidos HTTP con cookie de sesión (sin librerías) ---------- */
function pedir(jar, ruta, form) {
  return new Promise((resolve, reject) => {
    const u = new URL(ruta, BASE), mod = u.protocol === "https:" ? https : http;
    const body = form ? new URLSearchParams(form).toString() : null;
    const headers = { "User-Agent": "farmacia-quirofano (lectura de agenda)", Accept: "text/html" };
    if (jar.size) headers.Cookie = [...jar].map(([k, v]) => k + "=" + v).join("; ");
    if (body) { headers["Content-Type"] = "application/x-www-form-urlencoded"; headers["Content-Length"] = Buffer.byteLength(body); }
    const req = mod.request(u, { method: body ? "POST" : "GET", headers, timeout: 30000 }, res => {
      for (const c of res.headers["set-cookie"] || []) { const m = /^([^=;\s]+)=([^;]*)/.exec(c); if (m) jar.set(m[1], m[2]); }
      const parts = []; res.on("data", d => parts.push(d));
      res.on("end", () => resolve({ status: res.statusCode, location: res.headers.location, text: Buffer.concat(parts).toString("latin1") }));
    });
    req.on("timeout", () => req.destroy(new Error("Treelan no respondió a tiempo")));
    req.on("error", e => reject(new Error(e.code === "ENOTFOUND" || e.code === "ECONNREFUSED" || e.code === "EHOSTUNREACH" ? "No se pudo llegar a Treelan (¿está prendida la computadora de la clínica?)" : e.message)));
    if (body) req.write(body);
    req.end();
  });
}

async function entrar() {
  const jar = new Map();
  await pedir(jar, "index.php");
  const r = await pedir(jar, "logme.php", { TLuser: USER, TLpass: PASS, "Submit.x": "20", "Submit.y": "10" });
  if (r.status >= 300 && r.status < 400 && r.location) await pedir(jar, r.location);
  const t = await pedir(jar, "turnos.php");
  const v = n => { const m = new RegExp('name="' + n + '"[^>]*value="([^"]*)"', "i").exec(t.text) || new RegExp('value="([^"]*)"[^>]*name="' + n + '"', "i").exec(t.text); return m ? m[1] : null; };
  const allProf = v("all_prof");
  const sede = (/name="Sede_Select"[\s\S]*?<option value="([^"]+)"/i.exec(t.text) || [])[1];
  if (!allProf || !sede) throw new Error("Treelan no aceptó el usuario o la clave (o ese usuario no ve la agenda de turnos)");
  return { jar, form: { Sede_Select: sede, Profesional_Select: "all", all_prof: allProf, MySelect: "1", tipo_vista: "0" } };
}

/* ---------- lectura de la página del día ---------- */
function parsear(html) {
  const out = [];
  const dec = s => s.replace(/<[^>]*>/g, "").replace(/&nbsp;/g, " ").replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#0?39;/g, "'").replace(/\s+/g, " ").trim();
  for (const part of html.split(/<div class="content_list">/i).slice(1)) {
    const qm = /content_turnos_qday[^>]*>([\s\S]*?)<\/div>/i.exec(part);
    const q = qm ? (dec(qm[1]).match(/(\d+)\s*$/) || [, ""])[1] : "";
    for (const r of part.split(/<div id="\d+" class="content_turnos_datos"/i).slice(1)) {
      const col = (/background-color:\s*(#[0-9a-f]{6})/i.exec(r) || [, ""])[1].toUpperCase();
      const cell = c => { const m = new RegExp('class="' + c + ' [^"]*"[^>]*>([\\s\\S]*?)</div>', "i").exec(r); return m ? dec(m[1]) : ""; };
      const hm = /class="content_hor_d [^"]*"[^>]*>\s*(\d\d:\d\d)\s*<\/div>/i.exec(r);
      const cj = cell("content_cjn_d"), cx = cell("content_ncja_d");
      if (!cj && !cx) continue; // horario libre
      out.push({ q, h: hm ? hm[1] : "", cj, cx, c: col === "#A9DCA1" ? "v" : col === "#F58683" ? "r" : col, an: cell("content_inst_d") });
    }
  }
  return out;
}
const esPaginaDeAgenda = html => /content_lst_holder|content_list/i.test(html);

/* ---------- grupos: igual que el historial de Treelan del 09/12/2026 ---------- */
// Devoto = todo lo de Devoto. Oftalmología = cirujanos oftalmólogos o cirugía oftalmológica. Plástica = el resto.
// No se cuentan RESERVA, FERIADO ni CONSULTA. Probado contra el historial: octubre 2026 da igual (52 / 43 / 25).
const OFT_CJ = /\b(VALENZUELA|CAZON|DODDS|GUEMES|INCHAUSPE|PALACIO|IRARRAZAVAL|GRIPPO|NEGRI|ARRIETA|ZUNINO|RINAUDO|GOSSN|GAINZA|GRANDIN|ECHANDI|CURA|ROCCANOVA)\b/;
const OFT_CX = /FACO|VITREC|VTREC|\bVY\b|ESTRABISMO|INJERTO|TRABEC|PLACA|SILIC|\bLIO\b|INTRAVITREA|QUERATO|CORNEA|PTERIGION|\bIOL\b/;
const norm = s => String(s || "").normalize("NFD").replace(/[\u0300-\u036f]/g, "").toUpperCase();
const cuenta = t => { const cx = norm(t.cx).trim(); return !!(t.cj || cx) && !/^(RESERVA|FERIADO|CONSULTA)\b/.test(cx); };
const grupo = t => { const cj = norm(t.cj), cx = norm(t.cx); return /DEVOTO/.test(cj) ? "dev" : OFT_CJ.test(cj) || OFT_CX.test(cx) ? "of" : "pl"; };

/* ---------- fechas (hora de Argentina) ---------- */
const hoyAR = () => new Date(Date.now() - 3 * 3600e3).toISOString().slice(0, 10);
const horaAR = () => new Date(Date.now() - 3 * 3600e3).getUTCHours();
function rango() { // del 1 del mes anterior al último día de dentro de dos meses
  const [y, m] = hoyAR().split("-").map(Number);
  const d0 = new Date(Date.UTC(y, m - 2, 1)), d1 = new Date(Date.UTC(y, m + 2, 0));
  const out = []; for (let d = d0; d <= d1; d = new Date(d.getTime() + 864e5)) out.push(d.toISOString().slice(0, 10));
  return out;
}

module.exports = function treelan(pool) {
  let corriendo = null, ultimoIntento = 0;

  async function migrar() {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS treelan_dia (fecha date PRIMARY KEY, turnos jsonb NOT NULL, leido timestamptz NOT NULL DEFAULT now());
      CREATE TABLE IF NOT EXISTS treelan_lectura (id bigserial PRIMARY KEY, at timestamptz NOT NULL DEFAULT now(),
        ok boolean NOT NULL, dias int NOT NULL DEFAULT 0, msg text, origen text);`);
  }

  async function leer(origen) {
    if (!configurado()) throw Object.assign(new Error("Faltan TREELAN_USER y TREELAN_PASS en Render"), { code: 503 });
    if (corriendo) return corriendo;
    ultimoIntento = Date.now();
    corriendo = (async () => {
      let dias = 0;
      try {
        const s = await entrar();
        for (const f of rango()) {
          const [y, m, d] = f.split("-");
          const r = await pedir(s.jar, "turnos_home.php", { ...s.form, fecha_desde: `${d}/${m}/${y}` });
          if (!esPaginaDeAgenda(r.text)) throw new Error("Treelan cerró la sesión o cambió la página de la agenda (día " + `${d}/${m}/${y}` + ")");
          await pool.query("INSERT INTO treelan_dia (fecha, turnos, leido) VALUES ($1,$2,now()) ON CONFLICT (fecha) DO UPDATE SET turnos = EXCLUDED.turnos, leido = now()",
            [f, JSON.stringify(parsear(r.text))]);
          dias++;
        }
        await pool.query("INSERT INTO treelan_lectura (ok, dias, origen) VALUES (true,$1,$2)", [dias, origen]);
        return { ok: true, dias };
      } catch (e) {
        await pool.query("INSERT INTO treelan_lectura (ok, dias, msg, origen) VALUES (false,$1,$2,$3)", [dias, String(e.message).slice(0, 300), origen]).catch(() => {});
        return { ok: false, dias, error: e.message };
      } finally { corriendo = null; }
    })();
    return corriendo;
  }

  // Resumen por mes para el tablero: hechas = verdes de días ya pasados; agenda = hechas + todo lo que está cargado de hoy en adelante.
  async function resumen() {
    const hoy = hoyAR(), meses = {};
    const r = await pool.query("SELECT to_char(fecha,'YYYY-MM-DD') f, turnos FROM treelan_dia ORDER BY fecha");
    for (const { f, turnos } of r.rows) {
      const mes = f.slice(0, 7), M = meses[mes] || (meses[mes] = { dias: 0, hasta: f, g: { of: { hechas: 0, agen: 0, rojos: 0 }, dev: { hechas: 0, agen: 0, rojos: 0 }, pl: { hechas: 0, agen: 0, rojos: 0 } }, cj: {} });
      M.dias++; M.hasta = f;
      for (const t of turnos) {
        if (!cuenta(t)) continue;
        const g = M.g[grupo(t)], C = M.cj[t.cj || "(sin cirujano)"] || (M.cj[t.cj || "(sin cirujano)"] = { hechas: 0, agen: 0 });
        const hecha = f < hoy && t.c === "v", agenda = hecha || f >= hoy;
        if (hecha) { g.hechas++; C.hechas++; }
        if (agenda) { g.agen++; C.agen++; }
        if (f < hoy && t.c !== "v") g.rojos++;
      }
    }
    const ult = (await pool.query("SELECT at, ok, dias, msg FROM treelan_lectura ORDER BY id DESC LIMIT 1")).rows[0] || null;
    const okr = (await pool.query("SELECT at FROM treelan_lectura WHERE ok ORDER BY id DESC LIMIT 1")).rows[0] || null;
    return { on: configurado(), hoy, leyendo: !!corriendo, ultima: ult, ultimaOk: okr && okr.at, meses };
  }

  // Lectura sola: una vez por día desde las 6 de la mañana; si falla, reintenta cada hora.
  async function revisar() {
    if (!configurado() || corriendo || horaAR() < 6 || Date.now() - ultimoIntento < 3600e3) return;
    const r = await pool.query("SELECT 1 FROM treelan_lectura WHERE ok AND (at AT TIME ZONE 'America/Argentina/Buenos_Aires')::date = $1::date LIMIT 1", [hoyAR()]);
    if (!r.rows.length) { const x = await leer("automática"); console.log("Treelan:", x.ok ? x.dias + " días leídos" : x.error); }
  }

  return {
    migrar, leer, resumen, configurado,
    iniciar() { setTimeout(() => revisar().catch(e => console.error("Treelan:", e.message)), 60e3); setInterval(() => revisar().catch(e => console.error("Treelan:", e.message)), 15 * 60e3); },
  };
};
module.exports.parsear = parsear;
module.exports.cuenta = cuenta;
module.exports.grupo = grupo;
