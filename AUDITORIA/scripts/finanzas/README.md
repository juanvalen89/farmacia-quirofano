# Scripts de la auditoría financiera (segunda auditoría)

Todos usan datos sintéticos y solo el server local de pruebas (`/tmp/audit2/srv.sh 4104 <base>`). No modifican la app.

| Script | Qué prueba | Modo | Evidencia |
|---|---|---|---|
| `h.js` | Ayuda: abre la app real con Chromium (con server) o sola (`local()`, sin server) | — | — |
| `lib.js` | Arma cirugías igual que `A.cxsave` (copiado de la auditoría anterior) | — | — |
| `t01_pm.js` | Lectura de montos `pm` y cantidades `pq` | app sola | `t01_pm.txt` |
| `t02_costos.js` | Historia de costo `costoAl`, ingresos estimados, IVA guardado, orden con/sin IVA | app sola | `t02_costos.txt` |
| `t03_nc.js` | Notas de crédito y saldo por proveedor (12 casos) | app sola | `t03_nc.txt` |
| `t04_cheques.js` | Cheques y e-cheq por fecha de cobro, arqueos, mes contra saldo | app sola | `t04_cheques.txt` |
| `t05_cierres.js` | Cierre de semanas y meses, ajustes, reabrir, desorden, duplicado | app sola, botón real `A.liqcerrar` | `t05_cierres.txt` |
| `t06_caja.js` | Caja, cuentas, arqueo con diferencia, facturas con impuestos, factura en dólares, pagos | server (base `a2_fin`) | `t06_caja.txt` |
| `t07_medicos.js`, `t07b_portal.js` | Liquidación de plástica y oftalmología, cuenta corriente, cierre, Fusavi, portal | server (base `a2_fin_med`) | `t07_medicos.txt`, `t07b_portal.txt` |
| `t08_anteriores.js` | Reprueba de FIN-01, 02, 07, 09, 10, 13, 17, 18, 20, 21 y Excel de ida y vuelta | server (base `a2_fin_v`) | `t08_anteriores.txt` |
| `t09_permisos_plata.js` | Con usuarios personales: quién puede cambiar datos de plata por la API | server (base `a2_fin_v`, después de t08) | `t09_permisos_plata.txt` |
| `t10_varios.js` | IVA incoherente, CUIT, centavos, fecha futura, gasto fijo | app sola | `t10_varios.txt` |
| `t11_conciliacion.js` | Conciliación de fin de mes, Excel de facturas (Libro IVA Compras), cierre mensual contra cuenta corriente | app sola | `t11_conciliacion.txt` |

Cómo correr: `/tmp/audit2/srv.sh 4104 a2_fin && node t06_caja.js` (cada script con server necesita su base nueva y vacía).
