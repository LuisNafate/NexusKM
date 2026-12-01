# Seguimiento de NexusKM

**Actualización:** 21 de noviembre de 2026. **Entrega anunciada:** 27 de noviembre de 2026.

| Entregable | Estado y evidencia |
| --- | --- |
| 1 Propuesta | Completo: usuarios, problema, alcance y 12 RFI; docs/01-propuesta.md |
| 2 Modelado | Completo: conceptual, SQL, Mongo y grafo; diccionarios y 33 relaciones con min/max |
| 3 Arquitectura | Completo: stack, responsabilidades, consistencia eventual y comparación |
| 4 Bases | Implementadas y ejecutadas: PostgreSQL, MongoDB y Neo4j; reconstrucción verificada |
| 5 Catálogo | Completo: operaciones, validaciones, errores, 5 SQL, 4 Mongo y 9 Cypher |
| 6 Backend | Implementado: API, servicios, repositorios, permisos y OpenAPI |
| 7 Aplicación | Verificada: login, impacto, CRUD documental, publicación, auditoría y móvil |
| 8 Pruebas y manual | 51 pruebas aprobadas el 1 dic (39 el 21 nov), recuperación y concurrencia; manual y evidencias actuales |

[Índice y enlaces de los ocho entregables](../docs/README.md). [Artefactos para entregar](../entrega/). [Guion de demostración](../docs/demo.md).

## Decisiones y procedencia

| Fecha | Hecho o decisión | Procedencia |
| --- | --- | --- |
| 16 nov | Guía, anuncio y clase organizados | Material del profesor |
| 18 nov | Tema NexusKM, migración de 33 archivos y ZIP | Solicitud del usuario; comparación SHA-256 |
| 18 nov | Repositorio público y retirada de referencia al chat | Autorización expresa del usuario |
| 21 nov | Completar entregables y aplicación integrada | Solicitud del usuario |
| 21 nov | PostgreSQL, MongoDB, Neo4j, FastAPI, interfaz local y Compose | Decisión de implementación razonada en docs/03-arquitectura.md |
| 21 nov | Aprobación del propietario por identidad exacta, baja lógica y outbox | Resolución de revisión adversaria y reglas del dominio |
| 21 nov | Nueva copia de guía idéntica por SHA-256 | Archivo aportado por el usuario |
| 26 nov | Póster ETEIA v13 en PPTX y PDF | Plantilla institucional, revisión crítica de v12 y [comprobaciones del cartel](revision_adversaria.md) |
| 26 nov | Copia corregida del póster activo de Google | Versión elegida por el usuario, exportación a PPTX y observaciones de revisión incorporadas |
| 26 nov | Revisión de redacción centrada en los tres modelos de bases de datos | Se recuperó el título del equipo y se ajustó el texto a partir de la observación de Luvia. [Versión editable](../entrega/NexusKM_Poster_ETEIA_enfoque_bases_de_datos.pptx) y [PDF](../entrega/NexusKM_Poster_ETEIA_enfoque_bases_de_datos.pdf). |
| 26 nov | Ajustes puntuales sobre la presentación original | Se conservó la redacción del equipo donde funcionaba y se corrigieron ambigüedades, conteos, rótulos y referencias. [PowerPoint](../entrega/NexusKM_Poster_ETEIA_ajustes_puntuales.pptx) y [PDF](../entrega/NexusKM_Poster_ETEIA_ajustes_puntuales.pdf). |
| 26 nov | Ajuste de legibilidad del póster | Se retiró la nota opcional de correspondencia, se mejoró el contraste de cifras y se acomodaron las cinco referencias con enlaces completos. [PowerPoint](../entrega/NexusKM_Poster_ETEIA_legible.pptx) y [PDF](../entrega/NexusKM_Poster_ETEIA_legible.pdf). |
| 27 nov | Cartel definitivo aprobado e informe final LaTeX | El usuario confirmó el [cartel definitivo](../entrega/NexusKM_Poster_ETEIA_aprobado.pptx). La guía adjunta coincide por SHA-256 con la copia del proyecto. El [informe final](../entrega/NexusKM_Informe_Final.pdf) usa la evidencia del 21 de noviembre y cubre los ocho entregables. |
| 30 nov | Grafo JSON para recuperar contexto | [Índice del proyecto](grafo_proyecto.json) con nodos y relaciones, fuentes y puntos de entrada por tema. |
| 30 nov | Identidad visual NexusKM aplicada a la aplicación | Logotipo propio, paleta pastel y recorrido de impacto rediseñado. La [documentación de la aplicación](../docs/07-aplicacion.md) registra el alcance y la verificación. |
| 30 nov | Portada interactiva y selector de acceso con IDs | La portada explica la consulta de Inventory API. La aplicación queda en `/app`; **Sincronización** permanece reservada a Administración. |
| 30 nov | Alta de usuarios, notas y búsqueda de contenido | Administración crea cuentas con contraseña propia. Documentos admite lotes de texto como borradores y relaciona resultados por palabras y permisos. Se ejecutaron 41 pruebas de integración en volúmenes aislados, incluidas las dos nuevas. |
| 27 nov | Informe final de 15 páginas añadido al remoto | Commit b6f109a de una persona del equipo |
| 30 nov | Grafo jerárquico del proyecto en contexto/grafo_proyecto/, actualizado en cada cambio | Solicitud del usuario |
| 30 nov | Propuesta de wiki automática de repositorios (DeepWiki), estado PROPUESTA | Idea del usuario; contexto/propuesta_wiki_repos.md |
| 30 nov | Grafo movido a contexto/grafo_proyecto/ | Indicación del usuario |
| 30 nov | Outbox ya no bloquea otros documentos ante un fallo; login limitado a 5 fallos/15 min; /health con pending_sync | Hallazgos de la revisión del 30 nov, corrección pedida por el usuario |
| 30 nov | CI descartado: no es requisito de la entrega y scripts/test.ps1 ya verifica | Decisión del usuario |
| 30 nov | Propósito: instancia privada por organización; acceso por Tailscale (scripts/share.ps1, -Public para Funnel); Vercel descartado | Decisión del usuario |
| 30 nov | Contraseña propia por persona (scripts/passwords.py) y cambio desde la interfaz | Hallazgo de la revisión de uso multiusuario |
| 30 nov | Instalador instalar.cmd / scripts/install.ps1: requisitos, servicios, deepwiki opcional, contraseñas y Tailscale; ps1 con BOM para acentos en PowerShell 5.1 | Solicitud del usuario |
| 30 nov | Integración deepwiki-open: importar wiki como borrador, regenerar como versión, exportar MD/PDF | Solicitud del usuario |
| 1 dic | IA de deepwiki por API de Google Gemini; Ollama como opción secundaria; NexusKM lanza la generación si falta la wiki | Decisión del usuario; clave temporal en .env local, fuera de Git |
| 1 dic | Arreglos de auditoría: límites de contenido, IP real en login, export MD, pruebas aisladas (compose.test.yaml), deepwiki fijado, solicitudes sin N+1, setup_env.py retirado | Auditoría pedida por el usuario; corrección pedida por el usuario |
| 1 dic | Depuración: output/ ignorado completo; .runtime, .taste-skill y cachés enviados a la Papelera; README con la estructura vigente | Solicitud del usuario |
| 1 dic | Rama feat/interfaz-portada fusionada en main: portada, identidad visual, alta de usuarios y subida de archivos junto con wiki, contraseñas por persona y auditoría | Elección del usuario |

## Evidencia actual

Entorno Docker Desktop en Windows, puertos de host 55432, 57017, 57687/57474 y app 58000. Base Neo4j aislada `neo4j`; no se modificó la instancia histórica nahl-1. Los comandos están en scripts/ y en el manual; versiones, fechas y resultados en docs/pruebas/evidencias.

La carga inicial es 63 nodos y 87 relaciones, 3 agregados y 3 documentos SQL. Después del ensayo UI hay 65 nodos y 90 relaciones, 4 agregados y 4 documentos SQL, 3 activos. La diferencia corresponde a historial de un borrador dado de baja y SOL-001 publicada, no a duplicación accidental. Las 39 pruebas crean y limpian sus propios IDs.

Se verificaron claves, rollback, validación documental, constraints, consultas positivas y negativas, permisos, concurrencia, idempotencia, aprobación, publicación y recuperación de un fallo inyectado. Un proyecto Compose separado con volúmenes vacíos reconstruyó las bases y conservó conteos y fechas después del reinicio.

Ejecución actual del 30 de noviembre de 2026: Docker Desktop en Windows, `scripts/start.ps1` y `scripts/test.ps1`; 45 pruebas aprobadas (39 previas y 6 nuevas de outbox, login, health y wiki) en docs/pruebas/evidencias/pytest.xml. `/api/health` devolvió healthy con `pending_sync` 0. Segunda ejecución del mismo día tras contraseñas por persona: 47 pruebas aprobadas. Tercera ejecución (1 dic, madrugada) tras el instalador: 47 pruebas aprobadas; las pruebas ya no dependen de contraseñas reales (tokens firmados y restauración del hash). `scripts/install.ps1 -Share None -SkipWiki` terminó con código 0, asignó 6 contraseñas (la nueva entra con 200, la demo recibe 401) y repetirlo no las cambia. Los scripts de Tailscale se validaron solo por sintaxis; no se activó Serve ni Funnel. El perfil `wiki` de deepwiki-open no se levantó en esta ejecución; la importación se probó con la respuesta de `wiki_cache` simulada.

Ejecución del 1 de diciembre de 2026 tras los arreglos de auditoría: Docker Desktop en Windows, `scripts/test.ps1` en el proyecto aislado `nexuskm-test` (`compose.test.yaml`, volúmenes vacíos, sin puertos de host); 51 pruebas aprobadas (47 previas, 3 nuevas de la auditoría —fila gigante rechazada con 422, exportación Markdown con filas ajenas al tipo y X-Forwarded-For no falsificable— y 1 de la sesión paralela de deepwiki), 0 fallos, en docs/pruebas/evidencias/pytest.xml. Los volúmenes de prueba se eliminaron al terminar y `nexuskm-integrado` siguió en ejecución sin interrupción. No se verificó en vivo que Tailscale envíe `X-Forwarded-For`.

Ejecución del 1 de diciembre de 2026 tras fusionar feat/interfaz-portada en main: Docker Desktop en Windows, `docker compose --profile wiki up -d --build` y `scripts/test.ps1` (proyecto aislado `nexuskm-test`); 53 pruebas aprobadas, 0 fallos, en docs/pruebas/evidencias/pytest.xml. `/api/health` devolvió healthy con `pending_sync` 0; `/` y `/app` responden 200. En el `.env` local, `NEO4J_BOLT_PORT` pasó a 57787 porque Windows reserva 57637–57736. No se probó la interfaz en navegador.

## Información administrativa por completar

La hora y el canal exactos de envío y cualquier rúbrica adicional dependen del equipo y del profesor. El repositorio y los archivos están preparados para el envío académico. El alcance de las extensiones se documenta en la propuesta.

## Póster ETEIA del 23 de noviembre

El usuario proporcionó la guía y la plantilla institucionales, los tres nombres del equipo y la afiliación oficial, registrados en la [ficha del tema](tema.md). El [póster PDF](../entrega/NexusKM_poster_ETEIA.pdf) sintetiza las pruebas del 21 de noviembre, presenta la captura de impacto y conserva el formato vertical de 60 × 90 cm. El QR dirige al repositorio público del proyecto.

En la revisión del mismo día, el usuario pidió respetar la composición de la plantilla y ocupar sus espacios con figuras propias. Se recuperaron la tipografía Century Gothic y las dos columnas originales. Las figuras muestran el recorrido de impacto, la integración de las tres bases y el ensayo de recuperación. La gráfica usa la mediana y el p95 de las tres operaciones HTTP registradas en la verificación del 21 de noviembre.
