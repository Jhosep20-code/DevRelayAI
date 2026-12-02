# DevRelay AI — Plan maestro V2.0

**Reto:** Full-Stack / Forward Deployed Engineer (FractalUp).
**Plazo interno:** 3 días (72 h transcurridas, aproximadamente 20–26 h efectivas).
**Hitos:** primer relevo real día 1; URL funcional antes de 48 h; código, documentación y video listos día 3. Día 4 reservado a preparación.
**Costo adicional objetivo:** S/ 0; sujeto a cuotas y pruebas. No activar servicios de pago.
**Estado:** propuesta, no producto validado. El PDF indica 96 h y contiene una mención contradictoria de 48 h; se planifica con el plazo comunicado por el reclutador (domingo 6 de diciembre, medianoche).

## 1. Alcance congelado

**Usuario:** desarrollador de un equipo remoto que necesita continuar una rama sin perder contexto. Hipótesis: los datos de GitHub permiten reconstruir contexto técnico y reducir el esfuerzo de relevo.

MVP obligatorio:
- Demo pública sin login ni instalación, con un repositorio público controlado y perfiles ficticios claramente marcados.
- AI Handoff: elegir rama y destinatario, generar relevo con commits/diffs/PR pertinentes; nota humana opcional. Mostrar hechos, inferencias, desconocidos y siguientes pasos sugeridos, con referencias verificables.
- Transferencia: aceptar cambia el responsable dentro de DevRelay; solicitar corrección no lo cambia. Historial básico y aviso de versión obsoleta.
- Collision Radar: coincidencias deterministas de archivos cambiados entre ramas activas; no implica conflicto Git confirmado.
- Persistencia, caché, límites de uso, pruebas, URL, README, evidencias y video.

**Fuera del MVP:** OAuth/GitHub App, repos privados o arbitrarios, chat, Kanban, tareas, notificaciones, análisis semántico avanzado, embeddings, microservicios, Docker obligatorio, WebSockets y facturación. No agregarlos aunque quede tiempo: usarlo para calidad.

## 2. Arquitectura y contratos mínimos

React + TypeScript + Tailwind (shadcn/ui solo si facilita) → un Cloudflare Worker que sirve SPA y API Hono → GitHub REST, D1 y Workers AI. Zod, Vitest, prueba de flujo crítico con Playwright si es viable, Git y CI mínimo (typecheck/test/build). Un repo de aplicación y otro de datos demo.

- GitHub: empezar por acceso público; si la cuota lo exige, token de lectura del repo demo como secreto del Worker. Repo permitido fijo en servidor; nunca aceptar URL/owner/repo arbitrarios del visitante. Sin escrituras en GitHub por la aplicación. Crear historial Git reproducible con tres perfiles sintéticos, caso positivo y negativo de colisión y PR reales si se dispone de acceso.
- D1: sesiones demo, responsables por rama, relevos, eventos/correcciones y caché. Cookie aleatoria HttpOnly, Secure en producción y SameSite; validar origen de mutaciones; expiración y límites. No confundir personajes simulados con autenticación real.
- API orientativa: GET /api/demo/repository, GET /api/demo/collisions, GET/POST /api/demo/handoffs, POST /api/demo/handoffs/:id/accept y /correction. Ajustar contratos por simplicidad sin perder aceptación.
- UI: una vista de repositorio/ramas, pantalla de relevo con evidencias y acciones, radar e historial integrado. Estados de carga, error, caché, cobertura parcial y obsolescencia. Responsive y accesible. No dashboard ornamental.

## 3. Lógica de negocio

1. Resolver SHA base/HEAD y snapshot de datos pertinentes. Vincular el relevo al snapshot. Identificar responsable actual y destinatario distinto.
2. Generar y enviar en estado PENDING. Receptor simulado acepta o pide corrección con motivo; registrar evento. CORRECTION_REQUESTED conserva al responsable actual; revisión/reenvío explícito.
3. Aceptar solo si coincide destinatario de la sesión, estado, responsable vigente y snapshot actual. Si está obsoleto, impedir aceptación y regenerar. Actualizar estado, responsable e historial de forma atómica/condicional; impedir doble aceptación. El cambio es exclusivamente interno, no modifica GitHub.
4. Radar: comparar cada rama activa con su base común respecto a main; intersectar rutas cambiadas. Excluir ramas integradas cuando se pueda determinar. Mostrar rama, archivo y evidencia; indicar comparación incompleta. No inferir propietario de rama a partir de cualquier autor de commit.

## 4. Motor IA y seguridad (prioridad del día 1)

- Probar Workers AI con diffs reales en español; verificar disponibilidad gratuita, cuota, latencia y salida JSON. Elegir modelo por resultados. ChatGPT Plus/Claude Pro son herramientas de desarrollo, no APIs gratuitas del producto.
- Construir catálogo E001… con identificadores, fragmentos y enlaces generados por servidor desde datos reales. El modelo solo selecciona IDs de ese catálogo. Validar con Zod y pertenencia de IDs; hechos e inferencias requieren evidencia. Validar relevancia manualmente: existencia del ID no garantiza respaldo factual.
- Diferenciar hecho, inferencia, contexto desconocido y próximo paso sugerido; no inventar motivos, decisiones, estado de pruebas o trabajo pendiente. La ausencia de evidencia no equivale a ausencia del trabajo.
- Excluir secretos, `.env*`, binarios, lockfiles, builds y archivos generados del prompt; redactar patrones de credenciales. Tratar Git/PR como entrada no confiable; no ejecutar instrucciones del contenido. No registrar tokens, prompts con secretos ni credenciales en frontend.
- Presupuesto de contexto por modelo: reservar salida e instrucciones, limitar por archivo y total; priorizar evidencia relevante, indicar archivos/diffs omitidos. Evitar múltiples llamadas salvo necesidad comprobada. Un reintento máximo de formato; error explícito si falla.
- Caché por repo, base/HEAD, huella de evidencia PR si se usa, versión de prompt/modelo. Mostrar fecha y si viene de caché. No presentar caché como inferencia en vivo. Si cuota agotada, usar únicamente resultados reales previamente generados y etiquetados; si no existen, mostrar error.
- Limitar llamadas por sesión/globalmente, validar entradas y tamaños, aislar estado entre visitantes. No habilitar acceso arbitrario ni usar pagos. Guardar secretos en bindings o `.dev.vars` excluido de Git. No desactivar permisos globales.

## 5. Ejecución — 3 días

| Día | Trabajo efectivo | Resultado / puerta de calidad |
|---|---|---|
| 1 | 6–8 h: prueba GitHub/AI y cuotas primero; demo Git, motor, validación, inicio de benchmark y entrevistas en paralelo. | G1: relevo generado con GitHub y Workers AI, JSON y referencias válidas; pruebas reales. Si falla, reducir entrada/probar alternativa gratuita compatible; no simular. |
| 2 | 8–10 h: UI, relevo/aceptación, radar, D1, aislamiento, caché, despliegue y pruebas de humo. | G2: URL pública antes de 48 h; flujo crítico completo. |
| 3 | 6–8 h: revisión de seguridad/IA, usabilidad, fixes, README, evidencias, video y verificación de permisos. | G3: congelar código y dejar entrega completa; no añadir funcionalidades. |

Si hay retraso, recortar acabado visual, PR no esenciales, animaciones, pruebas adicionales y documentación ornamental; conservar núcleo real, evidencias, transferencia, radar, seguridad y video. Reservar al menos 3 h del día 3 para documentación, grabación y contingencia. Si un bloqueo externo impide generar o desplegar, explicar exactamente qué falta y avanzar en trabajo local verificable. No fingir éxito. Día 4: preparación y envío dentro del plazo comunicado.

## 6. Validación y benchmark

Benchmark breve con fuentes oficiales fechadas de GitHub Copilot, Atlassian Rovo, Swarmia, LinearB y Loom. Comparar resumen de cambios, transferencia de responsabilidad, evidencia y radar; no afirmar exclusividad sin comprobar. Registrar enlaces y limitaciones.

Enviar tres preguntas a 3–5 desarrolladores reales, recoger respuestas en paralelo hasta día 3: cuándo pierden contexto, cómo entregan una rama y qué evidencia necesitan. No inventar respuestas. Anonimizar con consentimiento. Prueba pequeña: tres preguntas comparables sobre cambios, pendientes y evidencia con/sin DevRelay; medir tiempo y aciertos, informar muestra y método. Si no hay participantes, declarar validación pendiente. No prometer -50% ni generalizar.

Evaluación IA: usar casos de cambios simples, diffs parciales, IDs inválidos, contenido con instrucciones no confiables, y cambios posteriores al relevo. Registrar veracidad de afirmaciones, referencias válidas y limitaciones; distinguir tests automatizados de revisión humana.

## 7. Criterios de aceptación (Definition of Done)

- [ ] URL pública accesible sin registro; repo demo identificable y datos Git reales.
- [ ] Relevo generado con IA real; hechos/inferencias/desconocidos diferenciados; evidencia navegable y válida; IDs inexistentes rechazados.
- [ ] Diffs parciales, fallos del modelo y cuotas se muestran explícitamente; caché invalidada por snapshot/versión.
- [ ] Radar con caso positivo y negativo; advertencia no presentada como conflicto confirmado.
- [ ] Aceptar cambia responsable e historial; corregir no cambia responsable; doble aceptación/obsolescencia rechazadas.
- [ ] Aislamiento de sesiones probado; sin secretos en repo/frontend; mutaciones y consumo limitados.
- [ ] Typecheck, tests y build ejecutados; pruebas de humo en URL real. Registrar todo fallo pendiente.
- [ ] README con ejecución, demo, arquitectura, IA, seguridad, limitaciones; benchmark y validación con evidencias reales.
- [ ] Video ≤20 min, rostro visible todo el tiempo, pantalla compartida; permisos/enlaces comprobados desde ventana privada.

## 8. Desarrollo eficiente con Codex + Claude

Codex implementa en local; ChatGPT dirige decisiones y preparación; Claude Sonnet audita solo hitos/diffs críticos. Un escritor a la vez. Sin subagentes/MCP adicionales inicialmente. Usar razonamiento High cuando esté disponible para integración y lógica; bajar esfuerzo en tareas mecánicas si conviene; aumentar solo ante bloqueo complejo. No asumir uso ilimitado ni comprar créditos sin permiso.

Una instrucción por hito, reutilizar STATUS.md, evitar repetir plan, imprimir archivos enteros o hacer escaneos exhaustivos sin motivo. Pruebas proporcionales y commits pequeños; resumen máximo 8 líneas. Antes de cambiar sesión actualizar STATUS.md (máx. 30 líneas). Auditoría Claude al terminar G1/G2 solo si hay riesgo crítico y una final G3; pedir hallazgos P0/P1/P2, no reimplementación.

Estructura sugerida (crear solo cuando sea necesario):
```
AGENTS.md / CLAUDE.md / STATUS.md / README.md
docs/PLAN_MAESTRO.md
docs/INVESTIGACION_Y_VALIDACION.md
src/web/  src/worker/  src/shared/
migrations/  tests/  .github/workflows/ci.yml
package.json  wrangler.jsonc  vite.config.ts
```

## 9. Entrega y defensa

PDF: prototipo (URL o instrucciones), evidencias y video. Enviar a talento.fractalup@gmail.com, asunto `Nombre completo | Programador FullStack`. No publicar secretos, entrevistas identificables ni credenciales. El video debe mostrar rostro bien iluminado todo el tiempo y pantalla compartida con desarrollo/configuración y demo.

Guion sugerido 16–18 min: problema/usuario (2), benchmark (2), solución/UI (2), demo real y cambio de responsable/radar (5), arquitectura/IA/seguridad (3), SDLC/pruebas/limitaciones (3), cierre (1). Preparar el día 4: explicar código, por qué un Worker, por qué GitHub, catálogo de evidencias, límites del LLM, colisión vs conflicto, caché y qué faltaría para producción. No presentar hipótesis como resultados.
