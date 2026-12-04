# Revisión final · rediseño y cierre local

Fecha: 4 de diciembre de 2026 · Base `b3752e4` (G3 técnico) más el rediseño sin confirmar que dejó Codex. Todo es local: no se desplegó, no se publicó el repositorio principal y no se consumió cuota de Workers AI.

## Verificación ejecutada

| Comprobación | Resultado |
| --- | --- |
| `npm run typecheck` | Aprobado |
| `npm test` | 22/22 (20 previas y 2 nuevas sobre commits) |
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

- Producción sigue en G2. G3 y este rediseño requieren aplicar la migración `0002` y desplegar, con autorización.
- Un commit nuevo que no figure en la captura consume una petición a GitHub (con 60 por hora sin token). Después queda en caché 30 días.
- La señal de líneas compartidas usa los fragmentos del catálogo, de hasta 1000 caracteres. Si un fragmento está recortado, puede no detectar el solape.
- Las fechas de los commits son las del repositorio demo sintético.

## Capturas

[Escritorio](capturas/escritorio.png), [relevo](capturas/relevo.png), [commit](capturas/commit.png), [radar](capturas/radar.png), [móvil](capturas/movil.png) y [commit en móvil](capturas/movil-commit.png). Se generan con `CAPTURE_UI=1 OFFLINE_SMOKE=1 npm run test:browser`.
