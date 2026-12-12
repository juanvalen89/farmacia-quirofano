# Batería inicial de pruebas automatizadas · Farmacia de Quirófano

Hecha por el agente 8 (testing) de la auditoría del 2026-12-12. **Vive fuera del repo y no modifica la app.**
Corre contra un servidor **local** con una base Postgres **descartable** y datos **sintéticos** ("Paciente Prueba 001", "Dr. Prueba A"). `run.sh` se niega a apuntar a un host que no sea `127.0.0.1`/`localhost`.

## Qué hace falta

- Node 22 (usa `node:test`, que viene con Node: no hay que instalar Jest ni Mocha).
- Postgres accesible (por defecto `postgres://postgres@127.0.0.1:5433`, sin clave).
- Playwright con Chromium (`require('playwright')` tiene que funcionar). En una máquina nueva: `npm i -g playwright && npx playwright install --with-deps chromium`.
- La app en `REPO` (por defecto `/home/user/farmacia-quirofano`) con `npm install` hecho (se usa su módulo `pg` para verificar la base).

## Cómo correrla

```bash
cd /home/user/audit/AUDITORIA/pruebas
./run.sh                 # todo: borra y crea la base audit_testing, levanta el server en :4008, corre y lo apaga
./run.sh unit            # solo un grupo: unit | api | e2e | permisos | concurrencia
NO_SERVER=1 BASE_URL=http://127.0.0.1:4008 ./run.sh api   # contra un server ya levantado (no toca la base)
```

Variables: `PORT` (4008), `DB_NAME` (audit_testing), `PGURL_BASE`, `REPO`, `NO_SERVER`.
La salida completa queda en `salida/resultado-AAAAMMDD-HHMMSS.txt`, el log del server en `salida/server.log` y las capturas de los E2E en `salida/*.png`.

## Cómo leer el resultado

`node:test` informa `pass`, `fail` y `todo`.

- **pass**: el comportamiento es el correcto.
- **todo**: prueba que afirma el comportamiento **correcto** y que hoy **falla porque encontró un error real**. Cada una cita su hallazgo (`HALLAZGO TST-xx`) del informe `../AUDITORIA_TESTING.md`. No cortan la corrida (código de salida 0) para que la batería pueda entrar ya en CI; cuando se corrija el error, la prueba pasa a verde y hay que **sacarle el `todo`** para que proteja contra regresiones.
- **fail**: algo se rompió respecto de lo que hoy funciona → corta el PR.

Resultado de referencia (2026-12-12, commit 297cc43): **78 pruebas · 53 pasan · 0 fallan · 25 todo (hallazgos)**, ~60 s.

## Qué hay

| Carpeta | Archivo | Qué prueba |
|---|---|---|
| `unit/` | `calculos.test.js` | Funciones reales de `app.html` evaluadas aisladas en Chromium sin servidor (`file://`, modo local): `pm`, `pf`, `modPrecio`, `calcMod`, stock en `compute`, canasto compartido (`cxDif`), `liqCx` (tiempo excedido y salto de módulo), `ctaLineas` (saldo del médico). |
| `api/` | `auth.test.js` | Login, cookie firmada, 401 sin sesión, cookie adulterada/vencida, freno de intentos, clave de Dirección. |
| | `write.test.js` | `/api/write`: set/update, validaciones, **lote con una op inválida (transacción)**, idempotencia del reintento, límites, JSON roto, `\u0000`. |
| | `dir.test.js` | `/api/dir*` sin y con clave, backup con y sin Dirección. |
| | `blob.test.js` | Adjuntos: subir/leer, tipos, 401/404, SVG. |
| | `medico.test.js` | Portal del médico: aislamiento entre médicos, qué puede escribir, regenerar código, `malias`. |
| `permisos/` | `servidor.test.js` | Demuestra que el servidor no aplica roles (pago de médico, valor de módulo, `por` falsificado, anular ajeno, `set` que pisa). |
| | `ui.test.js` | La interfaz sí oculta según el usuario elegido, pero el mismo navegador escribe lo que quiera. |
| `concurrencia/` | `servidor.test.js` | `update` simultáneos (mismo registro, mismo campo), patrón leer-modificar-escribir con arreglos, numeración sin unicidad. |
| | `navegador.test.js` | Cola sin conexión (envío único al volver), dos celulares numerando una OC, renumeración, lote envenenado (400) y cola trabada (500). |
| `e2e/` | `flujos.test.js` | **3 flujos críticos completos por la interfaz**: cirugía (entrega → consumo → cierre con devolución), ingreso de mercadería (lote, vencimiento, precio "12.345,50"), cobro a un médico (saldo). |
| | `blob-svg.test.js` | Un SVG subido (por el equipo o por un médico) ejecuta código con la sesión de quien lo abre. |
| | `robustez.test.js` | Una cirugía guardada con la fecha borrada traba Inicio de Administración y Dirección. |
| `ci/` | `pruebas.yml` | Propuesta de GitHub Actions con Postgres de servicio (copiar a `.github/workflows/` del repo cuando se adopte). |

Notas:

- `node --test` ordena los archivos por ruta; las pruebas crean datos con ids únicos y no dependen del orden, salvo que comparten la base (por eso `run.sh` la recrea).
- Las pruebas que hacen hallazgos con datos dañinos (fecha inválida) **anulan** su registro al final para no trabar a las siguientes.
- Para pasar esta batería al repo: copiar la carpeta como `pruebas/`, agregar `"test": "node --test --test-concurrency=1 pruebas/"` en `package.json` y `playwright` como `devDependency`, y en `lib/h.js` cambiar `REPO` por la raíz del repo.
