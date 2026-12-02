# DevRelay AI — instrucciones para Codex

- Objetivo: entregar un MVP en 72 h, desplegado antes de 48 h. Alcance y criterios: `docs/PLAN_MAESTRO.md`; progreso: `STATUS.md`. Lee estos al iniciar; después consulta solo lo pertinente.
- Codex implementa; Claude audita sin editar. Un solo agente de escritura. Trabaja por hitos, reutiliza código, evita dependencias, herramientas y refactorizaciones innecesarias.
- Prioridad: GitHub real → IA verificable → relevo y radar → UI → pruebas y entrega. No OAuth, chat, Kanban ni funcionalidades fuera del plan.
- No inventes pruebas, resultados, fuentes o entrevistas. No declares éxito sin verificar. Ejecuta pruebas proporcionales y conserva evidencia breve; nunca muestres secretos.
- Repo demo fijo y público; GitHub solo lectura desde servidor. Aísla sesiones, valida entradas y evidencias, limita consumo. No pagues, publiques, cambies permisos ni ejecutes acciones externas sensibles sin autorización.
- Avanza de forma autónoma en tareas locales reversibles; pregunta solo por bloqueos o decisiones externas. No uses subagentes en paralelo ni revises todo el repo en cada turno.
- Cierra cada hito con `STATUS.md` actualizado (máx. 30 líneas), pruebas y pendientes; respuesta final máx. 8 líneas. Commits pequeños tras validación; no incluyas secretos.
