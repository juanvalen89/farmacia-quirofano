// Utilidades comunes de la auditoría de integridad de datos (segunda auditoría, 2026-12-14).
// Solo 127.0.0.1. Variables: PORT (4109), DB (a2_dat).
"use strict";
const PORT = process.env.PORT || "4109", DB = process.env.DB || "a2_dat";
process.env.BASE_URL = "http://127.0.0.1:" + PORT;
process.env.DATABASE_URL = "postgres://postgres@127.0.0.1:5433/" + DB;
const h = require("/home/user/farmacia-quirofano/pruebas/lib/h.js");
const { execSync } = require("child_process");
const sql = (q, db = DB) => execSync(`psql postgres://postgres@127.0.0.1:5433/${db} -AtF'|' -c "${q.replace(/"/g, '\\"')}"`).toString().trim();
// Escritura cruda: ops tal cual (sin completar op/col).
const raw = (cookie, ops, path = "/api/write") => h.req(path, { method: "POST", cookie, body: { ops } });
const op = (id, data, o = "set", extra = {}) => ({ k: "k" + Math.random().toString(36).slice(2), op: o, col: "mov", id, data, ...extra });
const sleep = ms => new Promise(r => setTimeout(r, ms));
const corto = (v, n = 110) => { const s = typeof v === "string" ? v : JSON.stringify(v); return s.length > n ? s.slice(0, n) + "…" : s; };
module.exports = { ...h, PORT, DB, sql, raw, op, sleep, corto };
