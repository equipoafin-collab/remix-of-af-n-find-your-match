# Afín · Plan del flujo de cliente y matching (v2, revisado con el código)

> Complementa a `docs/PLAN_BACKOFFICE.md` del repositorio (que es la hoja de ruta oficial y la más actual). Fecha: 15/12/2026.
> Copia en el repositorio: `docs/PLAN_FLUJO_CLIENTE.md` (rama `claude/f1-condiciones-obligatorias`). Al implementar con Claude Code: una fase por petición, mismas reglas que `CLAUDE.md` (migración nueva por cambio, tests, typecheck, lint, build), marcar la casilla y añadir una línea al registro de cambios de este documento.
> Esta versión sustituye a la primera, que partía del plan del 30/09 y subestimaba lo ya construido. Ahora está contrastada con el código y las migraciones.
> Esfuerzo: S = menos de 1 día · M = 1-3 días · L = más de 3 días.

## 1. Qué hay ya construido (comprobado en el código)

| Tema | Estado |
|---|---|
| Baja | **Hecho.** `cambiar_estado_cliente` pasa a `baja` sin borrar nada: caduca sus sugerencias, cancela tareas, resuelve alertas, deja nota automática y auditoría. Reactivar no resucita sugerencias viejas: se recalculan. El borrado definitivo (`suprimir_cliente`, RGPD) es otra función aparte. |
| Estados | Hecho: activo, pausado, baja, finalizado. El matching solo coge candidatos `activo`. |
| Cita de terapia posterior | **Hecho.** cal.com ("Cita en Afín", 60 min), botón "Reservar sesión" en el área del cliente, webhook que crea/mueve/cancela la sesión sola. **Pendiente (no código):** que la psicóloga conecte su calendario en cal.com y ajuste su disponibilidad. |
| Área del cliente | Hecha: login, perfil, calendario, matches y feedback. El acceso solo se abre con el plan pagado. |
| Pagos | Stripe en modo pruebas hecho (T11.1-T11.4). Falta el paso a producción (T11.5), que depende de T10.4 (textos legales). |
| Feedback tras la cita | **Hecho** el que da el cliente en su área (T18.3) y el que registra la psicóloga. **Pendiente:** recordatorios por email (T12.4, depende de T12.0/T12.1: dominio y envío de emails). |
| Propuestas | Hecho: rondas de 4 perfiles que el cliente elige en su área (T19). Falta la casilla de consentimiento (T19.1) y avisos por email (T19.6). |

## 2. Qué NO estaba y es lo que pide la jefa

| # | Petición | Estado |
|---|---|---|
| 1 | Condiciones obligatorias ("ni de coña un fumador") | **Hecho en F1.** |
| 2 | Test largo con dos caminos (explicado / no explicado) | **Hecho en F2.3.** |
| 3 | Preguntar en el test si ya hizo el DISC | **Hecho en F2.1 y F2.2.** |
| 4 | Calendario común cuando dos personas hacen match | **Hecho en F3.2:** uno propone días y sitio y el otro elige; la cita sale en el calendario de los dos. Faltan los avisos por email (F3.3). |
| 5 | Recordatorios y valoración automática por email | Falta el envío de emails (Fase 12 del plan del backoffice). |

## 3. Decisiones

| # | Decisión | Estado |
|---|---|---|
| D1 | ¿Qué preguntas pueden ser "imprescindibles"? | **Aprobado (15/12):** tabaco, hijos, alcohol, religión, política y mascotas. |
| D2 | ¿Quién fija la cita entre dos personas? | **Decidido (15/12):** la acuerdan ellos desde su área. La psicóloga recibe un aviso y puede poner o cambiar la fecha. |
| D3 | ¿Cuánto se conservan los datos de una baja? | A validar con la asesoría legal (ya hay `suprimir_cliente` para borrar a petición). |
| D4 | ¿Cómo se sabe quién tiene la app explicada? | **Decidido (15/12):** lo dice la propia persona al empezar el cuestionario. |
| D5 | Automatización de valoración: ¿la actual es externa? | **Decidido (15/12):** no hay nada externo, es la de la app (T18.3). |
| D6 | ¿Cuánto dura la primera sesión gratuita? La web dice 20 minutos y cal.com reserva 30. | Pendiente. |
| D7 | Al dar de baja a alguien, ¿se cierran solos sus matches y se avisa al crear uno a mano? | **Decidido (15/12):** sí a las dos cosas (F6.1). |
| D8 | ¿Se paga antes o después del cuestionario? | **Decidido (16/12):** antes. Con el DISC hecho: plan → pago → cuestionario → calendario de la psicóloga. Sin él: test DISC → calendario de la llamada gratuita. Sustituye a D4 y a lo dicho en F2.3. |

## 4. Tareas (en orden)

### F1 · Condiciones obligatorias (M-L) — hecha

- [x] **F1.1** Definir con la jefa la lista de preguntas con importancia (D1). Aprobado el 15/12: tabaco, hijos, alcohol, religión, política y mascotas.
- [x] **F1.2** Cuestionario: por cada una, selector **Imprescindible / Preferible / Me da igual** (como ya hay en religión y política). Se guarda en el perfil. Migración nueva, nunca editar las antiguas.
- [x] **F1.3** Matching: "imprescindible" pasa a filtro duro en los dos sentidos (lo que yo exijo y lo que el otro exige de mí). "Preferible" suma puntos. "Me da igual" no cuenta. Se cambia `supabase/functions/_shared/profileMatching.ts` y su copia/tests en `src/lib`.
- [x] **F1.4** Tests de cruces ("no fumador imprescindible" frente a fumador, y a la inversa).
- [x] **F1.5** Aviso a la psicóloga si las condiciones de una persona dejan muy pocos candidatos.
- [x] **F1.6** El cliente ve y cambia sus condiciones y su respuesta sobre mascotas desde Mi perfil (pendiente que dejó F1).
- Aceptación: quien marca "no fumador" imprescindible nunca recibe un fumador como sugerencia ni en una ronda.
> Nota de implementación (15/12/2026): migración `20261215140000_f1_condiciones_obligatorias.sql` (`perfiles.condiciones` jsonb y `perfiles.mascotas`, y `v_clientes` recreada). Reglas en `supabase/functions/_shared/condiciones.ts`. El cuestionario pregunta tabaco, alcohol, hijos y mascotas en el bloque nuevo; religión y política conservan su pregunta "¿te importa?", que ya actuaba como imprescindible (el motor también admite `religion` y `politica` en `condiciones`). Sin dato del otro (perfiles antiguos sin mascotas) no se excluye y se avisa en los riesgos. Alerta "pocos candidatos" si quedan menos de 5 y son las condiciones las que recortan; se resuelve sola. Algoritmo `v3.1`. Comprobado: typecheck, lint, build y 215 tests en verde (19 nuevos) sobre `origin/main` del 15/12. Pendiente: push y PR, aplicar la migración en Lovable, ver el bloque en la vista previa y que los clientes puedan editar sus condiciones desde Mi perfil.
>
> F1.6 (15/12/2026): migración `20261215160000_f1_condiciones_mi_perfil.sql` (`mi_perfil()` y `actualizar_mi_perfil()` con `mascotas` y `condiciones`; la BD valida claves y opciones). Tarjeta "Lo imprescindible para ti" con su formulario (`EditarCondiciones.tsx`). En fichas sin condiciones el formulario empieza en "me da igual". Religión y política no se cambian aquí: siguen con su pregunta de siempre, a través de la psicóloga.

### F2 · DISC y test largo con dos caminos (M) — hecha

Estado de partida (comprobado el 15/12): cada test DISC de `/quiz` es una fila nueva de `disc_results` (no se sobrescribe). Desde T10.5 los triggers `enlazar_disc_con_fichas` y `enlazar_ficha_con_disc` enlazan la ficha con el test **más reciente** del mismo email (`perfiles.disc_result_id`). El cuestionario `/perfil` tiene además sus propias 8 preguntas DISC (pasos 7 y 8) que guardan `perfiles.disc_respuestas` y `perfiles.disc_perfil`, y el matching usa `disc_perfil` (si es NULL, asume "S"). Así que el "historial" ya existe en los datos: falta enseñarlo. D4 decidido: lo dice la propia persona al empezar.

- [x] **F2.1** Historial DISC en la ficha. En la pestaña Cuestionario, junto a "Perfil DISC", listar todos los resultados de la persona: sus tests (`disc_results` con el mismo email, sin distinguir mayúsculas) y el del cuestionario si lo respondió (`disc_respuestas` no nulo), con fecha y estilo principal/secundario, del más reciente al más antiguo. Aviso visible si no coinciden en el estilo principal, para que la psicóloga decida cuál vale. Hook de TanStack Query en `src/hooks/admin/`. Lógica pura con test en `src/lib/flujoCuestionario.ts`: `historialDisc(tests, cuestionario)` → `{ resultados, distintos }`.
  > Nota de implementación (15/12/2026): bloque "Historial DISC" (`HistorialDisc.tsx`) bajo las escalas de la pestaña Cuestionario, con `useHistorialDisc` y `historialDisc`. Reutiliza `testsDisc` de `useRgpd.ts` (tests del mismo email y el enlazado, sin repetir). El del cuestionario lleva la fecha de alta de la ficha. El aviso dice qué estilo usa ahora el matching (`disc_perfil`); cambiarlo desde la ficha no está en esta tarea. `calculateDisc` pasa a `src/lib/disc.ts`. Sin migración.
- [x] **F2.2** Pregunta "¿Has hecho ya nuestro test DISC (con este mismo email)?" (Sí/No, obligatoria) en el paso 1 del cuestionario.
  - Si **Sí**: se saltan los pasos 7 y 8 al avanzar y al retroceder (`pasoSiguiente(paso, dir, saltarDisc, total)` en `flujoCuestionario.ts`, con test), se insertan `disc_respuestas` y `disc_perfil` a NULL y `disc_previo = true`. En la pantalla final, sin resultado DISC: ocultar la tarjeta del DISC, las pestañas Perfil/Relación y el botón PDF (hoy `resumenDisc(null)` pintaría un D/I por defecto, que sería falso).
  - Migración nueva: `perfiles.disc_previo boolean NOT NULL DEFAULT false`; `CREATE OR REPLACE` de los dos triggers de T10.5 para que, además de enlazar, rellenen `disc_perfil = coalesce(disc_perfil, primary_style)` (los dos guardan el estilo como una letra D/I/S/C); recrear `v_clientes` (definición de T19.2, como hace la migración de F1) y añadir `disc_previo` a `types.ts`.
  - En la ficha: "Dijo que ya había hecho el DISC" y aviso si no hay ningún test con su email (puso otro email).
  > Nota de implementación (15/12/2026): migración `20261215150000_f2_2_disc_previo.sql`, que hay que aplicar en Lovable **antes** de publicar (el cuestionario envía `disc_previo`). Los triggers solo copian el estilo si es D, I, S o C, porque el test llega anónimo y sin validar. La pregunta va justo debajo del email. Sin resultado DISC, la pantalla final enseña "¡Perfil enviado!" en lugar de la tarjeta, que era la única confirmación del envío. Hasta que haya un test con su email, el matching lo trata como "S" (sin cambios). Probada en Postgres local (dos veces, altas anónimas con RLS) y en el navegador con el envío interceptado.
- [x] **F2.3** Pantalla de entrada (paso 0): en vez de "Comenzar", la pregunta "¿Ya te han explicado cómo funciona Afín?".
  - **Sí, empezar el cuestionario** → paso 1.
  - **No, todavía no** → sustituye el bloque por una explicación corta y el botón "Reservar mi sesión gratuita" (`RESERVA_DESCUBRIMIENTO` de `src/lib/enlaces.ts`, en otra pestaña) y un enlace "Volver". No se crea ficha: la reserva entra por el webhook de cal.com (alerta de reserva sin perfil).
  - El pago no bloquea el cuestionario: la ficha nace del cuestionario y desde ella la psicóloga genera el enlace de pago (T11).
  > Nota de implementación (15/12/2026): `ExplicacionAfin` en `Perfil.tsx`. La explicación no dice cuánto dura la sesión gratuita: la web dice 20 minutos y hay que confirmar la duración de la cita de cal.com.
- Aceptación: los dos caminos funcionan; quien ya hizo el DISC no lo repite y su ficha tiene estilo DISC; la ficha enseña todos los resultados y avisa si no coinciden.
> Nota (15/12/2026): se empezó F2 fuera del repositorio y se paró a petición del usuario sin guardar nada. Hay que hacerla desde cero siguiendo esta descripción.

### F3 · Cita entre dos personas (M-L)

- [x] **F3.1** Versión simple: ya existe (fecha y lugar en el match). Confirmado el 15/12 en una base local: `mis_citas()` la devuelve a los dos.
- [x] **F3.2** Versión con elección: tras el match presentado, uno propone hasta 3 franjas y un sitio, y el otro elige desde su área.
  > Nota de implementación (15/12/2026): migración `20261215170000_f3_2_cita_entre_dos.sql`, que hay que aplicar en Lovable **antes** de publicar. Una propuesta por match en `matches.propuesta_*`; `proponer_cita` (cualquiera de los dos, y sustituye a la anterior) y `aceptar_cita` (solo el otro). Sirve también para cambiar una cita que aún no ha pasado: la actual sigue en pie hasta que se acepta otra. Un trigger borra la propuesta si la psicóloga pone la fecha o el match se cierra. Ella recibe un aviso al proponer (para que avise al otro: aún no hay emails) y al aceptar; si el otro no tiene el área activa, el aviso le pide que ponga ella la fecha. Pantalla: `AgendarCita.tsx` en Matches y tarjeta en Inicio. Probada en Postgres local con las 66 migraciones.
- [ ] **F3.3** Avisos por email de la propuesta y la confirmación (depende de la Fase 12).

### F4 · Valoración de la cita (S-M)

- [x] **F4.1** Confirmar con la jefa si la "automatización" que ya tienen es la de T18.3 o una externa (D5), y enlazarla al match para que alimente el aprendizaje. Es la de la app: se guarda en el match y ya entra en el contexto del aprendizaje (`_shared/contexto.ts`). Sin cambios.
- [ ] **F4.2** Recordatorio por email a los X días (T12.4).

### F5 · Lo que bloquea y no es código

- [ ] Conectar el calendario de la psicóloga en cal.com.
- [ ] Textos legales de la asesoría (T10.4) → desbloquea el paso a producción de Stripe (T11.5) y las rondas de propuestas (T19.1).
- [ ] Dominio y cuenta de envío de emails (T12.0).

### F6 · Bajas (S) — hecha

- [x] **F6.1** Al dar de baja a alguien se cierran solos sus matches que aún no han tenido la cita, con aviso a la psicóloga, y la app avisa al crear un match a mano con alguien que no está activo (D7).
  > Nota de implementación (15/12/2026): migración `20261215180000_f6_baja_cierra_matches.sql`, que hay que aplicar en Lovable **antes** de publicar (el diálogo de baja ya lo cuenta). `cambiar_estado_cliente` cierra los `propuesto`, `informe_enviado` y `cita_agendada` sin pasar; los que ya tuvieron la cita o continúan no se tocan. Alerta `match_baja:<match>` en la ficha de la otra persona si ya sabía del match, urgente si había cita. No se reabren al volver (los ids quedan en la auditoría). Pausado y Finalizado no cierran nada. El aviso del match a mano es `avisoPersona` (`src/lib/matches.ts`) y no bloquea. En el área del cliente, un match cerrado con fecha futura dice "Cita cancelada".
- Aceptación: nadie conserva una cita por delante con una persona dada de baja, y la psicóloga sabe a quién avisar.

### F7 · Pagar antes del cuestionario (M)

- [x] **F7.1** `/perfil` empieza preguntando si ya ha hecho el test DISC (D8). **No** → `/quiz`, que termina en el calendario de la llamada gratuita. **Sí** → elige plan, paga en Stripe, rellena el cuestionario y acaba en el calendario de la psicóloga.
  > Nota de implementación (16/12/2026): migración `20261216100000_f7_pago_antes_del_cuestionario.sql`, que hay que aplicar en Lovable **antes** de publicar, y Edge Function nueva `pago-web` (pública: `precios`, `crear`, `estado`). El pago nace sin ficha y reserva su id en `pagos.perfil_previsto`, que es la llave de la vuelta (`/perfil?pago=…`): la ficha se inserta con ese id, un trigger las une y activa el plan. La activación de `confirmar_pago_stripe` pasa al trigger `pagos_activar_plan`, así que también vale al "Vincular" desde Pagos; `stripe-webhook`, `stripe-checkout` y `acceso-cliente` no cambian. Se cobra `precio_plan` × `meses_plan` de Configuración. La pregunta del DISC sale del cuestionario: se saltan esas preguntas si hay un test con el email del pago, y se hacen si no lo hay. Quien paga y no termina deja un aviso (se resuelve solo) y en Pagos se copia su enlace. `PlanBookingDialog` (sin uso) pasa a ser `ElegirPlan`. Probado: 68 migraciones en Postgres local, la función con Stripe simulado y el recorrido en móvil con los envíos interceptados.
  >
  > El pago cobra de verdad cuando Stripe pase a modo real (T11.5). Los intentos de pago sin terminar guardan nombre, email y teléfono: su plazo de borrado va con D3.
- Aceptación: nadie rellena el cuestionario sin haber pagado, y al enviarlo tiene el plan activo y el calendario de su psicóloga delante.

## 5. Orden recomendado

F1 → F2 → F4 → F3. Y en paralelo, F5 (son tareas de la jefa y la asesoría, no de código).

## 6. Registro de cambios

| Fecha | Cambio |
|---|---|
| 15/12/2026 | Primera versión (basada en el plan del 30/09). |
| 15/12/2026 | v2: reescrito tras revisar el código. Se quitan las tareas ya hechas (baja, calendario de terapia, área del cliente, feedback del cliente, Stripe en pruebas). |
| 15/12/2026 | F1 hecha: condiciones obligatorias. |
| 15/12/2026 | F2 detallada con lo comprobado en el código; copia del plan en `docs/` del repositorio para Claude Code. |
| 15/12/2026 | F2.1 hecha: historial DISC en la ficha, con aviso si los resultados no coinciden. |
| 15/12/2026 | F2.2 hecha: quien ya hizo el test DISC no repite esas preguntas y su ficha toma el estilo de ese test. |
| 15/12/2026 | F2.3 hecha: el cuestionario empieza preguntando si ya le han explicado Afín; si no, lo explica en corto y ofrece la sesión gratuita. F2 completa. Migración de F2.2 aplicada en producción. |
| 15/12/2026 | F1.6 hecha: el cliente cambia sus condiciones de pareja desde Mi perfil. Migración aplicada en producción. |
| 15/12/2026 | D2 y D5 decididas. F3.1 y F4.1 confirmadas; F3.2 hecha: los dos acuerdan la cita desde su área. Migración aplicada en producción. F3.3 y F4.2 esperan al envío de emails (T12.0, T12.1). |
| 15/12/2026 | D7 decidida y F6.1 hecha: la baja cierra los matches que no han tenido la cita y avisa; aviso al crear un match a mano. Migración aplicada en producción. |
| 16/12/2026 | D8 decidida y F7.1 hecha: se elige plan y se paga antes del cuestionario, que acaba en el calendario de la psicóloga. Migración aplicada en producción. |
