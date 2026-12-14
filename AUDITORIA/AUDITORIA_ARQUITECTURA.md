# Auditoría de arquitectura de software · Farmacia de Quirófano (segunda auditoría)

Agente 3 · Arquitecto de software · 2026-12-14 · Repo `/home/user/farmacia-quirofano`, rama `claude/auditoria-2` (igual a `main` con los PR 41 a 53). Entorno aislado: servidor propio en `127.0.0.1:4103`, base `a2_arq`, **datos 100 % sintéticos**. Complemento: `MAPA_DE_LA_APLICACION.md` (misma carpeta). Informe anterior: `anterior-2026-12-12/AUDITORIA_ARQUITECTURA.md` (34/100).

## Resumen para directores

1. **La arquitectura mejoró de verdad en dos semanas.** El error más grave de mi área (el celular que abría la app vacía cuando la base crecía) **está corregido y lo comprobé** con 30.058 registros. El servidor ahora conoce a cada persona, cuida los registros de plata según el perfil, numera las órdenes de compra y avisa cuando dos personas cambian lo mismo. Hay 135 pruebas automáticas.
2. **Lo de fondo no cambió**: todas las cuentas (stock, lo que se le cobra a cada médico, saldos de caja) **se siguen haciendo dentro de cada celular**. El servidor guarda el resultado, pero **no puede comprobar si está bien**.
3. Lo comprobé con el cierre de semanas, que es nuevo: el servidor aceptó un cierre con un total de −$ 999.999.999 y la pantalla de Liquidación pasó a mostrar un "ajuste" de **$ 1.003.468.999,00** a cobrarle a un médico de prueba.
4. **Un cambio en el código cambia plata ya cerrada.** Cambié en una copia el precio del tiempo excedido de $ 350.000 a $ 420.000: a un médico de prueba le apareció un ajuste de $ 280.000 sobre una semana cerrada, sin que nadie lo decidiera.
5. **Los celulares no se enteran de que hay una versión nueva.** Un celular con la app abierta siguió 40 segundos (y seguiría días) calculando y guardando con las reglas viejas contra el servidor nuevo.
6. **Publicar es apretar un botón sin red**: cada cambio que entra a `main` va directo a producción. No hay ambiente de ensayo, las pruebas no frenan la publicación y no hay forma probada de volver atrás.
7. La tabla de permisos está escrita **dos veces** (página y servidor). Hoy coinciden, pero el servidor aplica solo 9 de los 22 permisos, y con la clave común encendida (como viene) no aplica ninguno.
8. La app sigue mandando **toda la base a cada celular**. Con tres años de datos de prueba y una conexión de 3 Mbps tardó 90 segundos en abrir, porque pide lo mismo varias veces a la vez (46 pedidos cuando alcanzaban 7).
9. El código es **más grande y más difícil** que hace dos días: 469 KB en un archivo, 365 funciones, 8 de cada 10 variables con nombres de 1 a 3 letras.
10. **No hay que reescribir.** Propongo seguir el mismo camino por etapas, y **cinco cosas antes de sumar facturación**: apagar la clave común, versión del cliente, ambiente de ensayo con pruebas que frenen la publicación, que el servidor calcule y guarde el cierre, e identificadores propios para médicos y proveedores.
11. **Nota propuesta para Arquitectura: 4,5 sobre 10** (antes 3,4 sobre 10). Hallazgos actuales: 17 (0 críticos, 5 altos, 9 medios, 3 bajos).

## Alcance y método

Soy la continuación de un agente que se cortó. Usé su evidencia guardada (17 archivos) y agregué 4 pruebas. Todo corrió contra mi servidor y mi base; no hice pedidos a producción ni a sistemas externos; no modifiqué el repo fuera de `AUDITORIA/`.

| Qué | Cómo | Salida (en `AUDITORIA/evidencias/arquitectura/`) |
|---|---|---|
| Lectura completa de `server.js`, `permisos.js`, `validar.js`, `shim.js`, `sw.js`, `render.yaml`, `README.md`, CI | lectura con número de línea | — |
| Medición de `app.html` y duplicados | `scripts/arquitectura/duplicados.js` (recorre el JS real) | `duplicados.json` |
| `PERM` de la página contra `permisos.js` | `perm_compara.js` (carga las dos tablas reales) | `perm_compara.txt` |
| Qué puede leer y guardar cada perfil, tipo por tipo | `escritura_por_tipo.js` (usuarios reales de los 6 perfiles) | `escritura_por_tipo.txt` |
| Todos los endpoints × 11 tipos de sesión | `endpoints.js` | `endpoints.txt` |
| Tipos de registro: quién los crea y quién los lee | `tipos.js` | `tipos.txt` |
| Escala con 10.136 y 30.058 registros, CPU normal y 4 veces más lenta | `seed.js`, `nav.js escala/recarga/cambio` (Chromium) | `escala_1anio.txt`, `escala_3anios.txt`, `nav_cambio.txt` |
| Red lenta (3 y 20 Mbps) | `nav.js red` | `red_lenta.txt`, `red_lenta2.txt` |
| Registro mal formado | `nav.js malo` | `nav_malo.txt`, `registro_malo.png` |
| Semana cerrada + cambio de una regla del código | `nav.js regla` | `nav_regla.txt`, `ajuste_por_cambio_de_regla.png` |
| Celular con versión vieja durante un despliegue | `version.sh` + `version.js` (copia del repo en `/tmp`, mismo puerto y base) | `version_cliente.txt` |
| Quién puede enviar a Xubio (Xubio de mentira en `127.0.0.1`) | `xubio_mock.js` | `xubio_permisos.txt` |
| Segundo director con otro nombre; cierres sin sentido | `dir2.js`, `cierre_malo.js` (nuevas) | `dir2_y_cierre.txt`, `cierre_malo.txt` |
| Memorias que dependen de la lista de registros | `memo.js` (nueva) | `memo.txt` |
| Esquema real de la base | `information_schema`, `pg_indexes`, `pg_constraint` | citado en el Mapa §5.1 |
| Compresión HTTP | `curl -H 'Accept-Encoding: gzip'` | citado en ARQ2-06 |

### Cobertura real y lo que NO se pudo auditar

- **Auditado**: organización del código, reparto servidor/navegador, permisos duplicados, modelo de datos, capa de datos y copia local, escalabilidad medida, manejo de errores, despliegue y migraciones (por lectura), versión del cliente (ejecutado), deuda de los PR 41 a 53.
- **No auditado**:
  - **Producción**: no sé cuántos registros tiene hoy la base real ni cómo está configurado Render (si el despliegue automático espera a las pruebas, qué variables están cargadas, si `VALIDACION` o la clave común cambiaron). Mis volúmenes son sintéticos.
  - **Safari / iPhone**: todo se midió en Chromium. El límite de IndexedDB y el comportamiento del service worker en iOS no se probaron.
  - **Despliegue real en Render**: el corte al publicar, el orden "escuchar antes de migrar" y la falta de apagado ordenado los vi por lectura (`server.js:814-822`); no los pude reproducir contra Render.
  - **Corrida completa de `pruebas/`**: no la ejecuté (el puerto y la base de esa batería son de otro agente). Tomé como dato la última salida guardada en `pruebas/salida/`.
  - **Corrección numérica de cada regla de cobro, seguridad en profundidad, Xubio y Treelan reales**: son de otras especialidades.
  - **Escala más allá de 30.000 registros** y con muchos celulares a la vez: no medido.

## Métricas del código (medidas)

| Métrica | 2026-12-12 | Hoy | Cómo |
|---|---|---|---|
| `app.html` | 430.919 bytes, 2.731 líneas | **469.018 bytes, 2.956 líneas** (146.029 con gzip) | `wc`, `gzip -c` |
| Líneas de JS de más de 200 caracteres | 563 | 628 (la más larga, 20.017) | `awk` |
| Funciones | 330 | 365 | `duplicados.json` |
| Acciones de botones (`A`) | ≥141 | 148 | ídem |
| Declaraciones `const/let` con nombre de 1 a 3 letras | 844 de 1.026 (82 %) | 928 de 1.141 (81 %) | ídem |
| Recorridos de toda la base (`S.mov.filter` / `find·some` / `for of`) | 41 / 40 / 15 | 43 / 41 / 15 | ídem |
| `.sort(` | 91 | 98 | ídem |
| `render()` explícitos | 153 | 164 | ídem |
| Estilos escritos en línea | 119 | 129 | ídem |
| `Math.round` dispersos | 111 | 116 | ídem |
| `try` / `catch` vacíos | 25 / 8 | 30 / 8 (+18 `.catch(()=>…)`) | ídem |
| Funciones con nombre repetido | 2 (`provDe`, `mesTxt`) | 1 (`mesTxt`, las dos copias hacen lo mismo) | ídem |
| Variables locales que tapan una función global | no medido | 7 (`lim`, `pf`, `bad`, `dv` ×2, `ls`, `lim`) | ídem |
| `server.js` | 488 líneas | 822 líneas (+ 4 módulos, 394 líneas) | `wc -l` |
| Pruebas automáticas | 0 | 135 casos en 17 archivos + CI | `grep -c` |
| Tipos de registro | 31 | 36 | `tipos.txt` |
| Tablas / claves foráneas / restricciones de negocio | 5 / 0 / 0 | 10 / 0 / 0 | `pg_constraint` |

## Estado de los hallazgos de la auditoría anterior

| ID anterior | Estado | Evidencia en una línea |
|---|---|---|
| ARQ-01 (P0) copia local >5 MB abre vacía y pisa datos | **CORREGIDO** | Copia en IndexedDB: tras recargar con 30.058 registros la app muestra 30.058, próxima orden `OC-0610` y stock correcto (`escala_3anios.txt`); `autoFalt` usa `create`. |
| ARQ-02 (P0) servidor sin usuario, permisos ni validación | **PARCIAL** | Con usuario personal filtra lectura y escritura de plata (`escritura_por_tipo.txt`); pero 13 de 22 permisos no se aplican, la clave común sigue sin restricciones y las reglas siguen en el celular (ARQ2-01, ARQ2-05). |
| ARQ-03 (P1) un registro mal formado traba la app | **PARCIAL** | Ya no queda en "Cargando…"; avisa. Pero 6 de 14 pantallas no se muestran y el stock queda desactualizado en silencio (`nav_malo.txt`) (ARQ2-07). |
| ARQ-04 (P1) baja toda la base y recalcula todo | **SIGUE** | 3 años: 6,5 a 7,5 MB sin comprimir; con CPU lenta, Caja tarda 1,55 s y cada cambio ajeno 1,27 s (`escala_3anios.txt`) (ARQ2-06). |
| ARQ-05 (P1) modelo sin esquema ni claves | **SIGUE** | 36 tipos en una tabla; 0 claves foráneas y 0 restricciones (`pg_constraint` vacío) (ARQ2-10). |
| ARQ-06 (P1) cuentas de plata nunca quedan cerradas | **PARCIAL** | Existe `t:"cierre"`, pero lo calcula el celular, el servidor no lo revisa y un cambio de código genera ajustes (`nav_regla.txt`, `cierre_malo.txt`) (ARQ2-01, ARQ2-02). |
| ARQ-07 (P1) monolito sin pruebas | **PARCIAL** | Hay 135 pruebas y CI; el archivo creció 9 % y sigue sin módulos ni linter (ARQ2-09). |
| ARQ-08 (P2) `provDe` duplicada | **CORREGIDO** | Una sola `provDe` (`app.html:781`); la otra es `provPorCuit` (`:906`); `provDe(12)` devuelve "Dnfarma" (`nav_provde.txt`). |
| ARQ-09 (P2) numeración en el celular | **CORREGIDO** (número de OC) | El servidor puso `OC-0006` con `oc_seq` (`nav_provde.txt`); prueba E1-7 del repo. Los identificadores internos siguen naciendo en el celular (aceptable). |
| ARQ-10 (P2) datos maestros en el código | **SIGUE** | Catálogo, precios, `T_EXC`, cuentas de caja siguen en `app.html`; solo proveedores tiene padrón (ARQ2-11). |
| ARQ-11 (P2) errores tragados en silencio | **PARCIAL** | Hay aviso de cálculo fallido y `/api/rechazo`; siguen 8 `catch` vacíos y no hay registro central ni alertas (ARQ2-12). |
| ARQ-12 (P2) el último que escribe gana | **PARCIAL** | `prev` → 409 y suma de listas (pruebas TST-07 y E1-5 del repo); depende de que el celular mande `prev` (ver DAT2-10). |
| ARQ-13 (P2) funciones pendientes sin lugar | **PARCIAL** | Usuarios y claves, Xubio de compras y lectura de Treelan existen; la facturación de ventas sigue sin base (ARQ2-17). |
| ARQ-14 (P2) recálculo múltiple por cambio | **SIGUE** | Un cambio ajeno dispara 4 `compute` y 2 `render` (`nav_cambio.txt`). |
| ARQ-15 (P3) sin compresión ni caché | **SIGUE** | `curl` con `Accept-Encoding: gzip`: 469.051 bytes, sin `Content-Encoding`, `no-store`. |
| ARQ-16 (P3) el portal médico recibe la app entera | **SIGUE** | `appMed()` sirve `APP_RAW` completo (`server.js:315`) (por lectura). |
| ARQ-17 (P3) fechas locales y horas del celular | **SIGUE** | `ts` lo pone el celular (`app.html:337`); el servidor solo corrige `por` (ver DAT2-15). |
| ARQ-18 (P3) redondeos dispersos | **SIGUE** | 116 `Math.round` (antes 111); se sumó un tercer criterio, `r2` (`app.html:1099`). |
| ARQ-19 (P3) Dirección con valores por defecto en el código | **SIGUE** | `dDef` (`app.html:2546`) y `D_PM` (`:2543`) sin cambios (por lectura). |

**Resumen: 19 anteriores → 3 corregidos, 7 parciales, 9 siguen.** Los dos P0 de mi área: uno corregido (ARQ-01) y uno parcial (ARQ-02).

## Arquitectura actual (diagnóstico)

- **Organización**: un servidor de documentos (fichas JSON en una tabla) y una página de 469 KB que es, en la práctica, el sistema. El servidor pasó de "depósito tonto" a "depósito con portero": sabe quién entra y qué fichas de plata puede tocar, pero no sabe hacer ninguna cuenta.
- **Reglas que el servidor no puede verificar** (porque no las tiene): cuánto stock hay; qué entra en el módulo y qué se cobra aparte (`calcMod`); tiempo excedido y salto de módulo; total de una cirugía; total de un cierre; saldo de un médico; saldo de una cuenta de caja; si un pago supera la deuda; si una factura está repetida; si una OC está completa. Para todas, el servidor guarda lo que el celular dice.
- **Duplicación**: `PERM` en dos archivos; los 7 usuarios iniciales en dos archivos; los precios de módulos en dos constantes; las reglas de forma de cada registro en dos lugares (formularios de la página y `validar.js`), ya desalineadas.
- **Acoplamiento**: todo cuelga del estado global `S` y del resultado global `C`. Hay 3 memorias que dependen de que la lista `S.mov` se reemplace entera en cada cambio.
- **Lo bueno que hay que conservar**: nada se borra, se anula; historial con valor anterior, usuario e IP; cola sin conexión que aparta el registro malo; `create` para no pisar; número de OC del servidor; pruebas que evalúan las funciones reales de la página; infraestructura barata.

## Hallazgos actuales

### ARQ2-01 — Las cuentas de plata se siguen haciendo en cada celular: el servidor guarda el cierre sin poder comprobarlo

| Campo | Valor |
|---|---|
| Identificador | ARQ2-01 |
| Agente | 3 · Arquitecto de software |
| Módulo | Arquitectura general · Liquidación a médicos · Caja · Stock |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media (hoy hace falta un error de versión, un registro duplicado o alguien con permiso que escriba por fuera de la pantalla) |
| Descripción | El servidor no tiene ninguna regla de negocio: no sabe calcular una cirugía, un cierre ni un saldo. El cierre de semana (`t:"cierre"`), que es la pieza nueva pensada para "congelar" la plata, lo calcula el celular (`liqTot`) y el servidor lo guarda tal cual: `validar.js` no tiene ninguna regla para `cierre`. Después, cada celular vuelve a calcular todas las semanas cerradas y muestra la diferencia como "ajuste" a cobrar. |
| Evidencia concreta (salida real) | `dir2_y_cierre.txt`: `servidor: cierre con texto en vez de monto → 200`, `cierre con monto negativo enorme → 200`, `cierre con sin totales → 200`, `avisos de validación que dejó el servidor por esos cierres: 0`. `cierre_malo.txt`: `"ajustesPendientes":[{"per":"2026-11-30","med":"Dr. Prueba A","v":3469000},{"per":"2026-11-30","med":"Dr. Prueba A","v":1003468999},{"per":"2026-11-30","med":"Dr. Prueba A","v":3469000}]` (tres ajustes para el mismo médico y la misma semana, uno de $ 1.003.468.999,00). `validar.txt`: `cierre tot:"x" -> []`. |
| Archivo y ubicación | `public/app.html:1097-1108` (`cierres`, `liqTot`, `ajustesCalc`), `:1974` (`A.liqcerrar`); `validar.js:15-29` (sin `cierre`); `server.js:484-491` |
| Pasos para reproducir | 1) `/tmp/audit2/srv.sh 4103 a2_arq`. 2) `node AUDITORIA/scripts/arquitectura/seed.js 3 r`. 3) `node dir2.js`. 4) `node cierre_malo.js`. |
| Resultado esperado | El servidor calcula el cierre (o al menos lo revisa): un cierre por período, totales numéricos que coinciden con las cirugías, y nadie puede guardar otro. |
| Resultado observado | El servidor guardó tres cierres vivos de la misma semana con totales sin sentido; la pantalla de Liquidación siguió funcionando y mostró ajustes por más de mil millones de pesos. |
| Impacto operativo | Administración ve ajustes que no entiende y no sabe cuál es el número bueno. La liquidación "cerrada" no es una referencia confiable. |
| Impacto económico | Directo sobre lo que se le cobra a cada médico. Un ajuste erróneo que se absorbe al cerrar la semana siguiente queda dentro del total cerrado. No cuantificable con datos sintéticos. |
| Solución propuesta | Mover el cierre al servidor: `POST /api/liq/cerrar {tipo, per}` que (a) tome el candado, (b) rechace si ya hay un cierre vivo de ese período, (c) calcule con el **mismo código** que la página (extraer `calcMod`, `liqCx`, `liqTot` a `public/calc.js`, cargado por el servidor y por la página), (d) guarde totales, renglones y versión de reglas. Mientras tanto: regla en `validar.js` para `cierre` (totales numéricos y ≥ 0, `per` con formato, unicidad por período) en modo rechazar. |
| Complejidad (horas) | 4 h la regla provisoria; 30-40 h el cierre en el servidor con `calc.js` compartido y pruebas |
| Verificación de la corrección | Repetir `dir2.js`: los tres cierres deben dar 400/409. Prueba nueva: el total que guarda el servidor coincide con `liqTot` de la página para 20 cirugías de ejemplo. |
| Estado vs auditoría anterior | Sigue (ARQ-02 y ARQ-06), con evidencia nueva sobre código de los PR 47 y 52. Relacionado: DAT2-09, QA2-07, INT2-10. |

### ARQ2-02 — Un cambio en el código cambia plata de semanas cerradas, y no queda dicho con qué reglas se cerró

| Campo | Valor |
|---|---|
| Identificador | ARQ2-02 |
| Agente | 3 · Arquitecto de software |
| Módulo | Liquidación a médicos · Despliegue |
| Tipo | Riesgo potencial (reproducido en laboratorio) |
| Gravedad | P1 alto |
| Probabilidad | Alta (el archivo cambia varias veces por semana; con inflación alta las constantes de precio se van a tocar) |
| Descripción | El cierre guarda el total de cada médico, pero no guarda **con qué reglas** se calculó. Los ajustes se obtienen recalculando hoy todas las semanas cerradas con el código de hoy. Entonces, publicar una versión que cambie una constante (`T_EXC`, márgenes, `MODS`) o que arregle un error de cálculo genera, sola, ajustes en todas las semanas cerradas de todos los médicos. La app no distingue "cambió un dato de la cirugía" de "cambió el programa". |
| Evidencia concreta (salida real) | `nav_regla.txt`: `antes de cerrar: {"T_EXC":350000,…,"ext":1400000,"tot":2400000}` · `cierre guardado: {"t":"cierre","per":"2026-11-23","totRegla":2400000}` · `ajustes pendientes con el código de hoy: []` · `con T_EXC nuevo: {"T_EXC":420000,"ajustes":[{"per":"2026-11-23","med":"Dr. Prueba Regla","v":280000}],"totalAjustesTodosLosMedicos":2}` · `pantalla Liquidación (semana actual) menciona ajuste: Ajustes de liquidaciones ya cerradas (2)`. Captura: `ajuste_por_cambio_de_regla.png`. |
| Archivo y ubicación | `public/app.html:1056` (`const T_EXC=350000`), `:1062`, `:1103-1108` (`ajustesCalc` recalcula `liqTot(ci.per)` con el código vigente) |
| Pasos para reproducir | `node AUDITORIA/scripts/arquitectura/nav.js regla` (cierra una semana y abre la misma página con `T_EXC` cambiado solo en la respuesta). |
| Resultado esperado | Una semana cerrada no cambia por una actualización del programa. Un precio nuevo rige desde una fecha. |
| Resultado observado | Con solo cambiar la constante apareció un ajuste de $ 280.000 a un médico sobre una semana cerrada, listo para absorberse en el próximo cierre. |
| Impacto operativo | Cada actualización de precios obliga a revisar a mano todos los ajustes que aparezcan. Dos celulares con versiones distintas muestran ajustes distintos (ver ARQ2-03). |
| Impacto económico | Cobros retroactivos no decididos por nadie, o descuentos. En la prueba, $ 280.000 por una cirugía de 5 horas. |
| Solución propuesta | 1) Sacar las constantes de precio del código y guardarlas como parámetros **con fecha de vigencia** (como ya se hace con `modpr`). 2) Guardar en cada cirugía cerrada el tiempo excedido cobrado, igual que ya se guarda `modP`. 3) Guardar en el cierre la versión de reglas; los ajustes solo se calculan por cambios en los **datos**. 4) Prueba automática: "con un cierre guardado, cambiar `T_EXC` no genera ajustes". |
| Complejidad (horas) | 12-16 h |
| Verificación de la corrección | Repetir `nav.js regla`: con `T_EXC` nuevo la lista de ajustes de la semana cerrada debe quedar vacía. |
| Estado vs auditoría anterior | Nuevo (mecanismo del PR 52); es la forma actual de ARQ-06. |

### ARQ2-03 — Los celulares no saben que hay una versión nueva: siguen trabajando con reglas viejas

| Campo | Valor |
|---|---|
| Identificador | ARQ2-03 |
| Agente | 3 · Arquitecto de software |
| Módulo | Despliegue · Capa de datos (`shim.js`, `sw.js`) |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Alta (la app queda abierta días en los celulares; se publica varias veces por semana) |
| Descripción | Ni `/api/docs` ni `/api/write` llevan la versión de la página. El servidor calcula una huella de la versión (`SW_VER`) pero solo la usa para el service worker. Un celular con la app abierta sigue con el JavaScript viejo hasta que alguien la cierre y la vuelva a abrir con conexión. Como toda la lógica está en la página, "versión vieja" significa **reglas viejas de plata y de stock**, y también controles nuevos que ese celular no tiene (por ejemplo, un aviso o una confirmación agregada en la versión nueva). |
| Evidencia concreta (salida real) | `version_cliente.txt`: `[t=40s después del despliegue, sin tocar nada] {"T_EXC":350000,…} recargas automáticas: 0` · `[versión vieja escribe contra servidor nuevo] {"guardado":true,"montoGuardado":350000,…"● En línea · todo guardado"}` · `[lo que sirve el servidor ahora] T_EXC=420000 | el pedido /api/docs o /api/write lleva versión del cliente: false`. |
| Archivo y ubicación | `server.js:341` (`SW_VER`, solo para `sw.js`), `:416-429`, `:432`; `public/shim.js:86`, `:121`; `public/sw.js` |
| Pasos para reproducir | `bash AUDITORIA/scripts/arquitectura/version.sh` (levanta una copia del repo con `T_EXC` cambiado en el mismo puerto y la misma base mientras un navegador tiene la app abierta). |
| Resultado esperado | El celular se entera en segundos de que hay versión nueva, avisa y se recarga cuando no hay nada a medio cargar; el servidor puede negarse a recibir datos de una versión demasiado vieja. |
| Resultado observado | 0 recargas automáticas; el celular viejo guardó un cargo de $ 350.000 calculado con la regla vieja y el servidor nuevo lo aceptó. |
| Impacto operativo | Después de cada corrección, parte del equipo sigue con el error "arreglado" sin saberlo. Un arreglo urgente no llega hasta que cada persona recargue. |
| Impacto económico | El de cada regla desactualizada: cobros con precio viejo, controles nuevos salteados. |
| Solución propuesta | 1) El servidor agrega `v: SW_VER` a la respuesta de `/api/docs`. 2) `shim.js` compara con la versión con la que cargó; si difiere, muestra "Hay una versión nueva" y recarga sola cuando no hay formulario abierto ni cola pendiente. 3) `shim.js` manda `X-FQ-Ver` en `/api/write`; el servidor lo guarda en `doc_history` y puede rechazar versiones anteriores a una mínima (`MIN_VER`). |
| Complejidad (horas) | 6-8 h con prueba |
| Verificación de la corrección | Repetir `version.sh`: debe haber 1 recarga automática antes de los 15 s y `T_EXC` nuevo sin tocar nada. |
| Estado vs auditoría anterior | Nuevo (la auditoría anterior lo mencionaba dentro de ARQ-06 sin probarlo). Relacionado: DAT2-17. |

### ARQ2-04 — Publicar no tiene red: `main` es producción, sin ensayo, sin freno de las pruebas y con migraciones al arrancar

| Campo | Valor |
|---|---|
| Identificador | ARQ2-04 |
| Agente | 3 · Arquitecto de software |
| Módulo | Despliegue (Render, GitHub) · `server.js` arranque |
| Tipo | Riesgo potencial |
| Gravedad | P1 alto |
| Probabilidad | Media-alta (13 PR integrados en 2 días) |
| Descripción | Cuatro debilidades que se suman. (a) `render.yaml` define **un solo** servicio y **una sola** base: no hay ambiente de ensayo; lo que entra a `main` se publica en producción. (b) Las pruebas corren en GitHub en cada PR y en cada push a `main`, pero `render.yaml` no le dice a Render que espere su resultado: un push directo a `main` con una prueba rota se publica igual (salvo que esté configurado a mano en el panel, que no pude ver). (c) Los cambios de base (`CREATE/ALTER TABLE`) corren **al arrancar** el servidor, sin número de versión, sin registro y sin camino de vuelta; el servidor empieza a escuchar pedidos **antes** de terminar de migrar. (d) No hay apagado ordenado (`SIGTERM`): al reemplazar el servidor, los pedidos en curso se cortan. |
| Evidencia concreta (salida real) | `render.yaml`: `grep -n "autoDeploy\|preDeploy\|branch" render.yaml` → sin resultados; un solo bloque `services` y un solo `databases`. `server.js:814-822`: `http.createServer(...).listen(PORT…)` está antes de `migrate().then(...)`. `grep -n "SIGTERM\|SIGINT" *.js` → sin resultados. `.github/workflows/pruebas.yml`: `on: pull_request, push: branches:[main]` (corre a la par del despliegue, no antes). README: "reemplazar `public/app.html` y subir el cambio: Render vuelve a publicar solo". |
| Archivo y ubicación | `render.yaml` completo; `server.js:52-94`, `:814-822`; `.github/workflows/pruebas.yml:3-6`; `README.md` ("Actualizar la app") |
| Pasos para reproducir | Lectura de los archivos citados. No se reprodujo contra Render (prohibido tocar producción). |
| Resultado esperado | Cada cambio pasa por una copia de ensayo con datos de prueba; solo se publica si las pruebas pasan; los cambios de base llevan número y se pueden deshacer; hay una forma escrita de volver a la versión anterior. |
| Resultado observado | Un solo ambiente; publicación automática; migraciones implícitas; sin vuelta atrás documentada (ver DAT2-19 para el caso de volver a un servidor viejo). |
| Impacto operativo | Un error en un PR llega a todos los celulares en minutos, en horario de quirófano. Con ARQ2-03, además, cada celular queda en una versión distinta. |
| Impacto económico | El de cualquier error de cálculo publicado sin ensayo (ver ARQ2-02), más horas de quirófano con la app caída o confusa. |
| Solución propuesta | 1) Hoy, sin costo: en Render, despliegue automático "después de que pasen los chequeos" (o la clave equivalente en `render.yaml`, `autoDeployTrigger: checksPass`; confirmar el nombre en la documentación de Render), y proteger `main` en GitHub (solo por PR con pruebas en verde). 2) Segundo servicio "ensayo" en Render con su base chica (costo mensual bajo; verificar el precio vigente de Render) que publique la rama `ensayo`; `main` se actualiza desde ahí. 3) Tabla `schema_version` y migraciones numeradas; migrar **antes** de `listen`. 4) Manejar `SIGTERM`: dejar de aceptar pedidos, terminar los que están en curso, cerrar el pool. 5) Una página "Cómo volver atrás" (rollback en Render + qué pasa con la base). 6) No publicar en horario de quirófano. |
| Complejidad (horas) | 2 h (punto 1) + 8-12 h (puntos 2 a 5) |
| Verificación de la corrección | Un PR con una prueba rota a propósito no se publica. La rama `ensayo` responde en su propia URL con su propia base. `select * from schema_version` muestra el número. |
| Estado vs auditoría anterior | Nuevo en este informe (el anterior no cubrió despliegue). Relacionado: DAT2-19. |

### ARQ2-05 — Los permisos están escritos dos veces y el servidor aplica menos de la mitad; la identidad sigue atada al nombre "Juan"

| Campo | Valor |
|---|---|
| Identificador | ARQ2-05 |
| Agente | 3 · Arquitecto de software |
| Módulo | Permisos (`app.html` `PERM`/`NEED`, `permisos.js`) |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Alta (es el comportamiento normal) |
| Descripción | Tres problemas de diseño. (a) **Dos copias**: `PERM` está en `app.html:466` y en `permisos.js:8-15`. Hoy son iguales, pero nada las mantiene iguales; el propio `permisos.js` dice "si cambia allá, hay que cambiarla acá". (b) **Espejo incompleto**: la página decide con 22 permisos y 48 acciones (`NEED`); el servidor solo agrupa los tipos "con plata". 13 permisos (`cx, farm, stock, ing, aj, rep, kits, precios, libro, ctrl, control, verctrl, min`) no existen para el servidor: "Otra circulante", que en pantalla solo carga consumos, puede guardar ingresos, ajustes de stock, mínimos, marcas del libro de psicotrópicos, órdenes y kits. Un tipo desconocido se acepta de cualquiera. (c) **Identidad por nombre**: la página tiene 21 controles `S.user==="Juan"`. Un segundo director con perfil "Acceso total" recibe del servidor todos los permisos, pero la pantalla no le muestra Dirección ni Usuarios. Además, con la clave común encendida (valor por defecto) el servidor no aplica nada de esto. |
| Evidencia concreta (salida real) | `perm_compara.txt`: `permisos distintos: 0 · permisos definidos: 22` y `Permisos de pantalla que el servidor NO usa en ninguna regla: cx, farm, stock, ing, aj, rep, kits, precios, libro, ctrl, control, verctrl, min`. `escritura_por_tipo.txt` (columna circ2): `ing 200 · aj 200 · libro 200 · min 200 · oc 200 · inventado 200 · kits(col) 200`. `dir2_y_cierre.txt`: `servidor: segundo director escribe precio de módulo → 200` y `{"rol":"dir","permisos":22,"menuTieneDireccion":false,"menuTieneUsuarios":false,"admUsuariosVisible":false}`. |
| Archivo y ubicación | `public/app.html:460-475` (`USERS`, `PERM`, `NEED`), `:960` (menú con `S.user==="Juan"`), `:484`; `permisos.js:8-29`, `:36`, `:49`; `server.js:49` (`USUARIOS_INICIALES`) |
| Pasos para reproducir | `node perm_compara.js`; `node escritura_por_tipo.js`; `node dir2.js` (carpeta `AUDITORIA/scripts/arquitectura/`). |
| Resultado esperado | Una sola tabla de permisos, usada por la página y por el servidor; cada acción de la página tiene su regla en el servidor; los privilegios dependen del perfil, no del nombre. |
| Resultado observado | Dos tablas iguales por disciplina; el servidor cubre 9 de 22 permisos; el nombre "Juan" está cableado en 21 lugares. |
| Impacto operativo | El día que se cambie un permiso en un solo archivo, la pantalla mostrará un botón que el servidor rechaza (o al revés). Si Juan no está, ningún otro director puede administrar usuarios ni ver Dirección desde la pantalla. |
| Impacto económico | Indirecto: stock y libro de controlados sin control de quién escribe (detalle en SEC2-03). |
| Solución propuesta | 1) Un solo archivo `public/permisos.js` que sirva a los dos lados (el servidor lo carga con `require`, la página con `<script>`); prueba que falle si difieren. 2) Completar la tabla del servidor: para cada tipo de `mov`, qué permiso lo crea y cuál lo cambia (la lista `NEED` ya es casi esa tabla); tipos desconocidos → 400. 3) Reemplazar `S.user==="Juan"` por `rolDe(S.user)==="dir"`. 4) Apagar la clave común (ver SEC2-01/02 para hacerlo sin dejar a nadie afuera). |
| Complejidad (horas) | 16-24 h |
| Verificación de la corrección | `escritura_por_tipo.js`: la columna circ2 debe dar 403 en todo salvo `cx`. `dir2.js`: `menuTieneDireccion: true`. |
| Estado vs auditoría anterior | Sigue (ARQ-02), parcialmente corregido. Relacionado: SEC2-01, SEC2-03. |

### ARQ2-06 — Toda la base viaja a cada celular y todo se recalcula; con red lenta la app pide lo mismo varias veces

| Campo | Valor |
|---|---|
| Identificador | ARQ2-06 |
| Agente | 3 · Arquitecto de software |
| Módulo | Capa de datos (`shim.js`), `/api/docs`, motor de cálculo |
| Tipo | Error comprobado (pedidos superpuestos) + Riesgo potencial (escala) |
| Gravedad | P2 medio |
| Probabilidad | Media (crece con el uso; hoy la base real es chica) |
| Descripción | (a) Cada celular baja **todos** los registros que su perfil puede ver y los guarda. (b) Nada va comprimido. (c) `pull()` no tiene candado: el sondeo de 5 segundos, el evento "volvió la conexión" y "la pestaña volvió a verse" lanzan descargas nuevas mientras la anterior no terminó; con conexión lenta se pisan y repiten páginas. (d) Cada cambio de cualquier persona dispara en todos los celulares 4 cálculos completos y 2 redibujos, y reescribe **la copia local entera**. (e) Las fotos y el historial (que guarda el registro anterior completo en cada cambio) viven en la misma base de 1 GB. |
| Evidencia concreta (salida real) | `red_lenta2.txt` (29.895 registros): a 3 Mbps `"sincronizo":true,"msHastaSincronizar":89969,"pedidosApiDocs":46,"pedidosDesdeCero":2` (la página `since=5000` se pidió 5 veces); a 20 Mbps `5549 ms, 7 pedidos`. `escala_3anios.txt`: `"apiDocsBytes":6451104`; con CPU ×4 `"render_caja":1551,"render_pedidos":1195` y un cambio ajeno `{"computes":4,"renders":2,"msTotal":1270}`; `ms para reescribir la copia local completa (1 vez por cada cambio recibido): 269`. `escala_1anio.txt`: 1,55 MB, todo por debajo de 250 ms. `curl -H 'Accept-Encoding: gzip' /` → 469.051 bytes sin `Content-Encoding`. |
| Archivo y ubicación | `public/shim.js:82-99` (`pull` sin candado), `:47-57` (`guardarCopia` reescribe todo), `:203-208`; `server.js:231-234` (`send` sin compresión), `:416-429`; `public/app.html:505` (`changed`), `:519-520` (`render` vuelve a llamar a `compute`) |
| Pasos para reproducir | `node seed.js 3 r`; `KBPS=3000 ESPERA=240000 node nav.js red`; `node nav.js escala`; `THR=4 node nav.js escala`; `node nav.js cambio`. |
| Resultado esperado | Una sola descarga a la vez; respuestas comprimidas (la página pesa 146 KB con gzip en vez de 469 KB); el celular baja lo reciente y resúmenes; un cálculo por cambio. |
| Resultado observado | 90 s para abrir por primera vez con 3 Mbps (el piso teórico para 7,5 MB es unos 20 s); 46 pedidos en vez de 7. |
| Impacto operativo | Primera apertura lenta en celulares nuevos o después de cambiar de usuario (cada cambio de perfil vuelve a bajar todo). A los 3 años, pantallas de más de 1 segundo en celulares modestos. No hay riesgo de pérdida de datos (ARQ-01 está corregido). |
| Impacto económico | Bajo hoy. Tiempo de personal en quirófano; consumo de datos móviles. |
| Solución propuesta | Corto (6-8 h): candado en `pull()` (si hay una en curso, no lanzar otra); gzip con `zlib` para HTML, JS y `/api/docs`; quitar `compute()` de `render()` y agrupar las dos suscripciones; guardar en IndexedDB **un registro por clave** en vez de todo el mapa. Medio (etapa 3): el servidor entrega saldos y stock ya calculados y el celular baja solo los últimos 90 días; mover archivos fuera de la base o a otra base. |
| Complejidad (horas) | 6-8 h lo corto; 40-60 h lo medio |
| Verificación de la corrección | `nav.js red` a 3 Mbps: 7 pedidos y menos de 30 s. `nav.js cambio`: `computes:1, renders:1`. |
| Estado vs auditoría anterior | Sigue (ARQ-04, ARQ-14, ARQ-15). Lo de los pedidos superpuestos es nuevo. |

### ARQ2-07 — Un registro mal formado ya no traba todo, pero apaga 6 pantallas y deja el stock viejo sin decir cuál es

| Campo | Valor |
|---|---|
| Identificador | ARQ2-07 |
| Agente | 3 · Arquitecto de software |
| Módulo | Motor de cálculo (`compute`) · `render` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Baja-media (hace falta un registro con forma rota: error de versión, importación o escritura por fuera de la pantalla; la validación del servidor no mira la forma de las listas) |
| Descripción | La corrección de ARQ-03 envolvió **todo** el cálculo en un solo `try/catch`. Si un registro rompe el cálculo, la app avisa, pero el resultado `C` queda como estaba **antes** del error (o a medio hacer) y las pantallas que recorren ese registro no se dibujan. No se saltea el registro malo ni se dice cuál es. Con usuario personal, el registro ya no se puede corregir con `set` (409): hace falta un `update` por fuera de la app. |
| Evidencia concreta (salida real) | `nav_malo.txt` (cirugía con `items:5`): `"aviso":true,"errCalc":"TypeError: (a || []) is not iterable"`; `pantallas: {"inicio":"NO SE MUESTRA","cx":"ok","stock":{"productosConStockDistintoAlReal":2,"ejemplo":["prod 5: muestra 133, real 132","prod 13: muestra 53, real 58"]},"pedidos":"NO SE MUESTRA","caja":"NO SE MUESTRA","mas/control":"NO SE MUESTRA","mas/mov":"NO SE MUESTRA","mas/rep":"NO SE MUESTRA",…}`. `validar.txt`: `validar cx items:5 -> []` (el servidor no lo detecta). Captura: `registro_malo.png`. |
| Archivo y ubicación | `public/app.html:374-376` (`compute` con un `try` global), `:354` (`cxMap`), `:539` (pantalla de error); `validar.js:16` (regla de `cx` sin `items`) |
| Pasos para reproducir | `node AUDITORIA/scripts/arquitectura/nav.js malo` (y después `node arregla_malo.js`). |
| Resultado esperado | El cálculo saltea el registro malo, lo nombra en el aviso ("cirugía del 12/12 de Dr. X: datos inválidos") y todo lo demás se muestra con números correctos. |
| Resultado observado | 6 de 14 pantallas probadas no se muestran (Inicio, Compras y Caja entre ellas) y el stock de 2 productos difiere del real mientras dure el problema. |
| Impacto operativo | Un solo registro deja a Administración sin Caja y a farmacia sin Inicio ni Compras hasta que alguien técnico lo arregle en la base. |
| Impacto económico | Indirecto: horas sin Caja ni Compras; decisiones con stock desactualizado. |
| Solución propuesta | 1) `try/catch` **por registro** dentro de `computeRaw`: acumular los ids fallidos y mostrarlos en el aviso con un botón "anular este registro" para la jefa o Dirección. 2) Reglas de forma en `validar.js` para las listas (`items`, `ent`, `dev`, `lines`: listas de listas de números). 3) Las funciones de pantalla usan `Array.isArray` antes de recorrer. |
| Complejidad (horas) | 6-10 h |
| Verificación de la corrección | Repetir `nav.js malo`: 14 de 14 pantallas "ok", stock igual al real, aviso con el id `arq2-malo`. |
| Estado vs auditoría anterior | Sigue (ARQ-03), parcialmente corregido. Relacionado: QA2-04, DAT2-03. |

### ARQ2-08 — La validación del servidor es una segunda copia de las reglas, cubre 13 de 36 tipos, viene apagada y ya no coincide con la página

| Campo | Valor |
|---|---|
| Identificador | ARQ2-08 |
| Agente | 3 · Arquitecto de software |
| Módulo | `validar.js` · `/api/write` |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta (es el estado por defecto) |
| Descripción | `validar.js` es una lista de reglas escrita aparte de los formularios de la página. Problemas de diseño: (a) cubre 13 tipos; los otros 23 (entre ellos `cierre`, `oc`, `prov`, `sueliq`, `min`, `modpr`, `cxc`, `mficha`) no tienen ninguna regla; (b) solo mira campos sueltos de primer nivel, nunca la forma de las listas; (c) el modo por defecto es "registrar": guarda igual; (d) la regla de `aj` pide el campo `cant`, pero la página guarda `delta`: en modo "rechazar" se rechazarían los ajustes de stock normales (detalle y prueba en el informe de Farmacia y Stock); (e) no hay ninguna prueba que compare lo que la página guarda con lo que el servidor exige. Es la misma enfermedad que `PERM`: dos copias a mano. |
| Evidencia concreta (salida real) | `validar.txt`: `validar cx items:5 -> [] | oc lines:7 -> [] | cierre tot:"x" -> [] | tipos con reglas: 13 cx,ing,aj,ped,fac,pago,egr,ingr,mcobro,mcargo,mhist,arqueo,transf`. `tipos.txt`: `## aj  crea: A.ajsave:1828 {t,prod,delta,tipo,motivo}` contra `validar.js:18`: `aj: [["prod", num, "producto"], ["cant", num, "cantidad"]]`. `escritura_por_tipo.txt`: `inventado 200` para 5 perfiles. |
| Archivo y ubicación | `validar.js:15-29`, `:44` (modo por defecto); `server.js:484-491`; `public/app.html:1828` |
| Pasos para reproducir | `node -e 'const v=require("./validar");console.log(v.problemas({t:"aj",prod:5,delta:-1},true))'` desde la raíz del repo → `[ 'cantidad (falta)' ]`. |
| Resultado esperado | Un esquema por tipo, único, del que salgan la validación del servidor y la de la página; todos los tipos cubiertos; tipos desconocidos rechazados; modo rechazar. |
| Resultado observado | 13 tipos con reglas parciales, una de ellas equivocada; el resto pasa sin revisar. |
| Impacto operativo | No se puede prender el modo "rechazar" sin romper los ajustes de stock; mientras tanto, la validación no protege. |
| Impacto económico | Indirecto (ver DAT2-03 y DAT2-06 para los registros inválidos que pasan). |
| Solución propuesta | 1) Corregir `aj` (`delta`) hoy. 2) Archivo único `public/esquemas.js` con un esquema por tipo (campos, tipos, obligatorios, forma de listas), usado por `validar.js` y por `addDoc` en la página. 3) Prueba que recorra los flujos E2E y falle si queda algún aviso en `doc_history` con col `validacion`. 4) Recién entonces `VALIDACION=rechazar` y 400 a tipos desconocidos. |
| Complejidad (horas) | 1 h (punto 1) + 16-24 h |
| Verificación de la corrección | La batería E2E deja 0 avisos de validación; `inventado` → 400; `validar.txt` marca los tres casos como inválidos. |
| Estado vs auditoría anterior | Nuevo (código del PR 48). Relacionado: STK2 (regla de `aj`), DAT2-03, DAT2-06, INT2-17. |

### ARQ2-09 — El archivo único sigue creciendo: 469 KB, 365 funciones, nombres de 1 a 3 letras y un servidor con una función de 380 líneas

| Campo | Valor |
|---|---|
| Identificador | ARQ2-09 |
| Agente | 3 · Arquitecto de software |
| Módulo | `public/app.html` · `server.js` |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Alta (cada PR agrega al mismo archivo) |
| Descripción | En dos días el archivo creció 38 KB (9 %) y sumó 35 funciones. Sigue sin módulos: 364 funciones y 115 variables en un mismo espacio global. El 81 % de las declaraciones tienen nombres de 1 a 3 letras. Hay 7 variables locales que tapan funciones globales (`lim`, `pf`, `bad`, `dv`, `ls`), el mismo tipo de descuido que rompió `provDe`. `mesTxt` está definida dos veces. No hay linter que lo avise. En el servidor, `handle()` atiende unas 30 rutas en una sola función (`server.js:352-729`). Las pruebas unitarias necesitan abrir un Chromium porque la lógica no se puede cargar como módulo. |
| Evidencia concreta (salida real) | `duplicados.json`: `"funcionesTotales":365`, `"topVariables":115`, `"declaraciones":{"total":1141,"de1a3letras":928}`, `"sombrasDeFuncionesGlobales":[lim:454, pf:876, bad:877, dv:1402, lim:1476, ls:1696, dv:2293]`, `"duplicadosTop":[mesTxt 1092 y 2098]`. `wc`: 469.018 bytes; 628 líneas de más de 200 caracteres. `pruebas/unit/calculos.test.js:1-3`: "se evalúan las funciones REALES de public/app.html, aisladas en un Chromium". |
| Archivo y ubicación | `public/app.html` completo (`:1092` y `:2098` `mesTxt`); `server.js:352-729` |
| Pasos para reproducir | `node AUDITORIA/scripts/arquitectura/duplicados.js`. |
| Resultado esperado | Lógica de cálculo en archivos propios con pruebas en Node; linter con `no-redeclare` y `no-shadow` en CI; rutas del servidor separadas por área. |
| Resultado observado | Todo en dos archivos grandes; el linter no existe. |
| Impacto operativo | Cada cambio toca el archivo donde está todo; el riesgo de romper otra cosa sube con el tamaño. Depender de una sola forma de trabajo (IA sobre un archivo de 469 KB) es frágil: quien tenga que mantenerlo a mano no puede leerlo. |
| Impacto económico | Costo creciente de cada cambio y de cada error que se escapa. |
| Solución propuesta | Sin reescribir y sin framework: 1) ESLint mínimo en CI (`no-redeclare`, `no-shadow`, `no-undef`) sobre el JS extraído de `app.html`. 2) Extraer a `public/calc.js` las funciones puras (`calcMod`, `cxSale`, `liqCx`, `liqTot`, `ctaSaldo`, `pm`, `pq`): la página las carga con `<script src>` y el servidor con `require`. 3) Separar el resto por áreas en 6 a 8 archivos `<script src>` sin cambiar comportamiento. 4) `server.js`: un archivo por grupo de rutas. 5) Regla: código nuevo con nombres completos. |
| Complejidad (horas) | 4 h (linter) + 30-50 h (separación gradual) |
| Verificación de la corrección | CI falla ante una función redeclarada; las pruebas unitarias corren con `node --test` sin navegador; `app.html` baja de 150 KB. |
| Estado vs auditoría anterior | Sigue (ARQ-07), parcialmente corregido (ahora hay pruebas). |

### ARQ2-10 — Modelo de datos: 36 tipos en una tabla, cero claves y vínculos por nombre; historial y fotos crecen dentro de la misma base de 1 GB

| Campo | Valor |
|---|---|
| Identificador | ARQ2-10 |
| Agente | 3 · Arquitecto de software |
| Módulo | Base de datos (`docs`, `doc_history`, `blobs`) |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Alta (estructural) |
| Descripción | Todo sigue en `docs(col, id, data jsonb)`. La base no tiene ninguna clave foránea ni restricción de negocio, ni índices sobre el contenido. Médicos, proveedores y empleados se vinculan por el nombre escrito; los productos, por el número de fila de una lista que está en el código. El padrón de proveedores nuevo guarda CUIT y otros nombres, pero facturas, órdenes e ingresos siguen guardando el nombre. `doc_history` ahora guarda en cada cambio el registro nuevo **y el anterior completo**, sin índices por registro ni por fecha y sin política de archivo. Las fotos y PDF (hasta 8 MB cada uno) van en la misma base, cuyo disco es de 1 GB. |
| Evidencia concreta (salida real) | `pg_constraint` (claves foráneas, CHECK, UNIQUE de negocio) → **0 filas**. `pg_indexes`: `docs_pkey`, `docs_seq`, `doc_history_pkey` (nada por `col,id` ni `at`), `blobs_dueno_dia`. `tipos.txt`: `TOTAL tipos: 36`. `render.yaml`: `diskSizeGB: 1`. `server.js:252`: cuota de 150 archivos o 300 MB **por persona y por día**. |
| Archivo y ubicación | `server.js:52-94` (`migrate`), `:252`, `:508`; `render.yaml:37` |
| Pasos para reproducir | `psql … -c "select conrelid::regclass, contype from pg_constraint where connamespace='public'::regnamespace and contype in ('f','c','u')"` sobre una base recién creada por el servidor. |
| Resultado esperado | Tablas maestras con id (médicos, proveedores, productos, personas); referencias por id; restricciones mínimas (un cierre vivo por período, un número de factura por proveedor); historial con índice y archivo; archivos fuera de la base principal. |
| Resultado observado | Sin cambios de fondo respecto del 12/12; se sumaron 5 tipos y 5 tablas de apoyo. |
| Impacto operativo | Cuentas partidas por un nombre escrito distinto; consultas al historial cada vez más lentas; riesgo de llenar el disco (con la base llena, nadie puede guardar). |
| Impacto económico | Saldos de médicos o proveedores repartidos entre dos nombres; costo de una caída por disco lleno. |
| Solución propuesta | En este orden y de a uno: 1) **Restricciones parciales sobre el jsonb**, sin migrar nada: índice único de cierre vivo por (`tipo`,`per`), índice único de `xubio` vivo por `fac`, índice de `doc_history (col, id, hid)`. 2) Tablas maestras `medicos_m`, `proveedores_m` (el padrón ya es el comienzo) y guardar el **id además del nombre** en los registros nuevos. 3) Vistas SQL por tipo (`v_cirugias`, `v_pagos`…) para reportes y conciliación. 4) Alerta de tamaño de base (70 %) y archivos a un almacenamiento de objetos o a una segunda base. 5) Recién después, tablas propias para lo que tenga plata (ver "Arquitectura objetivo"). |
| Complejidad (horas) | 4-6 h (punto 1) + 20-30 h (punto 2) + 40-80 h (el resto, por partes) |
| Verificación de la corrección | Un segundo cierre vivo del mismo período devuelve 409 por la base, aunque el código lo permita. `explain` de una consulta de historial por registro usa índice. |
| Estado vs auditoría anterior | Sigue (ARQ-05). Relacionado: DAT2-08, DAT2-13, DAT2-16, DAT2-19, INT2-18, SEC2-15. |

### ARQ2-11 — Catálogo, precios y reglas siguen escritos dentro del programa

| Campo | Valor |
|---|---|
| Identificador | ARQ2-11 |
| Agente | 3 · Arquitecto de software |
| Módulo | Datos maestros (`app.html`) · Dirección |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Alta (con inflación alta los precios cambian seguido) |
| Descripción | Siguen como constantes del código: los 361 productos con su costo y stock inicial, los mínimos sugeridos, los proveedores de siempre, los módulos y sus precios base (dos veces: `MODS` y `D_PM`), el precio del tiempo excedido (`T_EXC`), el margen de salto, las cuentas de caja, los datos históricos de Treelan y los valores por defecto de Dirección (`dDef`). Dar de alta un producto o cambiar `T_EXC` exige editar el archivo y publicar; y publicar un precio nuevo tiene el efecto retroactivo de ARQ2-02. |
| Evidencia concreta (salida real) | `app.html:185` `const PROD_RAW = [[1,"D","Abbocath Jelco Nº 14",1480.0,32.0,0.1],…` (línea de 20.017 caracteres); `:187` `PROVS0`; `:216` `MODS`; `:1056` `const T_EXC=350000;`; `:2246` `CTAS`; `:2540-2543` `D_TREELAN`, `D_EST`, `D_PM`; `:2546` `dDef`. `duplicados.json`: `"MIN_SUG":{"linea":197,"claves":277}`. |
| Archivo y ubicación | `public/app.html:185-283`, `:1056-1062`, `:2246`, `:2540-2546` |
| Pasos para reproducir | Lectura de las líneas citadas (helper `/tmp/a2arq/ctx.js` o `sed -n '1056p'`). |
| Resultado esperado | Productos, precios y parámetros en la base, con fecha de vigencia y autor, editables por Dirección desde la app. |
| Resultado observado | Solo `modpr`, `ivapl`, `fuspr`, `saltomg`, `vencd` y el padrón `prov` salieron del código. |
| Impacto operativo | Un producto nuevo no se puede usar hasta que alguien edite el programa. Cada ajuste de precios es una publicación. |
| Impacto económico | Cobrar con precios viejos mientras no se publica; ajustes retroactivos cuando se publica. |
| Solución propuesta | 1) Tipo `param` (clave, valor, vigente desde, por) para `T_EXC`, márgenes y cuentas; el cálculo usa el valor vigente **a la fecha de la cirugía**. 2) Tipo `prod` para altas y cambios de productos; `PROD_RAW` queda como carga inicial. 3) Una sola fuente para precios de módulos (`D_PM` lee de `MODS`/`modpr`). |
| Complejidad (horas) | 16-24 h |
| Verificación de la corrección | Cambiar el precio del tiempo excedido desde la pantalla, con fecha de vigencia, sin tocar el código; `nav.js regla` no genera ajustes. |
| Estado vs auditoría anterior | Sigue (ARQ-10, ARQ-19). |

### ARQ2-12 — Los errores siguen sin llegar a nadie: sin registro central, sin alertas, con fallas calladas

| Campo | Valor |
|---|---|
| Identificador | ARQ2-12 |
| Agente | 3 · Arquitecto de software |
| Módulo | Manejo de errores (página, `shim.js`, servidor) |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Media |
| Descripción | Mejoró: el cálculo fallido se avisa en pantalla, los registros rechazados se apartan y se informan al servidor (`/api/rechazo`), y un JSON roto da 400 en vez de 500. Sigue: (a) no hay `window.onerror` ni un lugar donde queden los errores de los celulares; (b) el aviso de cálculo dice "avisale a Juan": el canal de alerta es una persona; (c) 8 `catch(e){}` vacíos y 18 `.catch(()=>…)` (por ejemplo, la carga de adjuntos y los procesos automáticos); (d) el servidor escribe los errores en la salida estándar de Render, sin alerta; (e) los avisos de validación y los rechazos quedan en `doc_history`, que no tiene pantalla; (f) la cola de pendientes ignora si no pudo guardarse en el celular (`put` devuelve `false` y nadie lo mira; ver DAT2-18). |
| Evidencia concreta (salida real) | `duplicados.json`: `"try":30,"catchVacios":8`, `"catch(()=>":18`. Búsqueda de `window.onerror`, `unhandledrejection`, `addEventListener("error"` en `app.html` → 0 resultados. `nav_malo.txt`: el error solo aparece como `console: compute TypeError…` y un cartel genérico. `server.js:816-818`: `console.error(e)` y respuesta "error del servidor". |
| Archivo y ubicación | `public/app.html:374-375`, `:539`; `public/shim.js:11`, `:71`, `:98`, `:107`; `server.js:518-525`, `:814-819` |
| Pasos para reproducir | `node nav.js malo` y mirar qué queda en el servidor: nada (`select count(*) from doc_history where col='error'` → la colección no existe). |
| Resultado esperado | Cada error de un celular queda guardado con usuario, versión y pantalla; Dirección ve un contador; hay una alerta (mail) si el servidor da errores 500 o si `/healthz` falla. |
| Resultado observado | Los errores se ven solo en la consola del celular o en los registros de Render, que nadie mira. |
| Impacto operativo | Los problemas se descubren cuando alguien se queja, no cuando ocurren. Diagnosticar exige tener el celular en la mano. |
| Impacto económico | Indirecto: errores de cálculo o de guardado que duran días. |
| Solución propuesta | 1) `window.onerror` + `unhandledrejection` → `POST /api/log` (tabla `errores_cliente` con usuario, versión, texto; tope por celular). 2) Pantalla simple para Dirección: errores, rechazos y avisos de validación de la última semana. 3) Monitor externo gratuito sobre `/healthz` con aviso por mail. 4) Reemplazar los `catch` vacíos por registro del error. |
| Complejidad (horas) | 8-12 h |
| Verificación de la corrección | Provocar un error en la página de pruebas y verlo en la pantalla de Dirección con usuario y versión. |
| Estado vs auditoría anterior | Sigue (ARQ-11), parcialmente corregido. Relacionado: DAT2-13, DAT2-18, SEC2-11. |

### ARQ2-13 — Deuda nueva de los PR 41 a 53: dos modos de funcionamiento y funciones nuevas por fuera del camino común

| Campo | Valor |
|---|---|
| Identificador | ARQ2-13 |
| Agente | 3 · Arquitecto de software |
| Módulo | `server.js` · `permisos.js` · `xubio.js` |
| Tipo | Riesgo potencial |
| Gravedad | P2 medio |
| Probabilidad | Alta |
| Descripción | El código nuevo es en general prolijo y está comentado, pero deja cuatro deudas de diseño. (a) **Dos modos**: cada control nuevo empieza con "si no hay usuario personal, dejar pasar" (`permisos.js:36, 49, 58`; `server.js:440, 532`). Todo camino tiene dos comportamientos y las pruebas tienen que cubrir los dos; mientras la clave común exista, el modo "sin reglas" es el de producción. (b) **Camino paralelo**: el envío a Xubio no pasa por `/api/write`: inserta directo en `docs`, no pide ningún permiso, toma el autor de lo que manda el navegador y deja el historial sin usuario. Cada integración futura (facturación) tenderá a copiar ese molde. (c) **Copias**: el freno de pedidos está escrito 3 veces en línea (mail, lectura de factura, Xubio) además de `tooMany`. (d) **Seudo-colecciones**: `doc_history` se usa para 6 cosas distintas (`usuario`, `medico`, `validacion`, `rechazo`, `mail` y el historial real), sin esquema ni pantalla. |
| Evidencia concreta (salida real) | `xubio_permisos.txt`: los perfiles `dirv`, `circ2` y `circ` reciben la misma respuesta que Administración (422 por falta de claves de Xubio, es decir, pasaron todos los controles previos); `endpoints.txt`: `POST /api/xubio/factura … 422` en las 10 sesiones con login. `server.js:576`: `por = String(b.por …)` (autor tomado del pedido); `:591`: `INSERT INTO doc_history (col, id, op, body)` sin `usuario`. `server.js:533, 562, 575`: tres bloques iguales `tries.get(k) … filter(x => now - x < 15 * 60e3)`. |
| Archivo y ubicación | `server.js:440`, `:532-533`, `:562`, `:574-593`; `permisos.js:36, 49, 58` |
| Pasos para reproducir | `node AUDITORIA/scripts/arquitectura/xubio_mock.js` (con un Xubio de mentira en `127.0.0.1`); lectura de las líneas citadas. |
| Resultado esperado | Un solo camino de escritura (`guardar(yo, op)`) que aplique permisos, validación, firma e historial, usado por `/api/write` y por cualquier integración; un solo modo de identidad. |
| Resultado observado | Dos modos y al menos un camino paralelo. |
| Impacto operativo | Cada función nueva puede olvidarse de un control (ya pasó con Xubio). Con dos modos, "anda en las pruebas" no garantiza "anda en producción". |
| Impacto económico | Ver INT2-01 e INT2-02 (factura enviada dos veces, envío sin firma). |
| Solución propuesta | 1) Función interna `guardar(client, yo, op, ip)` que concentre lo que hoy hace el bucle de `/api/write`; Xubio y lo que venga la usan. 2) `limitar(clave, max)` única. 3) Fecha de baja para la clave común (ver SEC2-01/02) y, ese día, borrar las ramas "sin usuario". 4) Tablas propias `eventos` (accesos, mails, rechazos, validación) separadas del historial de registros. |
| Complejidad (horas) | 10-14 h |
| Verificación de la corrección | `xubio_mock.js`: `dirv` y `circ2` reciben 403; el registro `xubio` queda con el usuario real en `doc_history`. `grep -c "!yo.nombre"` baja a 0 después de apagar la clave común. |
| Estado vs auditoría anterior | Nuevo. Relacionado: INT2-01, INT2-02, SEC2-06, DAT2-11. |

### ARQ2-14 — Tres memorias dependen de que la lista de registros se reemplace entera: funciona hoy, pero es un contrato que nadie escribió

| Campo | Valor |
|---|---|
| Identificador | ARQ2-14 |
| Agente | 3 · Arquitecto de software |
| Módulo | `app.html`: `provsL`, `facNC`, `ajustesPend` |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Baja hoy; sube con cada optimización futura |
| Descripción | Para no recalcular en cada dibujo, tres funciones nuevas guardan su resultado y lo renuevan solo "si `S.mov` es otra lista" (`PV_REF===S.mov`, `NC_REF!==S.mov`, `AJ_REF!==S.mov`). Es correcto mientras cada cambio reemplace la lista entera, como hace hoy `onSnapshot` (`app.html:330`). Lo comprobé: un cambio remoto renueva la memoria. Pero si alguien, para ganar velocidad (ver ARQ2-06), pasa a actualizar la lista en el lugar, las tres devuelven datos viejos **sin error**: proveedores que no aparecen, notas de crédito sin descontar, ajustes de liquidación desactualizados. Además `ajustesPend` recalcula todas las semanas cerradas en cada cambio de cualquier registro. No hay prueba que lo cuide. |
| Evidencia concreta (salida real) | `memo.txt`: `{"proveedorNuevoAntes":false,"proveedorNuevoDespuesDeCambioRemoto":true,"proveedorAgregadoEnElLugarSeVe":false}`. |
| Archivo y ubicación | `public/app.html:808` (`facNC`), `:871-872` (`provsL`), `:1101-1102` (`ajustesPend`), `:330` |
| Pasos para reproducir | `node AUDITORIA/scripts/arquitectura/memo.js`. |
| Resultado esperado | Una sola función `memo(nombre, fn)` con un número de versión de datos que `changed()` incrementa; prueba unitaria que la cubra. |
| Resultado observado | Tres copias del mismo truco, atadas a un detalle interno. |
| Impacto operativo | Ninguno hoy. Trampa para el próximo que optimice. |
| Impacto económico | Ninguno hoy; potencial sobre notas de crédito y ajustes si se rompe. |
| Solución propuesta | Contador `S.ver++` en `changed()`; ayudante `memo()` único; comentario y prueba "después de agregar un registro, `provsL()` lo incluye". |
| Complejidad (horas) | 2-3 h |
| Verificación de la corrección | `memo.js`: el tercer valor pasa a `true` (o la app nunca modifica en el lugar y la prueba lo garantiza). |
| Estado vs auditoría anterior | Nuevo (PR 50, 52, 53). |

### ARQ2-15 — Código y textos que quedaron viejos: avisos que ya no son ciertos, piezas sin uso y documentación desfasada

| Campo | Valor |
|---|---|
| Identificador | ARQ2-15 |
| Agente | 3 · Arquitecto de software |
| Módulo | `app.html` · `server.js` · `render.yaml` · `package.json` |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Alta |
| Descripción | Restos que confunden al que lee o usa: (a) la pantalla "¿Quién sos?" sigue diciendo "Por ahora no pide clave" (`app.html:477`), que con la clave común encendida sigue siendo literalmente cierto; (b) la pantalla de permisos dice "Es una propuesta inicial para validar" (`:500`) cuando el servidor ya la aplica; (c) `mesTxt` duplicada (`:1092`, `:2098`); (d) constante `ctaMon` sin referencias (`:2247`); (e) "Conteo del día" completo detrás de `CONTEO_CIEGO=false` (`:1417`); (f) modo "local" sin servidor (`:333`, `:340`, `:345`), que solo usan las pruebas unitarias; (g) la cabecera de `server.js:1-4` todavía describe "Entrada con una clave común"; (h) `render.yaml` no lista `XUBIO_*`, `VALIDACION` ni `FACTURA_MODELO`, así que la configuración real de producción no está en el repo; (i) `package.json` describe el sistema como "Prototipo". |
| Evidencia concreta (salida real) | `duplicados.json`: `"constantesGlobalesSinReferencias":["ctaMon:2247"]`, `"duplicadosTop":[{"nombre":"mesTxt",…1092…2098}]`. `grep process.env` → 34 variables; `render.yaml` declara 9. |
| Archivo y ubicación | las líneas citadas |
| Pasos para reproducir | `node duplicados.js`; `grep -ohE 'process\.env\.[A-Z_0-9]+' *.js \| sort -u` contra `render.yaml`. |
| Resultado esperado | Textos que describen lo que la app hace hoy; sin piezas muertas; todas las variables documentadas en un solo lugar. |
| Resultado observado | 9 restos listados. |
| Impacto operativo | Bajo: confusión de usuarios ("no pide clave") y de quien mantenga. |
| Impacto económico | Ninguno directo. |
| Solución propuesta | Limpieza en un PR chico; tabla completa de variables en el README; `render.yaml` con todas las claves (`sync: false`). |
| Complejidad (horas) | 2-3 h |
| Verificación de la corrección | `duplicados.js` sin duplicados ni constantes sin uso; `render.yaml` con las 34 variables o su explicación. |
| Estado vs auditoría anterior | Nuevo en parte; `mesTxt` y el conteo apagado siguen (ARQ-07). |

### ARQ2-16 — Deuda heredada sin cambios: portal médico con la app entera, hora del celular y redondeos dispersos

| Campo | Valor |
|---|---|
| Identificador | ARQ2-16 |
| Agente | 3 · Arquitecto de software |
| Módulo | Portal del médico · fechas · importes |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Media |
| Descripción | Tres puntos del informe anterior que nadie tocó. (a) El portal del médico recibe la misma página de 469 KB, con el catálogo de costos, la lógica de caja y de Dirección y la tabla de permisos; los **datos** siguen bien filtrados por el servidor. (b) La fecha y la hora de cada registro las pone el celular (`ts`), y se mezclan fecha local y hora UTC. (c) Los importes son números de coma flotante con 116 `Math.round` y tres criterios de redondeo (a peso, a centavo con `*100/100`, y el nuevo `r2`). |
| Evidencia concreta (salida real) | `server.js:315`: `const appMed = nombre => APP_RAW.replace("<body>", …)`. `app.html:337`: `ts:new Date().toISOString()`. `duplicados.json`: `"Math.round":116`; `app.html:1099`: `const r2=v=>Math.round(v*100)/100`. |
| Archivo y ubicación | `server.js:315`; `public/app.html:337`, `:1099` |
| Pasos para reproducir | Lectura. |
| Resultado esperado | Página propia y chica para el médico; hora del servidor; una sola regla de redondeo. |
| Resultado observado | Sin cambios desde el 12/12. |
| Impacto operativo | Bajo. |
| Impacto económico | Diferencias de centavos entre pantallas y, a futuro, contra Xubio o ARCA. Los costos internos viajan al navegador de cada médico. |
| Solución propuesta | `medico.html` que reuse `calc.js`; el servidor agrega `ts_srv` a cada registro; ayudantes `aPeso` y `aCentavo` únicos en `calc.js`. |
| Complejidad (horas) | 12-18 h |
| Verificación de la corrección | `curl /medico` pesa menos de 100 KB y no contiene `PROD_RAW`; cada registro nuevo tiene `ts_srv`. |
| Estado vs auditoría anterior | Sigue (ARQ-16, ARQ-17, ARQ-18). Relacionado: DAT2-15, INT2-19. |

### ARQ2-17 — La facturación electrónica todavía no tiene dónde apoyarse

| Campo | Valor |
|---|---|
| Identificador | ARQ2-17 |
| Agente | 3 · Arquitecto de software |
| Módulo | Arquitectura general · integraciones futuras |
| Tipo | Funcionalidad pendiente |
| Gravedad | P2 medio |
| Probabilidad | Alta (es el próximo pedido previsible) |
| Descripción | Facturar (emitir comprobantes con validez fiscal ante ARCA, directo o a través de Xubio) exige cuatro cosas que la arquitectura actual no da: (1) un **importe que el servidor pueda sostener** (hoy lo calcula cada celular: ARQ2-01); (2) **numeración y estados en el servidor**, con garantía de "una sola vez" (el envío de compras a Xubio ya mostró el problema: INT2-01); (3) **identidad fiscal estable** del receptor (médico con CUIT e id propio, no un nombre escrito: ARQ2-10); (4) **una sola versión de las reglas** en todos los celulares (ARQ2-03) y un lugar para ensayar sin emitir de verdad (ARQ2-04). Un comprobante fiscal no se anula con un `update`: se corrige con nota de crédito. Montar eso sobre el estado actual llevaría los defectos de la app a ARCA. |
| Evidencia concreta (salida real) | Las de ARQ2-01 a ARQ2-05 y ARQ2-10. `grep -ci "cae\b\|wsfe" server.js xubio.js` → 1 y 0 (la única coincidencia es un texto de la lectura de facturas de compra): no hay código de emisión; lo único fiscal son los campos de las facturas **de compra**. |
| Archivo y ubicación | — (falta) |
| Pasos para reproducir | — |
| Resultado esperado | Ver sección "Qué hacer antes de sumar facturación". |
| Resultado observado | Existe el molde de Xubio para compras, con los defectos señalados por Integraciones. |
| Impacto operativo | Si se construye ahora: comprobantes con importes que el servidor no puede justificar y riesgo de duplicados. |
| Impacto económico | Notas de crédito, rectificativas y exposición fiscal. |
| Solución propuesta | No empezar facturación hasta cumplir los 5 puntos de la sección "Qué hacer antes de sumar facturación". Diseño de referencia: INT2-20. |
| Complejidad (horas) | 60-90 h de preparación (suma de los puntos previos), antes de las 40-80 h propias de facturar |
| Verificación de la corrección | Lista de control de la sección citada, con una prueba automática por punto. |
| Estado vs auditoría anterior | Sigue (ARQ-13), parcialmente avanzado. Relacionado: INT2-20. |

## Arquitectura objetivo (realista para una clínica chica en crisis)

No propongo reescribir ni cambiar de tecnología. Node sin framework, Postgres y una página sin compilación **alcanzan** para 20 usuarios y 5 quirófanos. Lo que hay que cambiar es **dónde vive cada cosa**:

| Capa | Hoy | Objetivo |
|---|---|---|
| Identidad | usuario propio **o** clave común | solo usuario propio; privilegios por perfil, nunca por nombre |
| Permisos | dos tablas a mano; el servidor aplica 9 de 22 | un archivo compartido; el servidor aplica todos, tipo por tipo |
| Forma de los datos | formularios de la página + `validar.js` parcial | un esquema por tipo, compartido, en modo rechazar |
| Cálculo de plata | en cada celular | `calc.js` compartido; **el servidor calcula y guarda** cierres, saldos de médicos y arqueos; el celular los muestra |
| Parámetros y catálogo | constantes del código | registros con fecha de vigencia |
| Datos que viajan | toda la base | lo reciente + resúmenes que da el servidor |
| Versiones | cada celular con la que tenga | el servidor informa la versión; el celular se recarga; versión mínima exigible |
| Publicación | push a `main` = producción | rama de ensayo con su base → pruebas en verde → producción; migraciones numeradas |
| Errores | consola del celular y registros de Render | tabla de errores, pantalla para Dirección, alerta de caída |
| Base | una tabla jsonb sin restricciones | la misma tabla **más** índices únicos parciales, tablas maestras con id y, de a poco, tablas propias para lo que tiene plata |

### Ruta por etapas (continúa la del informe anterior; lo hecho queda marcado)

| Etapa | Qué | Estado | Horas |
|---|---|---|---|
| 0 · Urgente | copia local, cola, servidor estable, pruebas | **Hecha** (PR 41-45), salvo un cálculo por cambio y compresión | — |
| 1 · Identidad y permisos | usuarios, permisos de plata, validación, `prev`, número de OC | **Hecha a medias**: falta apagar la clave común, completar permisos (ARQ2-05) y esquema único (ARQ2-08) | 30-45 |
| 1b · Operar con red (nueva) | versión del cliente (ARQ2-03); ensayo y freno de pruebas, migraciones numeradas, apagado ordenado (ARQ2-04); registro de errores (ARQ2-12) | Pendiente | 25-35 |
| 2 · Plata en el servidor | `calc.js` compartido; cierre calculado por el servidor, único por período, con versión de reglas (ARQ2-01, ARQ2-02); parámetros con vigencia (ARQ2-11) | Pendiente (el cierre del PR 52 es el primer paso) | 50-70 |
| 3 · Modelo | índices únicos parciales; tablas maestras de médicos, proveedores y productos con id (ARQ2-10); descarga parcial y compresión (ARQ2-06) | Pendiente | 60-100 |
| 4 · Código | linter, separación de `app.html` y `server.js` por áreas, `medico.html` (ARQ2-09, ARQ2-16) | Pendiente; el linter puede ir ya | 35-55 |
| 5 · Facturación | sobre cierres del servidor, con numeración, estados y conciliación (ARQ2-17, INT2-20) | No empezar antes de 1, 1b y 2 | 40-80 |

## Qué hacer ANTES de sumar facturación

En este orden. Cada punto tiene una prueba que dice "listo".

1. **Apagar la clave común** (después de que cada persona, y al menos dos directores, tengan clave propia). Sin eso, el servidor no sabe quién emite. *Listo cuando*: `/login` sin usuario devuelve error y `escritura_por_tipo.js` da 403 a circ2 fuera de `cx`.
2. **Versión del cliente y recarga automática** (ARQ2-03). Sin eso, dos celulares facturan con reglas distintas. *Listo cuando*: `version.sh` muestra 1 recarga automática.
3. **Ambiente de ensayo, pruebas que frenen la publicación y migraciones numeradas** (ARQ2-04). Facturar necesita un lugar donde probar contra la homologación de ARCA o la cuenta de prueba de Xubio sin tocar la real. *Listo cuando*: un PR con una prueba rota no llega a producción.
4. **El cierre lo calcula y lo guarda el servidor**, uno solo por período, con sus renglones y la versión de reglas; los precios tienen fecha de vigencia (ARQ2-01, ARQ2-02, ARQ2-11). La factura sale del cierre, no de lo que muestre un celular. *Listo cuando*: `dir2.js` y `nav.js regla` dan los resultados esperados.
5. **Identificador propio y datos fiscales del receptor** (médico o sociedad con CUIT, condición frente al IVA) y un **camino único de escritura** en el servidor para las integraciones, con "una sola vez" garantizado por la base (ARQ2-10, ARQ2-13). *Listo cuando*: dos envíos simultáneos de lo mismo producen un solo comprobante (prueba de INT2-01).

Mientras tanto se puede avanzar, sin riesgo, con lo que no emite nada: el padrón de médicos con CUIT, el diseño de estados del comprobante y la conciliación (ver INT2-20).

## Propuesta de nota para la dimensión Arquitectura: 4,5 sobre 10

| Subdimensión | Antes (sobre 10) | Hoy | Justificación |
|---|---|---|---|
| Reparto servidor / navegador | 1,5 | 3,5 | El servidor ya conoce al usuario, filtra y frena la plata por perfil, numera y detecta conflictos. Pero no calcula nada, la clave común sigue sin reglas y 13 de 22 permisos no se aplican (ARQ2-01, ARQ2-05). |
| Modelo de datos | 2,5 | 3,0 | Historial con valor anterior, `create`, padrón de proveedores. Siguen 0 claves, 0 restricciones y vínculos por nombre (ARQ2-10). |
| Escalabilidad | 3,0 | 5,0 | El error grave quedó corregido y probado con 30.058 registros. Sigue bajando todo, sin comprimir, con pedidos superpuestos (ARQ2-06). |
| Mantenibilidad | 2,5 | 4,0 | 135 pruebas y CI son un cambio grande. El archivo único creció 9 % en dos días; sin linter ni módulos (ARQ2-09). |
| Manejo de errores | 3,0 | 4,5 | Avisos de cálculo, rechazos informados, 400 en vez de 500. Sin registro central ni alertas (ARQ2-07, ARQ2-12). |
| Despliegue y versiones (nueva) | — | 3,5 | Hay chequeo de salud y CI. No hay ensayo, ni freno, ni versión del cliente, ni migraciones numeradas (ARQ2-03, ARQ2-04). |
| Simplicidad y costo | 8,0 | 8,0 | Sigue siendo barato, simple y fácil de mejorar de a poco. |
| **Promedio simple** | **3,4** | **4,5** | (3,5 + 3,0 + 5,0 + 4,0 + 4,5 + 3,5 + 8,0) / 7 = 4,5 |

Para el Índice de Confiabilidad (esta dimensión vale 10 puntos) propongo **4,5 puntos de 10**. Si se pondera más el reparto servidor/navegador y el despliegue, que son los que condicionan la facturación, la nota baja a 4. Subiría a 6 con las etapas 1 y 1b completas (unas 60-80 horas) y a 7,5 con el cierre calculado en el servidor.

## Recomendaciones (orden de prioridad)

1. **Esta semana, casi sin costo** (unas 12 horas): freno de pruebas antes de publicar y protección de `main` (ARQ2-04, punto 1); versión del cliente con recarga (ARQ2-03); regla provisoria para `cierre` y corrección de la regla de `aj` (ARQ2-01, ARQ2-08); candado en `pull()` y compresión (ARQ2-06).
2. **No tocar constantes de precio del código** hasta resolver ARQ2-02: cada cambio genera ajustes sobre semanas cerradas. Si hay que actualizar `T_EXC` antes, hacerlo con las semanas afectadas reabiertas a conciencia y revisando la lista de ajustes.
3. **Apagar la clave común** con el procedimiento que recomiende Seguridad (SEC2-01, SEC2-02) y pasar los 21 `S.user==="Juan"` a perfil.
4. **Un archivo de permisos y un archivo de esquemas compartidos** entre página y servidor (ARQ2-05, ARQ2-08): elimina la clase de error "dos copias que se separan".
5. **Cierre en el servidor con `calc.js` compartido** (ARQ2-01): es el paso que más sube la confiabilidad de la plata y la base de la facturación.
6. **Ambiente de ensayo** antes de cualquier integración que emita algo hacia afuera.
7. **Linter en CI** ya (4 horas): evita otra `provDe`.
8. **No sumar funciones grandes** (facturación, más módulos de caja) hasta completar las etapas 1 y 1b.

## Visto al pasar (para la revisión cruzada)

| Tema | Para quién | Qué vi |
|---|---|---|
| Cierres duplicados y con totales sin sentido aceptados por el servidor | Datos (DAT2-09), Financiera | `cierre_malo.txt`: tres ajustes para el mismo médico y semana, uno de $ 1.003.468.999,00. |
| Envío a Xubio sin permiso por perfil y autor tomado del navegador | Integraciones (INT2-02), Seguridad (SEC2-06) | `xubio_permisos.txt`; `server.js:576, 591`. |
| "Otra circulante" guarda ingresos, ajustes, mínimos y marcas del libro | Seguridad (SEC2-03), Stock | `escritura_por_tipo.txt`, columna circ2. |
| Regla de validación de `aj` pide `cant` y la app guarda `delta` | Stock (ya informado), Datos | `validar.js:18`. |
| La cola de pendientes no revisa si pudo guardarse en el celular | Datos (DAT2-18) | `shim.js:107, 133, 151`: `put(LS_PEND, pend)` sin mirar el resultado. |
| `/api/backup` no incluye usuarios, historial, archivos ni Treelan | Datos (DAT2-14), Seguridad (SEC2-14) | `server.js:720-727`. |
| Cualquier perfil con la clave de Dirección (incluso circ2) baja el backup y genera códigos de médicos | Seguridad (SEC2-04) | `endpoints.txt`, columna "circ2+Dirección". |
| Un segundo director con otro nombre no ve Dirección ni Usuarios | Funcional, Seguridad (continuidad si Juan no está) | `dir2_y_cierre.txt`. |
| Después de un despliegue, celulares con reglas de cobro distintas | Financiera, Rentabilidad | `version_cliente.txt`. |
| Disco de 1 GB compartido entre datos, historial con copia anterior y fotos | Datos (DAT2-16), Seguridad (SEC2-15) | `render.yaml:37`, `server.js:252`. |
