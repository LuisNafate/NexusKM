# Propuesta: wiki automática de repositorios

**Fecha:** 30 de noviembre de 2026. **Estado:** PROPUESTA, no implementada. **Procedencia:** idea del usuario (cambiar `github.com` por `deepwiki.com` para obtener documentación de un repo sin docs).

## Problema

Muchos servicios del inventario técnico solo tienen repositorio y no documentación. NexusKM ya modela `Repositorio`, `Componente` y `Documento` en Neo4j y versiona contenido en MongoDB, pero el contenido se escribe a mano.

## Qué existe (investigado el 30 nov 2026)

| Opción | Cómo funciona | Pros | Contras |
| --- | --- | --- | --- |
| [DeepWiki](https://deepwiki.com) (Cognition) | `github.com/org/repo` → `deepwiki.com/org/repo` | Gratis, sin login, wiki multipágina con diagramas | Solo repos públicos indexados; sin API REST oficial para exportar |
| [DeepWiki MCP](https://docs.devin.ai/work-with-devin/deepwiki-mcp) | Servidor `https://mcp.deepwiki.com/mcp` con `read_wiki_structure`, `read_wiki_contents`, `ask_question` | Acceso programático y sin login; devuelve Markdown | Depende de un servicio externo; repos privados requieren Devin de pago |
| [deepwiki-open](https://github.com/AsyncFuncAI/deepwiki-open) (MIT) | Next.js + FastAPI autohospedado; clona, crea embeddings y genera con el LLM elegido | Repos privados con token, código no sale de tu infraestructura | Otro servicio que operar y costo de LLM |

## Propuesta

Un comando `Generar wiki` sobre un `Repositorio` del grafo que crea un **borrador** documental, reutilizando el flujo existente (borrador → revisión → publicación):

1. **Entrada:** URL de GitHub. Se valida con regex `^https://github\.com/[\w.-]+/[\w.-]+$` (frontera de confianza).
2. **Fuente:** cliente MCP contra `mcp.deepwiki.com` (`read_wiki_structure` + `read_wiki_contents`). Si el repo es privado o no está indexado, se ofrece el enlace `deepwiki.com/org/repo` o deepwiki-open como alternativa autohospedada.
3. **Almacenamiento:** se llama a `create_document`/`create_version` del servicio actual; el Markdown va al agregado de MongoDB y Neo4j enlaza `Documento -DOCUMENTA-> Repositorio` por outbox. Se guardan `commit`/fecha de origen para saber si está desactualizada.
4. **Actualizable:** botón `Regenerar` crea una **nueva versión** (no sobrescribe); el historial de versiones ya existente sirve de diff.
5. **Descarga:** `GET /api/versions/{id}/export?format=md` devuelve el Markdown tal cual; `format=pdf` lo convierte (p. ej. con `markdown` + WeasyPrint, o en el navegador con `window.print()` y CSS de impresión para no añadir dependencias).
6. **Gobernanza:** el texto generado por IA entra como BORRADOR con marca `origen=DEEPWIKI` y exige la misma revisión técnica antes de publicarse. Nunca se publica automáticamente.

## Fuera de alcance inicial

Sincronización automática por webhook, repos de GitLab/Bitbucket y preguntas libres (`ask_question`) desde la interfaz.

## Riesgos

Contenido generado puede ser incorrecto (mitigado por revisión obligatoria); el servicio externo puede cambiar o caer (cola outbox + reintento); enviar URLs de repos privados a un tercero (permitir solo públicos o deepwiki-open).
