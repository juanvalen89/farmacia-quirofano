// Treelan: el lector de la página (función parsear de treelan.js, sin tocarla) frente a cambios de formato.
const T = require("../../../treelan.js");
const ok = `<div class="content_list"><div class="content_turnos_qday x">Quirofano 2</div><div id="1" class="content_turnos_datos" style="background-color:#A9DCA1"><div class="content_hor_d a">08:00</div><div class="content_cjn_d a">DR PRUEBA A</div><div class="content_ncja_d a">FACO OD</div><div class="content_inst_d a">LOCAL</div></div></div>`;
console.log("página normal:", JSON.stringify(T.parsear(ok)));
console.log("Treelan cambia el nombre de una clase (content_turnos_datos → content_turno_datos):", JSON.stringify(T.parsear(ok.replace("content_turnos_datos", "content_turno_datos"))), "→ el día se guardaría VACÍO y la lectura figura como correcta (la página sigue teniendo content_list)");
console.log("color nuevo (#A9DCA2):", JSON.stringify(T.parsear(ok.replace("#A9DCA1", "#A9DCA2"))[0].c), "→ no cuenta como hecha");
console.log("grupo de un cirujano nuevo de oftalmología que no está en la lista fija:", T.grupo({ cj: "DR PRUEBA NUEVO", cx: "CHALAZION" }), "(pl = plástica)");
console.log("URL por defecto:", /TREELAN_URL \|\| "([^"]+)"/.exec(require("fs").readFileSync(__dirname + "/../../../treelan.js", "utf8"))[1].replace(/\/\/[^/]+/, "//<servidor de la clínica>"));
