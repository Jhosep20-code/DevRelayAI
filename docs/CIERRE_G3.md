# G3 · Seguimiento de la auditoría

Alcance local al 4 de diciembre de 2026. La referencia independiente es la [auditoría de G2](AUDITORIA.md). Las pruebas de recursos usan D1 local y modelos simulados. Las capturas de GitHub y los resultados verificados proceden de G2.

| Hallazgo | Estado | Cambio y evidencia |
| --- | --- | --- |
| P0-1 | Corregido en local | D1 conserva la última vista completa. El arranque dispone de [una captura pública fechada](evidencias/github-demo.json). La prueba de caída en [resources.test.mjs](../tests/resources.test.mjs) conserva ramas e historial y rechaza generar y aceptar. El token GitHub es opcional y queda sin provisionar. |
| P0-2 | Pendiente externo | Publicar el repositorio principal requiere autorización. Quedan la ejecución de CI remota, el video con el responsable y los resultados de validación con usuarios. |
| P1-1 | Corregido en local | Cuatro sesiones concurrentes con la misma evidencia invocan una vez al modelo. D1 reserva la clave y contabiliza intentos por cliente, sesión y día global. [Pruebas de recursos](../tests/resources.test.mjs) |
| P1-2 | Corregido en local | Admisión antes de crear sesiones, tope de solicitudes, limpieza horaria e índices de caducidad. [Migración 0002](../migrations/0002_resources.sql) y [regresión de límites](../tests/resources.test.mjs) |
| P1-3 | Corregido en el alcance comprobable | Se rechazan cifras, archivos y literales reconocidos sin respaldo en las citas del hecho, además de instrucciones inseguras reconocidas. La comprobación semántica sigue requiriendo revisión humana. [Casos positivos y negativos](../tests/handoff.test.mjs) |
| P1-4 | Corregido en local | Dos respuestas inválidas producen 502. Se registra la categoría sin contenido del prompt y se libera la reserva. [Prueba HTTP](../tests/resources.test.mjs) |
| P1-5 | Corregido en local | El relevo conserva rutas omitidas, recortes y límites de archivos y commits. Los registros históricos sin cobertura muestran esa limitación. [Persistencia](../tests/resources.test.mjs) y [vista del receptor](../src/web/main.tsx) |
| P1-6 | Corregido | README enlaza el benchmark, el protocolo y las limitaciones. Los dos casos multiarchivo usan los HEAD publicados. [Protocolo actualizado](INVESTIGACION_Y_VALIDACION.md) |
| P2-1 | Corregido en local | Se redactan credenciales dentro de URI, JWT y tokens Slack antes de usar fragmentos. [Casos de redacción](../tests/github.test.mjs) |
| P2-2 | Corregido en local | CSP, protección contra marcos y nosniff en assets, CSP y nosniff en la API. [Cabeceras](../public/_headers) y [comprobación en navegador](../tests/browser/handoff.spec.mjs) |
| P2-3 | Corregido en local | La lectura estricta de referencias actualiza la caché antes de generar o aceptar. La vista marca los relevos que ya no corresponden al HEAD. [Rutas reales](../src/worker/app.mjs) |
| P2-4 | Corregido en local | El binding tiene un límite de espera de 45 segundos y responde 504. Una operación ya enviada puede seguir consumiendo su intento. [Timeout simulado](../tests/resources.test.mjs) |
| P2-5 | Corregido en local | La clave incluye catálogo, política, modelo, prompt, SHA y huella de evidencia y cobertura. [Clave de producción](../src/worker/resources.mjs) |
| P2-6 | Corregido en local | Se retiró el CLI de G1 y se comprueban la clave y el lector REST utilizados por la demo. [Invalidación](../tests/handoff.test.mjs) y [GitHub REST](../tests/github.test.mjs) |
| P2-7 | Corregido en local | Regresiones de caché verificada, caída de GitHub, concurrencia, aceptación y sesión caducada. Playwright está incluido en [CI](../.github/workflows/ci.yml). La ejecución remota queda pendiente con P0-2. |
| P2-8 | Corregido en local | Una respuesta inicial no JSON muestra un único error con opción de actualizar. [Prueba de recuperación](../tests/browser/handoff.spec.mjs) |
| P2-9 | Corregido en local | El informe muestra modelo y duración original disponibles y enlaza el diff fijado por SHA con el ancla del archivo. [Prueba de trazabilidad](../tests/browser/handoff.spec.mjs) |
