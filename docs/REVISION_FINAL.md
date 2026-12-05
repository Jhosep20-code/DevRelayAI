# Revisión final · rediseño y cierre local

Fecha: 4 de diciembre de 2026 · Base `62d4862` (G3 técnico) más el rediseño sin confirmar que dejó Codex. La primera parte fue local. La sección «Despliegue en producción» recoge el despliegue autorizado posterior. El repositorio principal sigue sin publicar.

## Verificación ejecutada

| Comprobación | Resultado |
| --- | --- |
| `npm run typecheck` | Aprobado |
| `npm test` | 23/23 (20 previas, 2 sobre commits y 1 sobre el validador) |
| `npm run build` | Aprobado: 249 kB de JS (77,7 kB gzip) |
| Playwright (Edge, `OFFLINE_SMOKE=1`, Worker y D1 reales con capturas grabadas) | 2/2 aprobadas. La prueba de IA en vivo se omitió a propósito para no gastar cuota |
| `npm audit --omit=dev` | 0 vulnerabilidades |
| Secretos | Sin coincidencias en archivos versionados ni en `dist`. Las únicas apariciones están en builds ignorados y son el literal de la regex de redacción |

## Regresiones del rediseño encontradas y corregidas

1. **Diff invisible (P1 de UX).** Cada línea era un `inline-block` al 100 % dentro de un `<pre>` sin salto de línea, así que de la segunda en adelante quedaban fuera de vista en horizontal. En el informe del relevo solo se veía `@@ -1 +1 @@`. Las pruebas no lo detectaban porque comprueban `textContent`. Ahora las líneas son bloques, y una nueva aserción comprueba que todas comparten la misma coordenada X en el informe, la rama, el commit y el radar.
2. **Barra lateral cortada.** Con `100vh` y `sticky`, la columna terminaba en el primer viewport. La columna se pinta ahora desde `.shell`.
3. **Foco del visor de evidencias.** El contorno sólido del encabezado tras pulsar una cita se sustituyó por un indicador discreto, visible solo con teclado.

## Mejoras aplicadas

- **Commits, archivos y diffs dentro de la app.** `GET /api/demo/commits/:sha` es de solo lectura y requiere sesión. Rechaza SHA mal formados (400) y SHA ajenos a las ramas comparadas (404). Aplica la misma exclusión de archivos sensibles y la misma redacción que el catálogo de IA y guarda el resultado 30 días por SHA inmutable. La vista muestra mensaje, autor sintético, fecha, padre, SHA copiable, recuento +/− y diff por archivo, con navegación anterior/siguiente. [Captura grabada](evidencias/github-commits.json) de los 5 commits públicos (lectura anónima) para el arranque sin GitHub y las pruebas. GitHub queda como enlace secundario.
- **Diff profesional.** Números de línea antiguos y nuevos (fuera del texto copiable), estado del archivo, recuento +/−, ID de evidencia y aviso de recorte.
- **Comprensión inmediata.** La portada abre con la propuesta de valor, «Cómo funciona» en tres pasos y un **siguiente paso** calculado para el perfil activo (preparar, revisar, corregir o esperar). Los avisos de perfil incluyen «Continuar como X».
- **Collision Radar más útil.** Muestra los dos cambios del archivo compartido lado a lado. Una señal determinista indica si ambas ramas modifican las mismas líneas de main («conflicto probable, no confirmado por Git»). En la demo, `batch` pone el límite en 5 y `retry` en 2 sobre la línea 1.
- **Confianza en la IA.** El informe explica qué valida el servidor e invita a comprobar cada cita, como recomendaba P1-3.

## Los 17 hallazgos de la auditoría

Comprobados contra el código actual, la suite y el navegador. El rediseño no reabre ninguno.

| ID | Estado | Comprobación |
| --- | --- | --- |
| P0-1 | Corregido en local | Última vista completa y captura fechada. Prueba de caída en `resources.test.mjs`. La nueva ruta de commits también usa la captura |
| P0-2 | **Pendiente externo** | Repo principal sin publicar, CI remota sin ejecutar, sin video ni validación con participantes |
| P1-1 | Corregido | Reserva por clave y cuotas por cliente, sesión y día. La prueba de concurrencia pasa |
| P1-2 | Corregido | Admisión previa a la sesión, limpieza horaria e índices (migración 0002) |
| P1-3 | Corregido en el alcance comprobable | Cifras, archivos, literales e instrucciones validados. La revisión semántica sigue siendo humana, y la interfaz lo indica |
| P1-4 | Corregido | 502 explícito y liberación de la reserva (prueba HTTP) |
| P1-5 | Corregido | Cobertura persistida y mostrada antes de aceptar |
| P1-6 | Corregido | README enlaza benchmark, protocolo y limitaciones. Ahora documenta también la vista de commits |
| P2-1 | Corregido | Redacción de URI, JWT y Slack. Se aplica también a los mensajes y diffs de commit (prueba nueva) |
| P2-2 | Corregido | CSP, `frame-ancestors`, `nosniff`. Playwright comprueba las cabeceras |
| P2-3 | Corregido | `fresh()` guarda los SHA antes de generar o aceptar |
| P2-4 | Corregido | Límite de 45 s con respuesta 504 |
| P2-5 | Corregido | Clave versionada por catálogo, política, modelo, prompt y huella |
| P2-6 | Corregido | Código de G1 retirado. Se prueban la clave y el lector reales |
| P2-7 | Corregido en local | Regresiones añadidas y Playwright en CI. La ejecución remota depende de P0-2 |
| P2-8 | Corregido | La prueba de recuperación ante una respuesta no JSON pasa |
| P2-9 | Corregido | Modelo, latencia y ancla `#diff-<sha256>` comprobados en Playwright |

## Riesgos y límites conocidos

- Un commit nuevo que no figure en la captura consume una petición a GitHub (con 60 por hora sin token). Después queda en caché 30 días.
- La señal de líneas compartidas usa los fragmentos del catálogo, de hasta 1000 caracteres. Si un fragmento está recortado, puede no detectar el solape.
- Las fechas de los commits son las del repositorio demo sintético.
- La validación factual es sintáctica: comprueba citas, cifras, archivos y literales, no el significado. En producción, el relevo real de `guide` presentó como añadida una línea de contexto ya existente, y aun así superó la validación. La interfaz pide revisar cada fragmento antes de aceptar.
- La transferencia solo cambia el responsable dentro de la sesión de DevRelay. No modifica permisos, ramas ni datos en GitHub. Cada visitante parte de los responsables iniciales.

## Capturas

[Escritorio](capturas/escritorio.png), [relevo](capturas/relevo.png), [commit](capturas/commit.png), [radar](capturas/radar.png), [móvil](capturas/movil.png) y [commit en móvil](capturas/movil-commit.png). Se generan con `CAPTURE_UI=1 OFFLINE_SMOKE=1 npm run test:browser`.

## Ajustes finales de texto

- «Sin inferencias respaldados» pasa a «Sin inferencias respaldadas», y los estados vacíos se redactan con concordancia («No se sugirieron pasos»).
- La vista de commit ya no afirma «diff completo». Los recortes (6000 caracteres por archivo de commit y 1000 por evidencia) se avisan con «Diff recortado: solo se muestra una parte de los cambios».
- Los límites de la IA y de la transferencia figuran en el informe, junto al botón de aceptar, en el historial y en «Cómo funciona».
- Contraste WCAG: los números de línea pasaron de 2,8–3,6:1 a 5,5–7,2:1. El separador de la cabecera pasó a 6:1. El texto secundario (`--muted`) ya superaba 7,7:1.

## Despliegue en producción (4 de diciembre de 2026, autorizado)

**Verificación previa.** Una sola cuenta en Wrangler (OAuth). La base `devrelay-ai-db` (`0f9dde3c…`) coincide con `wrangler.jsonc` y es distinta de `reclamoclaro-db`, que no se tocó. Solo estaba pendiente `0002_resources.sql`, que es aditiva (una tabla y tres índices). El paquete ocupa 149 KiB en gzip, por debajo del límite de 3 MiB del plan gratuito. Solo usa los bindings D1 y AI, sin funciones exclusivas de pago y sin secretos. Los 2 valores de `.dev.vars` no aparecen en el paquete ni en `dist`. Wrangler no expone el plan contratado con estos permisos, así que el plan gratuito se da por confirmado según la verificación de G2, sin volver a comprobarlo hoy.

**Recuperación preparada.** Para el Worker: `wrangler rollback 553be762-a4e3-4908-97a0-7a971524173b` (G2). Para la base, el marcador de Time Travel previo a la migración: `wrangler d1 time-travel restore devrelay-ai-db --bookmark=00000006-00000000-00005137-06c00d71fbea62476ba5cb7c6c679562`. Ninguno de los dos fue necesario.

**Ejecutado.** Se aplicó la migración 0002 en remoto (✅, sin pendientes). Se publicaron dos despliegues: `060c2eb7-e66f-4f39-98f3-0dbe3fd83b09` y **`6b59de05-f330-488f-9f9f-58352d9aef85`**, que incluye la corrección del validador. El 5 de diciembre la sustituyó `bf9a3dbb` (ver «Preparación de la entrega»).

| Verificación en https://devrelay-ai.jnsoluciones.workers.dev | Resultado |
| --- | --- |
| Cabeceras de documento | CSP, `frame-ancestors 'none'`, `X-Frame-Options: DENY`, `nosniff`, `Referrer-Policy` |
| Cabeceras y cookie de la API | CSP `default-src 'none'`, `nosniff`, `private, no-store`. Cookie `HttpOnly; Secure; SameSite=Lax` |
| Assets servidos | `index.html`, JS y CSS coinciden byte a byte con el build |
| Control de acceso | Commit sin sesión: 401. POST sin origen: 403. Límite de sesiones por cliente y hora: 429 |
| Playwright en Edge contra producción | Navegación, radar lado a lado con señal de línea compartida, visor de commit, corrección, reenvío, aceptación, persistencia tras recargar, sesión móvil aislada y sin desbordamiento horizontal: aprobado (2/2) |
| Generación real con Workers AI | Ver el apartado siguiente |

**Generación real.** Las tres ramas tenían ya un resultado real guardado, así que ningún flujo invocaba el modelo. Con autorización del responsable se añadió a la rama `guide` del repo demo el commit sintético `09bb4c2`, de «Eva (demo)», que solo modifica `README.md`. El primer intento desde la interfaz devolvió **502 explícito** tras dos salidas rechazadas: los pasos nombraban `batch.json` y `retry.json`, presentes en el propio fragmento. Se reprodujo el caso en una prueba, se corrigió el validador y se subió `policyVersion` a `validation-5`. El segundo intento **generó en vivo en 5047 ms** (`fromCache:false`), con un hecho citado en E001.

**Trazabilidad.** La versión `6b59de05` se desplegó desde el commit `a49b17e` (SHA posterior a la reescritura del autor). La captura de commits con `09bb4c2` se añadió después y entrará en el próximo despliegue. Mientras tanto, producción obtiene ese commit de GitHub y lo guarda en caché 30 días. El visor se verificó en producción con commits de la captura. La lectura en vivo de `09bb4c2` quedó sin comprobar porque el límite horario de sesiones (429) bloqueó las sesiones nuevas desde esta IP.

**Consumo de IA:** 3 llamadas reales en el día (contador global), de las 18 permitidas. No se hicieron pruebas de carga.

## Preparación de la entrega (sin publicar)

- **Repositorio:** árbol limpio y sin remoto. 54 archivos versionados. `.dev.vars*`, `.env*`, `.local/`, `.wrangler/`, `dist/` y los resultados de Playwright están ignorados y nunca se versionaron. No hay patrones de token ni claves privadas en todo el historial.
- **Dato personal:** con autorización, el autor de los 20 commits se reescribió con la dirección `noreply` de GitHub, y el correo personal ya no aparece en el historial. Copia previa en `.local/backup-antes-noreply.bundle`, que no se versiona. Los SHA citados en este documento son los posteriores a la reescritura.
- **README:** quedan actualizados el estado de producción, el radar y una sección de limitaciones y pendientes. Los enlaces relativos de README, STATUS y docs se comprobaron sin enlaces rotos.
- **Prueba intermitente corregida:** el paso del radar a la rama no esperaba la navegación. Tras la corrección, 5 ejecuciones consecutivas aprobadas.
- **Redespliegue autorizado (5 dic):** versión **`bf9a3dbb-50cb-4eef-84b4-8a108c31bbbb`**, con la captura de `09bb4c2`. Cabeceras y assets coinciden con el build. `GET /api/demo/commits/09bb4c2…` devuelve en producción el commit de «Eva (demo)» sobre `README.md`, lo que cierra la verificación del visor que estaba pendiente. Reversión: `wrangler rollback 6b59de05-f330-488f-9f9f-58352d9aef85`. No se usó IA.
- **CI remota:** `.github/workflows/ci.yml` ejecuta typecheck, pruebas Node, build y Playwright con Chromium en modo offline (`OFFLINE_SMOKE=1`). No necesita secretos, GitHub en vivo ni IA.

## Publicación (5 de diciembre de 2026, autorizada)

- **Antes del push:** el único correo en autores y committers es la dirección `noreply`. No aparece el correo personal en ningún commit ni diff, ni patrones de token o claves privadas en el historial. Ningún respaldo, `.local/`, `.dev.vars` ni `.env` está versionado. El remoto estaba vacío.
- **Repositorio:** [Jhosep20-code/DevRelayAI](https://github.com/Jhosep20-code/DevRelayAI), público, rama `main`.
- **CI remota:** la [ejecución 47515743699](https://github.com/Jhosep20-code/DevRelayAI/actions/runs/47515743699) sobre `feff98c` se aprobó en 55 s: `npm ci`, typecheck, pruebas Node, build, instalación de Chromium y Playwright offline. No requirió correcciones.
- **Acceso público sin autenticación:** el repositorio, su README, el repo demo, la aplicación y `GET /api/demo` responden con 200.
- **Pendientes reales:** el video (≤20 min, rostro visible) y la validación con participantes, sin respuestas comunicadas ni mediciones. Ningún resultado de entrevistas se ha inventado ni registrado.

