// Ayudas comunes de los scripts ARQ2 (solo contra 127.0.0.1:4103, base a2_arq). Reutiliza pruebas/lib/h.js sin modificarlo.
process.env.BASE_URL = process.env.BASE_URL || "http://127.0.0.1:4103";
process.env.DATABASE_URL = process.env.DATABASE_URL || "postgres://postgres@127.0.0.1:5433/a2_arq";
if (!/^http:\/\/127\.0\.0\.1:41\d\d$/.test(process.env.BASE_URL)) { console.error("solo local"); process.exit(2); }
const path = require("path");
module.exports = require(path.join(__dirname, "../../../pruebas/lib/h.js"));
