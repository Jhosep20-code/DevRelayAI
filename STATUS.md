# Estado del proyecto

- 2026-12-03 · G1 y G2 aprobados. [Abrir DevRelay AI](https://devrelay-ai.jnsoluciones.workers.dev)
- GitHub /user confirmó Jhosep20-code. Se publicó únicamente [devrelay-demo](https://github.com/Jhosep20-code/devrelay-demo) desde un repo Git independiente. Cuatro refs verificadas por ls-remote, seis commits y tres autores sintéticos.
- batch y retry añaden un archivo de configuración y modifican limits.js; guide toca únicamente README.md. Los SHA de los dos casos del protocolo original siguen en el historial.
- Workers Free, modelo Llama 3.3 70B: [batch](docs/evidencias/demo-batch.json) en 5541 ms y [retry](docs/evidencias/demo-retry.json) en 5763 ms, un intento cada uno con g2.2.
- Revisión: cuatro hechos respaldados por cuatro citas en los dos snapshots. Una versión previa omitía comillas JSON; ahora se proporcionan campos estructurados y se rechazan literales de objeto ausentes del diff.
- Entrevistas a cargo del usuario por WhatsApp; respuestas pendientes.
- MVP local: React y Hono sobre Worker, migración D1 aplicada, sesiones privadas, perfiles ficticios, historial con corrección y reenvío, aceptación condicional y radar por rutas.
- Pruebas: typecheck y build aprobados, 11/11 pruebas Node (incluido D1), 2/2 pruebas Playwright en Edge. Wrangler deploy --dry-run empaquetó assets, DB y AI. Auditoría npm final sin avisos.
- Navegador: batch desde caché real; corrección → reenvío → aceptación; persistencia tras recarga y aislamiento en una segunda sesión móvil. guide generado en vivo desde la interfaz en 3006 ms, E001 coincide con el texto añadido al README.
- Producción en la cuenta Free confirmada, vía OAuth de Wrangler. Worker devrelay-ai versión `553be762-a4e3-4908-97a0-7a971524173b`, binding DB a la nueva devrelay-ai-db. Migración remota 0001_demo.sql aplicada y cero pendientes.
- Edge contra workers.dev: 2/2 pruebas públicas. guide generó en vivo en 5157 ms y E001 respalda «# Guía del lote». batch usó caché, se corrigió, reenvió y aceptó. Tras recargar, Luis conservó la rama; una sesión móvil independiente mantuvo a Ana e historial vacío.
- Cuota: 6 llamadas IA por sesión y 18 globales por día UTC. Ambos topes devolvieron 429 en D1 local antes de invocar el modelo. El contador global remoto registró una llamada tras las pruebas.
- Credenciales: cero secretos configurados en el Worker. El paquete y los tres assets se cotejaron con el secreto local; los archivos servidos por HTTPS coincidieron byte a byte con el build.
- G3-A local: respaldo completo fechado (incluido arranque frío), lectura estricta para generar/aceptar, TTL de 3 minutos, cuotas de sesiones/IP y exclusión concurrente por huella. Capturas de guide y ramas recuperadas del D1 local de G2.
- A: typecheck, build y 15 pruebas Node. Cuatro sesiones con un modelo simulado produjeron una sola inferencia; el fallo de GitHub conservó historial y radar.
- G3-B local: validación de citas, instrucciones y secretos; error 502 explícito, cobertura persistida y cabeceras para API y assets. Pruebas sobre el Worker real con D1 local, aceptación simultánea y sesión caducada.
- B: typecheck, build y 20/20 pruebas Node. Playwright en Edge: flujo de revisión completo y cabeceras aprobados; prueba optativa de IA en vivo omitida.
