# Auditoría UX/UI · Farmacia de Quirófano · segunda auditoría (agente 7 · UX/UI) · 2026-12-14

## Resumen para directores

- La app **se ve prolija y es coherente**: fondo blanco, un solo azul, letra legible, botones grandes y nada se sale de la pantalla en celular, tablet ni PC (58 pantallas medidas en cada tamaño). El contraste del texto pasa la norma en todas las pantallas medidas.
- Las **tareas de quirófano siguen siendo rápidas**: entregar un canasto 9 toques, cargar lo usado 3, cerrar con devolución 3, recibir una orden 5, cargar una factura 6, registrar un pago 3, cerrar la semana 6.
- De los 14 problemas de UX de la auditoría anterior, **2 quedaron corregidos** (las circulantes ya no ven sueldos ni caja; ya no aparece el renglón "?"), **2 a medias** y **9 siguen igual**; 1 no lo pude volver a probar.
- Las **pantallas nuevas funcionan, pero entraron con poco cuidado de uso**. Lo más serio:
  1. **Apagar la clave del equipo** no avisa quién se queda sin poder entrar. Con dos usuarios sin clave personal, un doble toque la apagó y el propio director quedó en la pantalla de ingreso en menos de 2 segundos.
  2. Cuando el servidor **rechaza un registro** (falta de permiso o choque con otro celular), el aviso se cierra con un toque, **el registro se sigue viendo en la lista como si estuviera guardado** y no hay ninguna pantalla para ver "lo que no se guardó".
  3. Las **confirmaciones** ("tocá de nuevo") son un cartel que dura 2,6 segundos, con textos de hasta 144 letras, dibujado como un **círculo que corta el texto**. El botón queda "armado" sin límite: 10 segundos después, sin ningún aviso a la vista, el segundo toque guardó una factura repetida.
  4. Al **recibir una orden**, el precio por renglón no muestra "Se guarda: $ …" como el resto de la app, mezcla "con IVA" y "sin IVA" en el mismo renglón y aceptó sin preguntar un precio 150 veces mayor que el de la orden.
  5. Sin wifi, al reabrir la app queda **"Conectando…" para siempre** (75 segundos medidos), sin decir "Sin conexión".
- "Recepción" **no existe como perfil** en la app. Hay siete: Paula, Johana, Brenda, Otra circulante, Agustina Piccoli, Juan y Directores (solo ver), más los médicos por el portal.
- **Nota propuesta: 3,2 sobre 5** (64/100; antes 63/100). Lo ganado por corregir la exposición de sueldos se compensa con los problemas de las pantallas nuevas.

## Alcance y método

**Entorno:** copia local en `127.0.0.1:4107`, base nueva `a2_ux`, clave común `prueba`, Dirección `dir`. No se hizo ningún pedido a producción ni se tocó código fuera de `AUDITORIA/`. El servidor quedó apagado al terminar.

**Datos sintéticos** (`scripts/ux/seed.js`, con las funciones de la propia app): 220 ingresos con lote y vencimiento, 110 cirugías ("Dr. Prueba A…K", "Paciente Prueba 001…110"), 35 faltantes, 10 órdenes, 45 facturas, 170 salidas y 30 entradas de caja, 60 cobros y 25 cargos a médicos, 3 arqueos, 1 pase, planilla de 16 sueldos y 4 fichas de médico (`evidencias/ux/seed.txt`).

**Capturas:** Playwright + Chromium, en celular 390×844 táctil, tablet 820×1180 táctil y PC 1440×900. Recorrido `tour.js` de 58 pantallas por tamaño y por perfil (212 capturas, que quedaron en `/tmp/a2ux/shots`; en el repo hay solo 8). Miré una por una unas 35 capturas: todas las de celular de las pantallas nuevas y de los flujos, y las pantallas clave en tablet y PC.

**Medidas automáticas por pantalla** (`lib.js › audit`, `fg_extra.js`): alto y desborde horizontal, zonas táctiles de menos de 44 y 48 px, separación entre zonas táctiles vecinas, campos sin etiqueta, letra de campos menor a 16 px, botones primarios, y **contraste** de cada texto contra su fondo (fórmula WCAG, la norma internacional de accesibilidad).

**Flujos ejecutados** (salidas en `evidencias/ux/*.txt`): ingreso con usuario y clave (`fa_login`), Usuarios y permisos (`fb_usuarios`, `fg_extra apagar|doble`), cirugía completa (`fc_cirugia`), factura, factura repetida, factura en dólares, nota de crédito, pago mayor, médico parecido (`fd_admin`), recibir orden con precio y cierre de semana (`fe_recibir_liq`, `fg_extra precio`), sin conexión y avisos de la cola (`ff_cola`, `fg_extra rechazo`, `fh_previos`), portal del médico (`fg_extra portal`).

**Cómo cuento los toques:** igual que en la auditoría anterior. Tocar = 1, escribir en un campo = 1, un desplegable = 2. Se parte del Inicio con el usuario ya elegido.

Cada hallazgo dice si fue **comprobado** (flujo ejecutado) o **inferido** (lectura de código).

## Cobertura: qué se auditó y qué no

**Auditado:** pantalla de ingreso; Inicio de los 6 perfiles; Cirugía (entregar, cargar, cerrar); Stock; Compras (lista, órdenes, recepción, facturas); Caja (9 pestañas, con detalle en Saldos y arqueo y Pagar facturas); Más › Usuarios y permisos, Proveedores, Liquidación (cierre y reapertura), Cuenta del médico, Control; Dirección (9 pestañas, solo vista); portal `/medico`; modo sin conexión; avisos de rechazo 403 y 409.

**No auditado o solo por encima:**
- **Control › Costos para revisar:** con los datos sembrados el bloque no aparece (solo sale si hay productos en uso con costo $ 0 o de más de 2 meses). Lo evalué leyendo el código, no en pantalla.
- **Ajustes después del cierre de semana:** cerré y vi la pantalla cerrada; no generé un ajuste real ni lo vi en la semana siguiente.
- **Conciliación de fin de mes:** vi la pantalla y su formulario; no completé una conciliación.
- **Cheques por acreditar:** vi el bloque y las leyendas; no cargué un cheque nuevo ni lo acredité.
- Enviar a Xubio (sin claves en el entorno), lectura de facturas con QR o con IA, mail y PDF de liquidación, Importar Excel (lo probó QA), Sueldos en detalle.
- Lector de pantalla real (VoiceOver/TalkBack), iPhone y Android reales, y pruebas con el personal. Los tiempos son toques contados, no minutos de personas.
- Los campos de fecha salen en inglés ("12/13/2026", "December 2026") por el Chromium de prueba. En un celular argentino salen en español. No es un hallazgo.

## Estado de los hallazgos de la auditoría anterior

| ID anterior | Tema | Estado | Evidencia en una línea |
|---|---|---|---|
| UX-01 | Circulantes y jefa ven sueldos y caja | **CORREGIDO** | Brenda, Inicio y Movimientos: 0 "neto $", 0 pagos de médico, 0 salidas. Con usuario propio el servidor solo le manda `ped, ing, cx, oc` (`h_previos.txt`). Resto: el filtro "Tipo" de Movimientos todavía le ofrece "Planilla de sueldos" y "Arqueos" (lista vacía) |
| UX-02 | Importar Excel acepta datos malos | **SIGUE** (no lo repetí yo) | El informe funcional de esta auditoría cargó una fecha "32/13/2026" por el importador. `impFecha` (app.html:2351) sigue sin validar día y mes |
| UX-03 | Pagar facturas: botón lejos, nada cambia al marcar | **SIGUE** | Marqué 1 de 47: no aparece barra fija, página de 5.854 px (`07-cel-pagar-facturas-marcada.png`, `h_previos.txt`) |
| UX-04 | Caja: 9 pestañas, dos meses en la misma pantalla | **SIGUE** | 9 pestañas en 5 renglones; en Sueldos, un mes en y=586 (2026-11) y otro en y=2.177 (2026-12) |
| UX-05 | Sueldos: un botón por persona, salto sin foco | **NO VERIFICADO** | No repetí el flujo de pago de sueldos |
| UX-06 | Stock para el balance sin paginar | **SIGUE** | 24.281 px en celular, 11.742 px en PC (`tour-cel.txt`, `tour-pc.txt`) |
| UX-07 | Factura: formulario debajo del saldo por proveedor | **SIGUE (peor)** | El formulario empieza en y=1.267 px (antes 1.123) (`fd_admin.txt`) |
| UX-08 | Portal del médico sin "vencido" ni "cómo pagar" | **SIGUE** | "¿dice vencido? false · ¿cómo pagar / CBU / alias? false"; campo de código sin etiqueta; 6.427 px (`g_portal.txt`) |
| UX-09 | Inicio por perfil incompleto | **PARCIAL** | Agustina ahora abre con Saldos, vencidos de médicos y proveedores. Paula y Juan siguen con "Entregar un canasto" como botón principal |
| UX-10 | Listas sin paginar | **SIGUE** | Vencimientos 18.084 px, Compras de Brenda 12.211 px con 10 botones primarios, Stock mínimo 10.611 px con 74 zonas de 23 px, Movimientos sin buscador de texto y 25 tipos |
| UX-11 | Renglón "?" en Últimos registros | **CORREGIDO** (en lo visto) | 0 renglones "?" en Inicio y Movimientos de Brenda con 4 fichas sembradas. No lo miré como Agustina |
| UX-12 | Accesibilidad residual | **SIGUE** | Chip de usuario 40 px en las 58 pantallas; buscador de Stock y código del portal sin etiqueta; Enter no entra en Dirección; "Conectando…" sin fin |
| UX-13 | Sistema de diseño desordenado | **PARCIAL** | Estilos en línea 119 → 103 (mejor); notas de ayuda 204 → 227 (peor); archivo 431 → 469 KB; desplegables cortados siguen ("Semana (lunes", "semana del 07", "Módulo oftalm", "Circulante: sol") |
| UX-14 | Otra circulante: texto largo y lista mezclada | **SIGUE** | Mismo párrafo de 5 renglones; "Abiertas (8)" mezcla "Canasto entregado" con "Falta cerrar" (`fc_cirugia.txt`) |

**Totales:** 2 corregidos, 2 parciales, 9 siguen, 1 no verificado.

### Recomendaciones generales anteriores: qué se hizo

| Recomendación | Estado | Medida |
|---|---|---|
| Fondo blanco, sin modo oscuro | **Hecho** | `color-scheme:light`; todas las capturas en blanco |
| Un botón primario azul por pantalla | **Casi** | 0 o 1 en 55 de 58 pantallas. Excepciones: Compras › Lista (10 "Armar orden…"), Saldos y arqueo (2), Compras de Paula (2) |
| Zonas táctiles de 48 px | **Casi** | Botones y campos 48–52 px. Excepciones: chip de usuario 40 px (todas las pantallas), "Salir" del portal 40 px, casillas 24 px, nombres de Stock mínimo 23 px |
| 12 px entre botones | **No hecho** | 8 px entre "Clave nueva" y "Desactivar"; 4 px entre las pestañas de la barra de abajo; 8 a 21 pares de zonas a menos de 12 px por pantalla (`g_toques.txt`) |
| Barra fija con la acción principal | **Solo en Cirugía** | No se llevó a Pagar facturas ni a Recepción |
| Inicio por rol | **A medias** | Bien para Agustina y Brenda; Paula y Juan no |

### Toques por tarea frecuente (celular 390×844)

| Tarea (perfil) | 12/12 | Hoy | Comentario |
|---|---|---|---|
| Entregar un canasto con kit y 2 productos (Brenda) | 9 | **9** | Igual. Quirófano y cirujano frecuentes como botones |
| Cargar lo usado (Otra circulante) | 3 | **3** | Botón fijo abajo |
| Cerrar con devolución (Brenda) | 3 | **3** | Devolución precargada ("0,1,0") |
| Recibir una orden completa, con 1 precio (Brenda) | — | **5** | Entró sin lote ni vencimiento y sin revisar el precio (UX2-04) |
| Cargar una factura a mano (Agustina) | 6 | **6** | Más un desplazamiento de 1.267 px hasta el formulario |
| Registrar el pago de una factura | — | **3** | Abrir, monto, Registrar. El monto no viene precargado con lo que falta |
| Cerrar la semana de liquidación | — | **6** | Más › Liquidación › semana (2) › Cerrar › Cerrar de nuevo |
| Llegar a la lista de usuarios y claves (Juan) | — | **9** | Desvío obligado por Más › Dirección (UX2-06) |

## Evaluación por tipo de usuario

- **Farmacia (Brenda, Johana).** Es el perfil mejor resuelto. Inicio con "Entregar un canasto", "Cirugías · 8 abiertas" y "Recibir mercadería". Problemas: la recepción con precio (UX2-04), Compras › Lista de 12.211 px, Vencimientos de 18.084 px, y dos números distintos para "bajo el mínimo" en el mismo Inicio (22 y 7).
- **Quirófano (Otra circulante).** Una sola pantalla, 3 toques para cargar. Sigue el párrafo largo de explicación y la lista mezclada con cirugías que no le tocan (UX-14).
- **Coordinación (Paula).** Su Inicio es el de una circulante. No tiene arriba "órdenes para autorizar" ni "diferencias para revisar". Control de stock es claro, pero "Costos para revisar" es solo texto.
- **Administración (Agustina).** El Inicio mejoró mucho: saldos de las tres cuentas, vencidos de médicos y saldo con proveedores. Caja sigue con 9 pestañas y el formulario de factura sigue lejos. Las confirmaciones en cartel fugaz le pegan sobre todo a ella (facturas repetidas, pagos mayores, cierre de semana).
- **Dirección (Juan).** Su Inicio abre con "Entregar un canasto" (no es su tarea) y recién después los saldos. Dirección tiene 9 pestañas y un aviso claro "Cálculo incompleto · faltan 6 datos" con el semáforo gris: eso está bien resuelto. Usuarios y permisos lo obliga a un desvío.
- **Directores de solo lectura.** Abren directo en Caja (3.960 px). No tienen un resumen de una pantalla con los tres saldos, como sí tiene Agustina.
- **Médicos (portal `/medico`).** Ingreso simple con un código. La cuenta muestra saldo y último pago, pero no separa lo vencido ni dice cómo pagar; 6.427 px de largo.
- **Recepción.** No existe como perfil ni como pantalla. Si la recepción de la clínica tiene que cargar algo (por ejemplo cobros), hoy tendría que usar el usuario de otra persona.

## Hallazgos actuales

### UX2-01 — Apagar la clave del equipo no avisa quién queda afuera, y un doble toque la apaga

| Campo | Valor |
|---|---|
| Identificador | UX2-01 |
| Agente | 7 · UX/UI |
| Módulo | Más › Usuarios y permisos |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media (se hace una sola vez, pero es justo el paso que activa las protecciones nuevas) |
| Descripción | El botón rojo "Apagar la clave del equipo" está debajo de la lista de usuarios. La pantalla muestra "sin clave" al lado de cada persona, pero el botón no lo tiene en cuenta: no lista quiénes quedan sin poder entrar ni lo impide. La confirmación es un cartel que dura 2,6 segundos. Quien lo aprieta estando adentro con la clave del equipo (el caso normal del director el primer día) queda afuera en el acto. Para volver a prenderla hay que estar adentro, así que si nadie tiene clave personal no hay vuelta atrás desde la app. |
| Evidencia concreta (salida real) | `g_apagar.txt`: "usuarios sin clave a la vista: 2 · DOBLE TOQUE en Apagar la clave del equipo → botón ahora: (no está) · Juan (que entró con la clave del equipo) 8 s después: url /login · entrar con la clave del equipo ahora → 401 · mensaje: Escribí tu usuario y tu clave." Captura `02-cel-usuarios-apagar-clave.png` (cartel redondo que tapa la lista y corta el texto) |
| Archivo y ubicación | public/app.html:1712 (`clave-comun` con `confirmar`), :482 (`confirmar` sin espera mínima), :496 (`vUsers`) |
| Pasos para reproducir | 1) Entrar con la clave del equipo como Juan. 2) Más › Dirección (clave). 3) Más › Usuarios y permisos. 4) Agregar un usuario sin generarle clave. 5) Tocar dos veces seguidas "Apagar la clave del equipo" |
| Resultado esperado | Una hoja de confirmación fija: "Estas 2 personas todavía no tienen clave y no van a poder entrar: … Generales la clave primero". Botón deshabilitado si quien lo aprieta entró con la clave del equipo o si no hay al menos un usuario de Dirección con clave |
| Resultado observado | Se apaga con dos toques en menos de 2 segundos, sin lista ni advertencia, y el director queda en la pantalla de ingreso |
| Impacto operativo | Un lunes a la mañana nadie puede cargar cirugías hasta que alguien con acceso al servidor lo arregle. Otro agente comprobó el caso extremo (sin ninguna clave personal quedan todos afuera) |
| Impacto económico | Indirecto: horas de quirófano sin registro, que después se cargan de memoria |
| Solución propuesta | Reemplazar el "tocá de nuevo" por una hoja (`openSheet`) con la lista de usuarios activos sin clave, casilla "Entiendo que la clave del equipo deja de servir" y botón rojo que se habilita 2 segundos después. Bloquear si `FQ_YO` es nulo (sesión con clave común). El servidor debería rechazar el apagado si no hay un usuario `dir` con clave |
| Complejidad (horas) | 3–4 h |
| Verificación de la corrección | Repetir `fg_extra.js apagar`: con usuarios sin clave el botón no apaga y muestra los nombres; con todos con clave pide la confirmación en hoja |
| Estado vs auditoría anterior | Nuevo (pantalla de los PR 41–53) |

Boceto de la hoja propuesta:

```
┌──────────────────────────────────────────┐
│ Apagar la clave del equipo            ✕  │
│                                          │
│ ⚠ 2 personas todavía no tienen clave     │
│   y no van a poder entrar:               │
│   · Otra circulante   [Generar clave]    │
│   · Paula             [Generar clave]    │
│                                          │
│ Vos entraste con la clave del equipo:    │
│ primero salí y entrá con tu usuario.     │
│                                          │
│ [ Cancelar ]        [ Apagar (bloqueado)]│
└──────────────────────────────────────────┘
```

### UX2-02 — Un registro rechazado se sigue viendo como guardado y no hay dónde ver "lo que no se guardó"

| Campo | Valor |
|---|---|
| Identificador | UX2-02 |
| Agente | 7 · UX/UI |
| Módulo | Cola de envío y avisos (banda de arriba), todas las pantallas |
| Tipo | Error comprobado |
| Gravedad | P1 alto |
| Probabilidad | Media hoy; alta cuando se apague la clave del equipo (empiezan a regir los permisos y los choques entre celulares) |
| Descripción | Cuando el servidor rechaza un registro (403 = sin permiso; 409 = otra persona lo cambió antes), aparece una banda roja "1 registro(s) no se pudieron guardar · tocá para ver". Un toque la abre y otro la cierra para siempre. Después: (a) el registro rechazado **sigue en la lista de la app** como uno más, hasta que se recarga la página; (b) no hay ninguna pantalla ni botón para volver a ver qué no se guardó; (c) arriba sigue diciendo "● En línea · todo guardado" al mismo tiempo que la banda roja; (d) en el choque 409 el texto es "un registro (otra persona lo cambió antes: revisalo)", sin decir cuál; (e) siempre dice "avisale a Juan". |
| Evidencia concreta (salida real) | `g_rechazo.txt`: "tras el rechazo 403: ¿se ve en la app? true · aviso cerrado: ¿se sigue viendo? true · ¿hay alguna pantalla o botón que liste lo no guardado? false · 6 s después: true · tras recargar: ¿se ve? false · barra: null". `ff_cola.txt`: modo "● En línea · todo guardado" con barra "1 registro(s) no se pudieron guardar"; 409: "No se guardó: un registro (otra persona lo cambió antes: revisalo)". Captura `05-cel-cola-rechazo.png` |
| Archivo y ubicación | public/shim.js:187–195 (texto de estado y banda), clave local `fqs_rech`; public/app.html (no hay vista de rechazados) |
| Pasos para reproducir | 1) Apagar la clave común o entrar con usuario propio de circulante. 2) Provocar un rechazo (dos celulares cambian la misma cirugía con segundos de diferencia). 3) Tocar la banda roja dos veces. 4) Mirar la lista sin recargar |
| Resultado esperado | El registro rechazado sale de la lista (o queda marcado en rojo "No guardado"). Queda una entrada "No se guardaron (1)" en Más, con el detalle (qué era, de quién, cuándo, por qué) y dos botones: "Cargar de nuevo" y "Descartar". El estado de arriba no dice "todo guardado" mientras haya rechazados |
| Resultado observado | Lo descrito: registro fantasma visible y aviso que desaparece sin dejar rastro |
| Impacto operativo | La circulante cree que cargó el consumo (lo ve en la lista) y no lo vuelve a cargar. Al otro día no está |
| Impacto económico | Medio: consumos o devoluciones que no llegan a la liquidación del médico |
| Solución propuesta | 1) Al recibir el rechazo, quitar el documento de `S.mov` o marcarlo `_rech`. 2) No vaciar `fqs_rech` al cerrar la banda: guardar con fecha y mostrar en "Más › No se guardaron". 3) Texto del 409 con el tipo y el nombre ("la cirugía de Paciente X"). 4) "● Hay 1 sin guardar" en lugar de "todo guardado" |
| Complejidad (horas) | 6–8 h |
| Verificación de la corrección | Repetir `fg_extra.js rechazo`: "¿se sigue viendo?" = false o marcado; existe la pantalla con el registro |
| Estado vs auditoría anterior | Nuevo (la cola que aparta registros es de los PR 41–53). El aviso en sí corrige el P05 de la auditoría del 11/12 |

### UX2-03 — Las confirmaciones son un cartel de 2,6 segundos que corta el texto, y el botón queda armado sin límite

| Campo | Valor |
|---|---|
| Identificador | UX2-03 |
| Agente | 7 · UX/UI |
| Módulo | Global: factura repetida, pago mayor, cierre de semana, clave nueva, desactivar usuario, médico parecido |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta (cada confirmación) |
| Descripción | Tres problemas juntos. **(1)** El cartel (`#toast`) tiene bordes de píldora (`border-radius:999px`); con textos largos se dibuja como un círculo de unos 195 px que **corta las letras de los costados** y tapa el título y los campos. **(2)** Dura 2,6 segundos para cualquier largo de texto (112 a 144 letras necesitan 7 a 9 segundos de lectura). **(3)** Después del primer toque no queda nada escrito en la pantalla y la confirmación queda armada sin límite: en factura repetida, pago mayor y cierre de semana el botón ni siquiera cambia de texto. Diez segundos después, un toque en "Guardar factura" guardó la repetida sin ningún aviso a la vista. El informe funcional (QA2-03) comprobó además que un doble toque rápido saltea estas confirmaciones. |
| Evidencia concreta (salida real) | `fd_admin.txt`: "REPETIDA 1er toque: Ya hay una factura 00003-00004567 de Dnfarma… largo 112 caracteres · ¿queda algo escrito en pantalla además del toast? false · a los 9,5 s toast: null · 2° toque 10 s después (ya sin aviso a la vista): Factura guardada. | facturas de más: 1". `fe_recibir_liq.txt`: "CIERRE 1er toque: Vas a cerrar la semana… Ojo: 6 para revisar… largo 144 · botón tras 1er toque: Cerrar la semana · ¿mensaje fijo en pantalla? false". Pago: "a los 9 s: null · botón dice: Registrar pago". Captura `03-cel-cierre-semana-aviso-cortado.png` (se lee "as a cerrar la seman") |
| Archivo y ubicación | public/app.html:122 (`#toast`, `border-radius:999px`), :482 (`confirmar` y `toast(t,ms)` con 2.600 ms), :2047 (factura repetida), :2055 (pago mayor), :1972 (cierre de semana) |
| Pasos para reproducir | Agustina › Compras › cargar dos veces la misma factura; o Más › Liquidación › Cerrar la semana |
| Resultado esperado | La pregunta queda fija en la pantalla, al lado del botón, hasta que la persona decide. Dos botones distintos: "Sí, guardar igual" y "Cancelar". Si no se responde en 10 segundos, se desarma |
| Resultado observado | Cartel redondo, cortado, que se va en 2,6 s; botón igual que antes; segundo toque tardío o doble toque ejecuta |
| Impacto operativo | La persona apurada no llega a leer y toca de nuevo "porque no anduvo" |
| Impacto económico | Medio: facturas duplicadas, pagos de más, semanas cerradas con "6 para revisar" sin revisar |
| Solución propuesta | 1) `#toast{border-radius:14px}` y duración según el largo (`Math.max(2600, 60*t.length)`). 2) Para confirmar, un bloque fijo `.banner.warn` insertado sobre el botón, con el texto y dos botones; desarmar a los 10 s o al cambiar cualquier campo. 3) Ignorar el segundo toque si llega a menos de 800 ms del primero. No cambia datos ni permisos |
| Complejidad (horas) | 5–6 h (una función común y 8–10 lugares de uso) |
| Verificación de la corrección | Repetir `fd_admin.js` y `fe_recibir_liq.js`: "¿mensaje fijo en pantalla?" = true; segundo toque 10 s después vuelve a preguntar; captura sin texto cortado |
| Estado vs auditoría anterior | Nuevo en esta forma. Relacionado con P13 anterior (errores solo en un cartel) y con QA2-03 de esta auditoría |

Boceto de la confirmación fija:

```
┌──────────────────────────────────────────┐
│ ⚠ Ya hay una factura 0003-00004567 de    │
│   Dnfarma ($ 1.250.000,50 · 13/12/26).   │
│                                          │
│ [ Es la misma: no guardar ]              │
│ [ Es otra factura: guardar igual ]       │
└──────────────────────────────────────────┘
```

### UX2-04 — Recibir una orden: el precio por renglón no se confirma, mezcla "con IVA" y "sin IVA" y acepta cualquier valor

| Campo | Valor |
|---|---|
| Identificador | UX2-04 |
| Agente | 7 · UX/UI |
| Módulo | Compras › Recibir mercadería (hoja de la orden) |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta (lo carga una circulante, apurada, con el remito en la mano) |
| Descripción | Cada renglón tiene un campo nuevo "Precio de la factura, sin IVA (si no lo sabés, dejalo vacío)". **(1)** Es el único campo de plata de la app que no muestra "Se guarda: $ …" mientras se escribe. **(2)** Dos líneas más arriba el mismo renglón dice "$ 1.549 c/u **con IVA**" y el ejemplo gris del campo dice "orden: $ 1.280" (sin IVA): dos precios distintos del mismo producto, con y sin IVA, a 60 px uno del otro. **(3)** Escribí 150.000 en un producto cuya orden decía $ 997 y entró sin preguntar. **(4)** "Llegó todo lo pedido" + "Registrar recepción" ingresó todo sin lote ni vencimiento y sin aviso. **(5)** La circulante de farmacia no suele tener la factura: el campo le pide un dato de administración. |
| Evidencia concreta (salida real) | `g_precio.txt`: "placeholder precio: orden: $ 997 · lectura en vivo al escribir 150.000: Precio de la factura, sin IVA (si no lo sabés, dejalo vacío) [sin 'Se guarda'] · precio ~100 veces mayor que la orden, 1er toque → 5 producto(s) ingresados al stock." `fe_recibir_liq.txt`: "Pedido 3 · recibido 0 · $ 1.549 c/u con IVA" y campo "orden: $ 1.280"; "1er Registrar → 2 producto(s) ingresados al stock" con lote y vencimiento vacíos. Captura `04-cel-recibir-precio-renglon.png` |
| Archivo y ubicación | public/app.html:1626 (campo `rc-p-`), manejador `ocrec` |
| Pasos para reproducir | Brenda › Inicio › Recibir mercadería › abrir una orden pedida › "Llegó todo lo pedido" › escribir 150.000 en el precio del primer renglón › Registrar recepción |
| Resultado esperado | "Se guarda: $ 150.000 sin IVA" debajo del campo. Si difiere más de un 30 % del precio de la orden: confirmación fija "La orden decía $ 997. ¿Está bien $ 150.000?". Un solo criterio de IVA en el renglón. Aviso si un medicamento entra sin lote o sin vencimiento |
| Resultado observado | Entra cualquier número sin lectura ni pregunta |
| Impacto operativo | Un cero de más o un precio con IVA cargado como sin IVA cambia el costo del insumo sin que nadie lo vea |
| Impacto económico | Medio a alto: el costo alimenta lo que se cobra al médico fuera del módulo (costo + 26 %) y la valorización del stock. El alcance exacto en plata lo tiene que confirmar el agente de stock/finanzas |
| Solución propuesta | Reusar `mh()` (app.html:1667) para la lectura en vivo; comparar con el precio de la orden y pedir confirmación fija; mostrar en el renglón solo "sin IVA" (o los dos con su rótulo, juntos); plegar los precios bajo "Tengo la factura: cargar precios" para que la circulante no los vea si no los necesita |
| Complejidad (horas) | 3–4 h |
| Verificación de la corrección | Repetir `fg_extra.js precio`: aparece "Se guarda" y el primer toque con 150.000 pregunta |
| Estado vs auditoría anterior | Nuevo (precio por renglón de los PR 41–53) |

### UX2-05 — Sin wifi, al reabrir la app queda "Conectando…" para siempre

| Campo | Valor |
|---|---|
| Identificador | UX2-05 |
| Agente | 7 · UX/UI |
| Módulo | Estado de conexión (cabecera), modo sin conexión |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Alta (wifi inestable y celular propio: es el caso típico del quirófano) |
| Descripción | Con la app abierta, cortar el wifi se informa bien: banda ámbar "Sin conexión · mostrando lo último que se vio" y "1 registro(s) guardados en este celular. Se envían solos al volver el wifi". Pero si la app **se abre o se recarga sin wifi**, la cabecera queda en "Conectando…" sin banda, sin límite de tiempo y sin decir que lo que se ve puede estar viejo. Además, la primera vez que se usa un celular la app no abre sin red: hace falta haberla abierto dos veces con wifi. |
| Evidencia concreta (salida real) | `h_previos.txt`: "sin red, a los 3 s de recargar: {modo: Conectando…, barra: null}", igual a los 15, 40 y 75 s. `ff_cola.txt`: "RECARGA SIN WIFI (app abierta una sola vez) FALLA: net::ERR_FAILED"; tras la segunda carga, "tras recargar sin wifi: Conectando… · ¿la cirugía sigue en la lista? true" |
| Archivo y ubicación | public/shim.js:187 (`!synced && !pend.length ? "Conectando…"`) |
| Pasos para reproducir | Abrir la app con wifi dos veces › modo avión › recargar › esperar 1 minuto |
| Resultado esperado | A los 8–10 segundos sin respuesta: "Sin conexión · mostrando lo guardado en este celular (de las 10:42)" con la misma banda ámbar |
| Resultado observado | "Conectando…" indefinido; la persona no sabe si esperar o seguir |
| Impacto operativo | Dudas y recargas repetidas en medio de una cirugía; riesgo de trabajar sobre datos viejos sin saberlo |
| Impacto económico | Bajo |
| Solución propuesta | Si `navigator.onLine===false` o falla el primer pedido, pasar a "Sin conexión" con la hora de la última copia. Mostrar la banda igual que cuando se corta con la app abierta |
| Complejidad (horas) | 1–2 h |
| Verificación de la corrección | Repetir `fh_previos.js`: a los 15 s el modo dice "Sin conexión…" |
| Estado vs auditoría anterior | Sigue (UX-12 punto 6 y nota de P14) |

### UX2-06 — Usuarios y permisos e ingreso: desvío de 9 toques, clave sin "copiar", lista repetida y campos sin etiqueta

| Campo | Valor |
|---|---|
| Identificador | UX2-06 |
| Agente | 7 · UX/UI |
| Módulo | Pantalla de ingreso; Más › Usuarios y permisos |
| Tipo | Recomendación de mejora |
| Gravedad | P2 medio |
| Probabilidad | Alta durante el alta de las claves personales |
| Descripción | **Ingreso.** Se ve limpio (`01-cel-login.png`). Acepta el usuario en minúsculas y con un espacio de más, y la clave en minúsculas: bien pensado para gente apurada. Problemas: los dos campos no tienen etiqueta, solo el texto gris que desaparece al escribir; no hay "mostrar clave" (claves de 10 letras y números con guion, en un teclado de celular); el error es siempre "Usuario o clave incorrectos", incluso si se puso el usuario con la clave del equipo; no dice a quién pedirle una clave nueva; la ayuda "Si todavía no tenés usuario, dejalo vacío y poné la clave del equipo" invita a seguir con la clave común. **Usuarios y permisos.** (1) Al entrar pide ir a Más › Dirección, poner la clave, volver y tocar "Ya entré, reintentar": 9 toques hasta ver la lista. (2) La clave generada se muestra una sola vez, sin botón "Copiar" ni "Enviar por WhatsApp", y el cartel "Listo." aparece encima. (3) La pantalla tiene **dos listas de las mismas personas**: la nueva con botones y, más abajo, la vieja de solo nombre y rol. (4) Botones a 8 px entre sí, con "Desactivar" en rojo al lado de "Clave nueva". (5) Al chip de usuario le dice "Tocá para salir" solo el lector de pantalla; visualmente nada indica que ahí se sale. (6) Lo bueno: "con clave / sin clave" y "3 celular(es) con sesión" se leen bien, y la tabla "Qué puede hacer cada perfil" es clara. |
| Evidencia concreta (salida real) | `fa_login.txt`: campos `label: null`; "usuario en minúscula → /"; "usuario con espacio final → /"; "usuario+clave común → Usuario o clave incorrectos." `fb_usuarios.txt`: "pide Dirección… Ya entré, reintentar · toques hasta ver la lista de usuarios: 9 · separación px entre botones de usuario: 8x0 · hoja: botones [✕]". Captura de página completa revisada (4.326 px con las dos listas) |
| Archivo y ubicación | public/login.html y server.js:337–338 (`LOGIN_U`); public/app.html:487–488 (`usrcarga`), :496 (`vUsers`) |
| Pasos para reproducir | Juan › Más › Usuarios y permisos |
| Resultado esperado | Pedir la clave de Dirección en la misma pantalla (un campo y Enter). Hoja de la clave con "Copiar" y "Compartir". Una sola lista. Etiquetas visibles "Usuario" y "Clave", botón de ojo para ver la clave y el texto "¿No te acordás? Pedile una clave nueva a Juan o a Paula" |
| Resultado observado | Lo descrito |
| Impacto operativo | Alta de 7 a 20 claves más lenta de lo necesario; claves dictadas o fotografiadas; personas que siguen usando la clave común porque es más fácil |
| Impacto económico | Bajo directo. Indirecto: mientras se siga con la clave común, los permisos del servidor no rigen |
| Solución propuesta | Campo de clave de Dirección embebido en `vUsers` (reusa `dirlogin`); `navigator.share`/`clipboard` en la hoja; borrar la lista vieja; `<label>` visibles en `login.html`; `gap:12px` en `.btns`; "Desactivar" dentro de un menú "Más opciones" |
| Complejidad (horas) | 4–5 h |
| Verificación de la corrección | `fb_usuarios.js`: toques hasta la lista ≤ 4; hoja con 3 botones; `fa_login.js`: `label` no nulo |
| Estado vs auditoría anterior | Nuevo (PR 41–53). El Enter en la clave de Dirección sigue de UX-12 |

### UX2-07 — Nota de crédito y factura en dólares: la nota de crédito está escondida y en la lista parece una factura pagada

| Campo | Valor |
|---|---|
| Identificador | UX2-07 |
| Agente | 7 · UX/UI |
| Módulo | Compras › Facturas y pagos |
| Tipo | Recomendación de mejora |
| Gravedad | P2 medio |
| Probabilidad | Media (notas de crédito: algunas por mes; dólares: lentes y equipos) |
| Descripción | **Nota de crédito.** Se carga en el mismo formulario que la factura, eligiendo "Tipo de comprobante" dentro del bloque plegado "Detalle de impuestos (para los contadores y Xubio)", que Agustina no abre para una factura común. Al elegirla, el título sigue "Cargar una factura" y el botón "Guardar factura". En la lista aparece "Dnfarma · 00003-00000011 · $ 250.000 · **Pagada**" en verde, igual que una factura pagada: sin la palabra "Nota de crédito" ni signo menos. El cartel de éxito sí lo explica ("se descuenta de lo que se le debe a Dnfarma"), pero dura 2,6 s. **Dólares.** Bien: al elegir USD la etiqueta cambia a "Total con IVA (en dólares)", la lectura dice "Se guarda: U$S 1.500", la cotización es obligatoria y el foco va al campo con marca de error. Falta: en la lista se ve solo "$ 2.220.000", sin "U$S 1.500"; el detalle sí lo muestra. No hay ayuda sobre qué cotización usar. **Además:** el formulario sigue a 1.267 px del tope, debajo del saldo por proveedor; el aviso de repetida redondea "$ 1.250.001" cuando se cargó "$ 1.250.000,50". |
| Evidencia concreta (salida real) | `fd_admin.txt`: "¿cambia algún texto del formulario al elegir NC? botón: Guardar factura | título: … CARGAR UNA FACTURA"; "en la lista: Dnfarma · 00003-00000011 | $ 250.000 | Pagada"; "USD sin cotización → Falta la cotización del dólar de la factura. | foco: fac-tc | aria-invalid tc: true"; "en la lista: Covidien · 00002-00000099 | $ 2.220.000 | Debe $ 2.220.000"; "y del formulario de factura: 1267 px". Capturas revisadas `D4-nc-form`, `D4-nc-lista`, `D3-factura-usd` (en /tmp) |
| Archivo y ubicación | public/app.html:937–950 (formulario de factura), :2047 (aviso de repetida), lista `facopen` |
| Pasos para reproducir | Agustina › Compras › Facturas y pagos › abrir "Detalle de impuestos" › Tipo: Nota de crédito › Guardar › mirar la lista |
| Resultado esperado | "Tipo de comprobante" arriba, al lado del proveedor. Con nota de crédito: título y botón "Guardar nota de crédito", fila en la lista con pastilla "Nota de crédito" y "−$ 250.000". Factura en dólares en la lista: "U$S 1.500 · $ 2.220.000" |
| Resultado observado | Lo descrito |
| Impacto operativo | Notas de crédito que no se cargan (no se encuentra dónde) o que después se confunden con facturas pagadas al revisar |
| Impacto económico | Medio: saldo con el proveedor mayor al real si la nota no se carga |
| Solución propuesta | Subir el selector de tipo a la primera fila; textos condicionales; pastilla y signo en la fila; mover "Saldo con cada proveedor" debajo del formulario o plegarlo. Sin cambios de datos |
| Complejidad (horas) | 3 h |
| Verificación de la corrección | `fd_admin.js`: el botón dice "Guardar nota de crédito" y la fila incluye "Nota de crédito" |
| Estado vs auditoría anterior | Nuevo (PR 41–53); el formulario lejos sigue de UX-07 |

### UX2-08 — Entrada de caja con médico parecido: sugiere otros nombres y crea la cuenta nueva al segundo toque

| Campo | Valor |
|---|---|
| Identificador | UX2-08 |
| Agente | 7 · UX/UI |
| Módulo | Caja › Cargar una entrada (cobro a médico) |
| Tipo | Error comprobado |
| Gravedad | P2 medio |
| Probabilidad | Media (errores de tipeo en nombres) |
| Descripción | Escribí "Dr. Prueva G" (existe "Dr. Prueba G"). El aviso dijo: "no tiene cuenta y se parece a **Dr. Prueba A o Dr. Prueba B**". No nombra al que corresponde y no ofrece un botón "Es Dr. Prueba G". El segundo toque en Guardar creó la cuenta nueva "Dr. Prueva G" con el cobro adentro. El campo es de texto libre con sugerencias, no una lista. |
| Evidencia concreta (salida real) | `fd_admin.txt`: "MÉDICO PARECIDO 1er toque: “Dr. Prueva G” no tiene cuenta y se parece a Dr. Prueba A o Dr. Prueba B. Si es otro médico, tocá Guardar de nuevo. · 2° toque: Entrada guardada. | cobros nuevos: 1 | cuentas con "Prueva": [ 'Dr. Prueva G' ]" |
| Archivo y ubicación | public/app.html:1695–1698 (búsqueda de parecidos) |
| Pasos para reproducir | Agustina › Caja › Cargar una entrada › médico "Dr. Prueva G" › monto 500.000 › Guardar dos veces |
| Resultado esperado | Sugerir el más parecido primero y con botones: "[Usar Dr. Prueba G] [Crear cuenta nueva]". Crear una cuenta nueva debería ser una acción explícita, no el segundo toque del mismo botón |
| Resultado observado | Sugerencias equivocadas y cuenta duplicada con un toque más |
| Impacto operativo | Cobros en cuentas fantasma; el médico real figura con deuda que ya pagó; después hay que "unir cuentas" |
| Impacto económico | Medio (reclamos de saldo y cobros demorados) |
| Solución propuesta | Ordenar los candidatos por distancia de edición (cantidad de letras distintas) y mostrar hasta 3 como botones dentro de una confirmación fija (ver UX2-03) |
| Complejidad (horas) | 2–3 h |
| Verificación de la corrección | `fd_admin.js`: el aviso nombra "Dr. Prueba G" y no se crea la cuenta "Prueva" sin tocar "Crear cuenta nueva" |
| Estado vs auditoría anterior | Nuevo en esta forma (el aviso es de los PR 41–53; el problema de médicos duplicados viene de P06) |

### UX2-09 — Saldos y arqueo: los saldos quedan debajo de 830 px de pestañas y resumen, y la conciliación no tiene un botón propio

| Campo | Valor |
|---|---|
| Identificador | UX2-09 |
| Agente | 7 · UX/UI |
| Módulo | Caja › Saldos y arqueo (por acreditar, conciliación de fin de mes) |
| Tipo | Recomendación de mejora |
| Gravedad | P2 medio |
| Probabilidad | Alta (pantalla de uso diario de administración y directores) |
| Descripción | Lo que funciona: tres tarjetas claras (Caja en pesos, Caja en dólares, Banco Galicia) con "+$ 1.735.000 por acreditar · −$ 384.000 por debitar", montos en verde y rojo con signo, y una lista "Cheques y e-cheq que todavía no se cobran". Problemas: **(1)** en el celular, antes de los saldos hay 5 renglones de pestañas, el selector de mes, una nota, tres indicadores del mes y dos pastillas: los saldos empiezan cerca de y=830, o sea fuera de la primera pantalla. **(2)** "por acreditar / por debitar" va en la letra más chica de la tarjeta, y es justo lo que explica por qué el saldo no coincide con el banco. **(3)** La explicación es un párrafo de 6 renglones. **(4)** "Conciliación de fin de mes" lista 3 meses "Sin conciliar" con el texto "Falta: cargá abajo lo contado al 30/11/26", pero el formulario de abajo abre con la fecha de hoy y un solo botón "Guardar arqueo": hay que cambiar la fecha a mano, mes por mes, y nada dice que eso "concilia". **(5)** En la PC las tarjetas ocupan tres cuartos del ancho y la cuarta columna queda vacía. **(6)** Es una de las tres pantallas con dos botones primarios. |
| Evidencia concreta (salida real) | Capturas `06-cel-saldos-arqueo.png` y `08-pc-saldos-arqueo.png`; `tour-cel.txt`: "cel-Agustina-caja-usd h 4241 … prim 2"; `g_toques.txt`: Caja con 10 zonas de menos de 48 px (las pestañas) y 21 pares de zonas a menos de 12 px |
| Archivo y ubicación | public/app.html:2276 (conciliación), `vCaja` (pestañas y resumen antes del contenido) |
| Pasos para reproducir | Agustina › Caja › Saldos y arqueo en 390×844 |
| Resultado esperado | Saldos arriba de todo. Cada mes sin conciliar con su botón "Conciliar noviembre", que abre el formulario con la fecha del último día y el saldo esperado a la vista |
| Resultado observado | Lo descrito |
| Impacto operativo | Desplazamiento en cada consulta; conciliaciones que quedan sin hacer porque no es evidente cómo |
| Impacto económico | Bajo a medio (diferencias de caja que se detectan tarde) |
| Solución propuesta | En esta pestaña, dibujar primero "Saldo de cada cuenta" y dejar el resumen del mes plegado. Botón por renglón en la conciliación que precarga la fecha. Explicación en "¿Cómo se calcula? ›" plegado |
| Complejidad (horas) | 3–4 h |
| Verificación de la corrección | En 390×844 las tres tarjetas de saldo se ven sin desplazar; cada mes pendiente tiene un botón |
| Estado vs auditoría anterior | Sigue (UX-04) en la estructura; nuevo en conciliación y por acreditar |

Boceto (celular):

```
Caja ▸ Saldos y arqueo        [ dic 2026 ▾ ]
┌───────────────┐ ┌───────────────┐
│ $ 7.003.000   │ │ U$S 3.000     │
│ Caja en pesos │ │ Caja en dólares│
└───────────────┘ └───────────────┘
┌──────────────────────────────────┐
│ $ 47.886.000  Banco Galicia      │
│ ▲ $ 1.735.000 por acreditar      │
│ ▼ $ 384.000 por debitar          │
└──────────────────────────────────┘
Falta conciliar: [ noviembre ] [ octubre ] [ septiembre ]
▸ Resumen del mes   ▸ ¿Cómo se calcula?
```

### UX2-10 — Listas muy largas sin paginar y acción principal lejos (Pagar facturas, balance, vencimientos, compras)

| Campo | Valor |
|---|---|
| Identificador | UX2-10 |
| Agente | 7 · UX/UI |
| Módulo | Caja › Pagar facturas; Más › Stock para el balance, Vencimientos, Stock mínimo, Movimientos; Compras › Lista; Dirección › Datos |
| Tipo | Recomendación de mejora |
| Gravedad | P2 medio |
| Probabilidad | Alta |
| Descripción | Con datos de 3 meses, en el celular: Stock para el balance 24.281 px; Vencimientos 18.084 px; Compras › Lista (Brenda) 12.211 px con 10 botones primarios; Stock mínimo 10.611 px con 74 zonas táctiles de 23 px; Dirección › Datos 8.892 px con 47 campos sin etiqueta; Movimientos 8.140 px, sin buscador de texto y con 25 tipos; Pagar facturas 5.854 px, donde marcar una factura no cambia nada a la vista y el botón de pagar queda al final. En la PC siguen largas (Vencimientos 15.740 px). |
| Evidencia concreta (salida real) | `tour-cel.txt`, `tour-pc.txt`; `h_previos.txt`: "UX-03 casillas: 47 … alto página 5854"; captura `07-cel-pagar-facturas-marcada.png` |
| Archivo y ubicación | public/app.html:2120 (`vCajaPf`), :1038 (`vMov`), `vVenc`, `vMin`, lista de Compras |
| Pasos para reproducir | Entrar a cada vista con los datos sembrados |
| Resultado esperado | "80 + Ver más" como ya hace Stock; barra fija "2 facturas · $ 3.730.000 · Pagar ›" como la de Cirugía; "Sin proveedor" plegado; buscador en Movimientos |
| Resultado observado | Páginas de 5 a 24 mil px |
| Impacto operativo | Desplazamiento largo en celular propio, más lento con wifi inestable |
| Impacto económico | Bajo |
| Solución propuesta | Reusar el paginado de Stock y la barra fija de Cirugía (`position:sticky;bottom`). Sin cambios de datos |
| Complejidad (horas) | 6–8 h |
| Verificación de la corrección | `tour.js`: ninguna vista supera 4.000 px de entrada; en Pagar facturas, la barra se ve al marcar |
| Estado vs auditoría anterior | Sigue (UX-03, UX-06, UX-10) |

### UX2-11 — Inicio por perfil: Paula y Juan siguen con la pantalla de una circulante; los directores de solo lectura no tienen resumen

| Campo | Valor |
|---|---|
| Identificador | UX2-11 |
| Agente | 7 · UX/UI |
| Módulo | Inicio |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Alta |
| Descripción | El Inicio de Agustina mejoró: abre con Saldos, "Saldos vencidos de médicos" y "Proveedores de farmacia". El de Paula es idéntico al de Brenda ("Entregar un canasto" como botón azul). El de Juan abre igual y recién después muestra los saldos. Los Directores (solo ver) caen directo en Caja (3.960 px) sin las tres tarjetas de saldo arriba. En el Inicio de farmacia conviven "Quedaron por debajo del mínimo · 22" y "7 bajo el mínimo": dos números para lo que parece lo mismo. |
| Evidencia concreta (salida real) | Capturas revisadas `cel-Paula-inicio`, `cel-Juan-inicio`, `cel-Agustina-inicio`, `cel-Brenda-inicio` (en /tmp); `tour-cel.txt`: "cel-Directores-inicio h 3960" |
| Archivo y ubicación | public/app.html:614 (`vInicio`) |
| Pasos para reproducir | Entrar con cada perfil |
| Resultado esperado | Paula: "Órdenes para autorizar (n)", "Diferencias para revisar (n)", "Costos para revisar (n)". Juan y Directores: saldos, vencidos y semáforo primero. Un solo número de "bajo el mínimo" o dos con rótulos distintos |
| Resultado observado | Lo descrito |
| Impacto operativo | Cada perfil saltea lo ajeno todos los días |
| Impacto económico | Bajo |
| Solución propuesta | Mapa de acciones por rol en "Ahora te toca"; reusar el bloque de Saldos de Agustina para `dir` y `dirv` |
| Complejidad (horas) | 3–4 h |
| Verificación de la corrección | Capturas por perfil: el primer bloque coincide con la tarea del rol |
| Estado vs auditoría anterior | Sigue (UX-09), con mejora para administración |

### UX2-12 — Accesibilidad y zonas táctiles: chip de 40 px, 4 a 8 px entre botones, campos sin etiqueta, Enter que no entra

| Campo | Valor |
|---|---|
| Identificador | UX2-12 |
| Agente | 7 · UX/UI |
| Módulo | Global |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Media |
| Descripción | **Bien:** contraste: 0 textos por debajo de 4,5:1 en 8 pantallas y el ingreso; texto gris de ejemplo 4,61:1. Foco visible con teclado (borde azul de 2 px). Campos de 16 px (sin zoom en iPhone). El cartel tiene `role="status"` y hay 53 `aria-label`. Hojas con ✕ de 48 px y Escape. Sin desborde horizontal en ningún tamaño. **Falta:** (1) chip de usuario de 40 px en las 58 pantallas, y ahora es además el botón para salir; (2) 4 px entre las pestañas de la barra de abajo y 8 px entre botones vecinos (recomendado: 12); (3) Usuario, Clave y Código del portal sin etiqueta; buscador de Stock sin etiqueta; 13 campos sin etiqueta en el Simulador y 47 en Datos de Dirección; (4) Enter no entra en la clave de Dirección; (5) casillas de 24 px y nombres de Stock mínimo de 23 px; (6) solo 1 `aria-invalid` en el código: el error de campo no llega al lector de pantalla en la mayoría de los formularios; (7) "Salir" del portal de 40 px. |
| Evidencia concreta (salida real) | `g_contraste.txt` (sin renglones bajo el umbral; "placeholder 4.61"); `g_toques.txt` ("minGap 4 · par Inicio | Cirugía"; "menos44: Brenda:40"); `h_previos.txt` ("Enter en la clave de Dirección entra: false · buscador de Stock con etiqueta: null · foco visible: solid 2px"); `tour-cel.txt` (nolabel 13 y 47); `g_portal.txt` ("Salir:40") |
| Archivo y ubicación | public/app.html:39 (`.chip`), barra `nav`, `.btns`; public/login.html; `MLOGIN` en server.js:316 |
| Pasos para reproducir | Correr `tour.js` y `fg_extra.js toques` |
| Resultado esperado | 48 px en todo lo tocable, 12 px entre botones, etiqueta en cada campo, Enter envía |
| Resultado observado | Lo descrito |
| Impacto operativo | Toques errados con guantes o apuro (por ejemplo "Desactivar" en vez de "Clave nueva") |
| Impacto económico | Ninguno directo |
| Solución propuesta | `.chip{min-height:48px}`; `.btns{gap:12px}`; `aria-label` o `<label>` en los campos listados; `<form>` en la clave de Dirección; filas de 48 px en Stock mínimo |
| Complejidad (horas) | 3 h |
| Verificación de la corrección | `tour.js`: `small`=0 y `nolabel`=0; `g_toques`: `paresMenos12`=0 fuera de la barra |
| Estado vs auditoría anterior | Sigue (UX-12) |

### UX2-13 — Proveedores y "Costos para revisar": informan, pero no llevan a la acción

| Campo | Valor |
|---|---|
| Identificador | UX2-13 |
| Agente | 7 · UX/UI |
| Módulo | Más › Proveedores; Más › Control de stock › Costos para revisar |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Alta |
| Descripción | **Proveedores.** Lista clara (nombre, pastilla, cantidad de facturas, flecha). Con el padrón recién creado, los 9 proveedores muestran la pastilla ámbar "sin CUIT": cuando todo está en ámbar, nada resalta. Falta un contador arriba ("9 de 9 sin CUIT") y un buscador para cuando crezca. La fila queda a 2 px de la barra de abajo al desplazar. **Costos para revisar** (inferido del código; con mis datos el bloque no apareció): es una tarjeta de texto dentro de Control. Dice cuántos productos en uso tienen costo $ 0 o costo de más de 2 meses. Los de $ 0 se listan como un párrafo de nombres separados por "·", que no se pueden tocar; los de costo viejo no se listan. No hay botón para ir al producto ni para cargar el costo. Tampoco aparece en el Inicio de Paula. |
| Evidencia concreta (salida real) | Captura revisada `cel-Agustina-mas-prov` (9 pastillas "sin CUIT"); `g_toques.txt`: "Agustina Piccoli mas prov … minGap 2"; código app.html:1482–1484 (`sin0.map(p=>esc(p.n)).join(" · ")`); salida "¿aparece el bloque con los datos sembrados? false" |
| Archivo y ubicación | public/app.html:1357 (`vProv`), :1475–1484 (`vControl`) |
| Pasos para reproducir | Agustina › Más › Proveedores. Paula › Más › Control de stock (con algún producto en uso con costo $ 0) |
| Resultado esperado | Proveedores: "Faltan 9 CUIT" arriba y filtro. Costos: lista de filas tocables (producto, último costo, fecha) que abren el producto o "Cargar ingreso con precio" |
| Resultado observado | Texto informativo sin acción |
| Impacto operativo | El aviso se lee y no se resuelve; productos que se cobran $ 0 fuera del módulo siguen así |
| Impacto económico | Medio en "Costos": un insumo con costo $ 0 no se le cobra al médico |
| Solución propuesta | Reusar las filas `.row` con `data-a` para abrir el producto; listar también los de costo viejo; sumar el contador a "Pendientes" del Inicio de Paula y de Agustina |
| Complejidad (horas) | 3 h |
| Verificación de la corrección | Cada producto del bloque es una fila que abre su ficha |
| Estado vs auditoría anterior | Nuevo (PR 41–53) |

### UX2-14 — Cierre de semana: "6 para revisar" sin enlace, botón poco visible y fecha de cierre corrida un día

| Campo | Valor |
|---|---|
| Identificador | UX2-14 |
| Agente | 7 · UX/UI |
| Módulo | Más › Liquidación a médicos (cierre y ajustes) |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Alta (todas las semanas) |
| Descripción | Lo bueno: la pantalla abre en la última semana completa, el estado cerrado es claro ("Semana cerrada el … por Agustina Piccoli · total cerrado $ 10.601.807"), explica en una frase que los cambios posteriores van como ajuste y pide un motivo para reabrir. A mejorar: **(1)** el aviso previo dice "Ojo: 6 para revisar" dentro del cartel fugaz, sin enlace a esos 6 (ver UX2-03); **(2)** "Cerrar la semana" es un botón blanco secundario y el primer toque no lo cambia; **(3)** los dos desplegables cortan su texto en el celular ("Semana (lunes", "semana del 07"); **(4)** la lista del desplegable incluye la semana en curso, que todavía no terminó, sin marcarla; **(5)** cerré a las 23:45 del 13/12 (hora argentina) y la pantalla dice "cerrada el **14/12/26**": la fecha parece tomarse en hora universal. Lo mismo en "Cargó Agustina Piccoli el 14/12/26" de una factura, mientras el campo Fecha del formulario decía 13/12. |
| Evidencia concreta (salida real) | `fe_recibir_liq.txt`: "CIERRE 1er toque: … Ojo: 6 para revisar … · botón cerrar: clase btn · botón tras 1er toque: Cerrar la semana · Semana cerrada el 14/12/26 por Agustina Piccoli"; `fc_cirugia.txt`: "fecha por defecto: 2026-12-13"; capturas `03-cel-cierre-semana-aviso-cortado.png` y `E2-liq-cerrada` (en /tmp) |
| Archivo y ubicación | public/app.html:1972 (aviso de cierre) y render de la liquidación |
| Pasos para reproducir | Agustina › Más › Liquidación › Cerrar la semana (después de las 21:00 para ver el punto 5) |
| Resultado esperado | Antes de cerrar, un bloque fijo "6 cirugías para revisar ›" que lleva a la lista. Botón primario. Fecha de cierre en hora argentina |
| Resultado observado | Lo descrito |
| Impacto operativo | Semanas cerradas sin mirar lo pendiente; dudas sobre qué día se cerró |
| Impacto económico | Bajo a medio (ajustes posteriores evitables) |
| Solución propuesta | Confirmación fija (UX2-03) con el enlace; `.form` de una columna por debajo de 480 px; marcar "(en curso)" en el desplegable; formatear las marcas de tiempo con la zona `America/Argentina/Buenos_Aires` |
| Complejidad (horas) | 3 h |
| Verificación de la corrección | Cerrar a las 22:00: la fecha mostrada es la del día local; el aviso tiene enlace |
| Estado vs auditoría anterior | Nuevo (cierre de semana de los PR 41–53). El punto 5 puede ser una regresión de B13 ("UTC", dado por corregido el 12/12): pido que QA lo confirme |

### UX2-15 — Portal del médico: sigue sin "vencido" ni "cómo pagar"

| Campo | Valor |
|---|---|
| Identificador | UX2-15 |
| Agente | 7 · UX/UI |
| Módulo | Portal `/medico` |
| Tipo | Recomendación de mejora |
| Gravedad | P3 bajo |
| Probabilidad | Alta |
| Descripción | El ingreso es simple (un código, "Queda recordado en este celular") y el error es claro ("Código incorrecto"). La cuenta muestra "$ 6.916.055 · saldo que debe", el último pago y un botón "PDF de lo que se debe". No separa cuánto está vencido, no dice cómo ni a dónde pagar, mide 6.427 px, el campo de código no tiene etiqueta y "Salir" mide 40 px. |
| Evidencia concreta (salida real) | `g_portal.txt`: "campos: [{name: codigo, ph: Código, label: null}] · código malo: Código incorrecto. · portal cuenta: alto 6427 · chicos 1 [Salir:40] · ¿dice vencido? false | ¿cómo pagar / CBU / alias? false" |
| Archivo y ubicación | server.js:316 (`MLOGIN`), :733–745 (portal); vista de cuenta del médico en public/app.html |
| Pasos para reproducir | Generar un código en Dirección y entrar a `/medico` |
| Resultado esperado | Bloque "Vencido para pagar: $ X" y "Cómo pagar" (texto que carga administración) |
| Resultado observado | Solo saldo total y último pago |
| Impacto operativo | Llamadas de los médicos a administración |
| Impacto económico | Medio: cobro más lento |
| Solución propuesta | La misma de UX-08: reusar el cálculo de vencidos y agregar una ficha global "cómo pagar" |
| Complejidad (horas) | 4 h |
| Verificación de la corrección | `fg_extra.js portal`: "¿dice vencido? true" |
| Estado vs auditoría anterior | Sigue (UX-08) |

## Resumen de hallazgos

| Gravedad | Cantidad | IDs |
|---|---|---|
| P0 crítico | 0 | — |
| P1 alto | 2 | UX2-01, UX2-02 |
| P2 medio | 8 | UX2-03 a UX2-10 |
| P3 bajo | 5 | UX2-11 a UX2-15 |

## Nota propuesta para la dimensión UX/UI

**3,2 sobre 5** (equivale a 64/100; la auditoría anterior dio 63/100). Mismo método de siete subíndices, para que sea comparable. Es un juicio experto apoyado en medidas, no una prueba con usuarios.

| Subíndice (peso) | 12/12 | Hoy | Por qué |
|---|---|---|---|
| Usabilidad (20 %) | 66 | **64** | + sueldos ya no visibles, "Se guarda" en dólares, ingreso tolerante. − confirmaciones fugaces y cortadas, registro rechazado que parece guardado, apagado de clave sin advertencia |
| Eficiencia (20 %) | 66 | **66** | Toques de quirófano iguales (9/3/3); recibir 5, pago 3, cierre 6. − 9 toques para llegar a usuarios, botón de pagar lejos, formulario de factura a 1.267 px |
| Arquitectura de información (15 %) | 60 | **61** | + Inicio de administración, Proveedores. − Caja sigue en 9 pestañas, nota de crédito escondida, sin pantalla de rechazados |
| Consistencia (15 %) | 58 | **58** | + menos estilos en línea (103). − más notas (227), precio de recepción sin lectura en vivo, confirmaciones de tres estilos distintos |
| Diseño visual (10 %) | 70 | **70** | Limpio y sobrio. − cartel circular que corta texto |
| Responsive (10 %) | 66 | **67** | Sin desborde en 174 capturas. − listas de 10–24 mil px, cuarta columna vacía en PC |
| Accesibilidad (10 %) | 66 | **66** | Contraste y foco bien. − chip 40 px, 4–8 px entre botones, campos sin etiqueta |

Cálculo: 64×0,20 + 66×0,20 + 61×0,15 + 58×0,15 + 70×0,10 + 67×0,10 + 66×0,10 = 12,8 + 13,2 + 9,15 + 8,7 + 7,0 + 6,7 + 6,6 = **64,2** → 3,2/5.

Con UX2-01, UX2-02 y UX2-03 corregidos (unas 15 horas de trabajo), la nota subiría a cerca de 3,5/5.

## Recomendaciones (en orden, sin romper funciones)

1. **Antes de apagar la clave del equipo en producción:** UX2-01 (hoja con la lista de quienes quedan sin clave y bloqueo si quien apaga entró con la clave común). Hasta entonces, generar todas las claves y probar que cada persona entra antes de apagar.
2. **Una sola confirmación fija para toda la app** (UX2-03): reemplaza los carteles "tocá de nuevo" y resuelve de paso el doble toque (QA2-03), el médico parecido (UX2-08), el cierre de semana (UX2-14) y el precio raro (UX2-04).
3. **Pantalla "No se guardaron"** y quitar de la lista lo rechazado (UX2-02). Es condición para confiar en la cola cuando rijan los permisos.
4. **Recepción:** lectura "Se guarda" y comparación con el precio de la orden (UX2-04).
5. **"Sin conexión" en vez de "Conectando…"** (UX2-05): 1–2 horas.
6. **Usuarios y permisos:** clave de Dirección en la misma pantalla, "Copiar/Compartir" la clave, una sola lista, etiquetas en el ingreso (UX2-06).
7. Nota de crédito visible (UX2-07), saldos arriba y botón de conciliar (UX2-09), barra fija y paginado (UX2-10).
8. **Regla para cada pantalla nueva:** pasar `tour.js` (sin desborde, zonas ≥ 48 px, 0 campos sin etiqueta, menos de 4.000 px o paginada, 1 primario) antes de integrarla.
9. Media hora de prueba con Agustina y Brenda en sus celulares, con las tareas de la tabla de toques.

## Visto al pasar (para la revisión cruzada)

- **Stock / Finanzas:** al recibir una orden entró un precio 150 veces mayor sin aviso, y "Llegó todo" + "Registrar" ingresó productos sin lote ni vencimiento (`g_precio.txt`, `fe_recibir_liq.txt`). Revisar el efecto en el costo y en la trazabilidad ANMAT.
- **QA:** fechas de registro mostradas un día adelantadas después de las 21:00 ("cerrada el 14/12/26" siendo 13/12 a las 23:45); posible regreso del problema de hora universal.
- **QA / Finanzas:** el aviso de factura repetida muestra "$ 1.250.001" para una factura de "$ 1.250.000,50" (redondeo en el texto; el monto guardado no lo verifiqué).
- **Seguridad:** tras apagar la clave común, quien estaba adentro con ella es expulsado en segundos (bien), pero volver a prenderla exige estar adentro con usuario de Dirección: sin ese usuario no hay vuelta atrás desde la app.
- **Seguridad:** el filtro "Tipo" de Movimientos le sigue ofreciendo a una circulante "Planilla de sueldos del estudio" y "Arqueos" (la lista sale vacía).
- **Arquitectura:** la app solo abre sin red después de la segunda carga con wifi, y el modo sin conexión solo se activa en `https` o `localhost`.
