# DevRelay AI

[![Verificar MVP](https://github.com/Jhosep20-code/DevRelayAI/actions/workflows/ci.yml/badge.svg)](https://github.com/Jhosep20-code/DevRelayAI/actions/workflows/ci.yml)

[Abrir la demo pública](https://devrelay-ai.jnsoluciones.workers.dev) · [Código fuente](https://github.com/Jhosep20-code/DevRelayAI) · [Repositorio demo](https://github.com/Jhosep20-code/devrelay-demo)

Demo sin login para continuar una rama con un resumen en español, consultar los cambios que lo respaldan y transferir la responsabilidad entre perfiles ficticios. El Worker lee exclusivamente [Jhosep20-code/devrelay-demo](https://github.com/Jhosep20-code/devrelay-demo).

## Ejecutar en local

Con Node 24 y Git instalados, ejecuta:

```sh
npm ci
npm run dev
```

Abre la URL local que muestra Wrangler. El comando compila React y Tailwind y aplica la migración al emulador D1. GitHub requiere acceso a Internet. Para una inferencia nueva en desarrollo, configura `CLOUDFLARE_ACCOUNT_ID` y `CLOUDFLARE_API_TOKEN` de Workers AI en `.dev.vars` con la cuenta Workers Free. En producción el Worker utiliza el binding AI.

## Probar un relevo

1. Abre **batch** con el perfil de Ana. Revisa los commits y la coincidencia de `limits.js` con **retry**. La rama **guide** cambia otro archivo.
2. Selecciona a Luis y genera el relevo. Sigue E001 y E002 hasta los fragmentos y el diff por SHA. Para los dos snapshots multiarchivo verificados se reutiliza la inferencia real fechada y etiquetada como caché.
3. Cambia al perfil de Luis. Solicita una corrección con motivo, vuelve a Ana, añade una nota y reenvía. El historial conserva la versión anterior.
4. Como Luis, acepta. La rama cambia de responsable dentro de tu sesión. Una ventana privada empieza con los responsables iniciales. La aceptación vuelve a leer los SHA en GitHub y bloquea versiones obsoletas.

La portada indica a cada perfil su siguiente paso. Commits, archivos y diffs se consultan dentro de la aplicación, con números de línea. Los diffs se recortan a 6000 caracteres por archivo de commit y a 1000 por evidencia, y la interfaz avisa del recorte: `GET /api/demo/commits/:sha` solo admite SHA de las ramas comparadas, aplica la misma política de exclusión y redacción que el catálogo y guarda el resultado 30 días por SHA. Una [captura fechada de los commits](docs/evidencias/github-commits.json) cubre el arranque sin GitHub. El radar muestra los dos cambios del archivo compartido lado a lado y señala las líneas de main que ambas ramas modifican. Es una señal determinista, no un conflicto confirmado por Git.

## Arquitectura y límites

React consume la API Hono del mismo Worker. D1 guarda las sesiones, los responsables, las versiones de relevo, las decisiones, la caché y las cuotas. La aceptación condiciona la transición al destinatario, al estado y al responsable vigente. Un trigger actualiza al responsable en la misma transacción.

El radar intersecta rutas de ramas activas comparadas con su base común. Las rutas coincidentes muestran ambos cambios lado a lado. El motor limita cada entrada a seis fragmentos de hasta 1000 caracteres y valida el esquema y las citas. La nota humana viaja con el relevo y queda fuera del prompt y de la caché compartida.

La aplicación conserva la última comparación completa en D1 y tiene una captura inicial fechada. Si GitHub falla, muestra esa copia junto al historial privado. Al generar o aceptar exige verificar los SHA en GitHub. Las referencias se reutilizan durante tres minutos para la lectura. El Worker admite un secreto opcional `GITHUB_READ_TOKEN` de solo lectura para el repositorio demo.

Las sesiones caducan a las 24 horas y admiten 120 mutaciones. Por dirección de cliente se admiten 90 solicitudes por minuto, ocho sesiones por hora y seis llamadas de IA al día. La aplicación limita las sesiones nuevas a 240 diarias y las llamadas de IA a seis por sesión y 18 globales al día UTC, incluidos reintentos. D1 reserva la generación por huella de evidencia para evitar llamadas duplicadas. Las redes compartidas comparten límites.

Los controles cotejan números, rutas y literales reconocidos con los fragmentos citados, aplican filtros de instrucciones y redactan patrones de secretos. Un fragmento puede contener el número correcto y aun así no respaldar la interpretación del modelo. El receptor debe cotejar el sentido del cambio y su cobertura antes de aceptar. Una respuesta inválida tras dos intentos devuelve 502.

## Verificación

```sh
npm run typecheck
npm test
npm run build
npm run test:browser
```

Playwright usa Chromium instalado mediante `npx playwright install chromium` o el canal indicado en `PLAYWRIGHT_CHANNEL` (por ejemplo, `msedge`). La prueba inicia un Worker local, recorre el relevo y comprueba una segunda sesión en tamaño móvil. Para regenerar las evidencias multiarchivo con Workers Free, ejecuta `node --env-file=.dev.vars scripts/check-demo.mjs`.

Para probar el flujo con las capturas locales, establece `OFFLINE_SMOKE=1` al ejecutar `npm run test:browser`. El banco de pruebas arranca D1 aislado y utiliza los resultados reales guardados. La demo pública ejecuta G3, versión `bf9a3dbb`. La [revisión final](docs/REVISION_FINAL.md) recoge la verificación en producción y los pasos de recuperación.

El [benchmark y protocolo de validación](docs/INVESTIGACION_Y_VALIDACION.md) distinguen lo documentado de lo pendiente de medir. La [validación final](docs/VALIDACION_FINAL.md) registra comandos y resultados de la entrega. Consulta el [seguimiento de los hallazgos](docs/CIERRE_G3.md) y el [estado de entrega](STATUS.md). Los números de commit de los documentos son los originales: ver [equivalencias](docs/COMMITS.md).

## Limitaciones y pendientes

- La validación de la IA es sintáctica: comprueba citas, cifras, rutas y literales, pero no el significado. En producción, un relevo real describió como añadida una línea de contexto ya existente. El receptor debe revisar cada fragmento.
- La transferencia cambia el responsable solo dentro de la sesión de DevRelay. No modifica permisos ni ramas en GitHub. Los perfiles son ficticios y no hay autenticación real.
- Solo se lee un repositorio demo fijo y público. Los diffs se recortan (1000 caracteres por evidencia y 6000 por archivo de commit) y la interfaz avisa del recorte.
- Las cuotas son compartidas por dirección de cliente: varias personas en la misma red comparten límites.
- Validación con usuarios: sin respuestas ni mediciones al 4 de diciembre de 2026 ([protocolo](docs/INVESTIGACION_Y_VALIDACION.md)).
- Pendiente de entrega: el video y la validación con participantes. Repositorio público y CI remota en verde desde el 5 de diciembre de 2026.

