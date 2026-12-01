# Cambios de NexusKM

## 2026-12-01

- Auditoría del repositorio: límites en filas `steps`/`endpoints`/`threats` (un valor gigante ya no deja el documento bloqueado en el outbox).
- Límite de login con la IP real detrás de Tailscale (`forwarded_allow_ips` solo para redes privadas, sin aceptar una IP inventada en `X-Forwarded-For`); antes todas las peticiones compartían la IP de la pasarela de Docker.
- Exportación Markdown tolera filas de arreglos ajenos al tipo (antes 500).
- `scripts/test.ps1` usa un proyecto Compose aislado (`compose.test.yaml`) y ya no toca la instalación real.
- deepwiki-open fijado a un commit; lista de solicitudes en una sola consulta con tope de 200.
- Se retira `scripts/setup_env.py` (duplicaba la generación de `.env` de `start.ps1`).

## 2026-11-21

- Integración funcional de PostgreSQL, MongoDB y Neo4j con FastAPI e interfaz web.
- Alta, consulta, versiones, edición de borrador, baja lógica, revisión, publicación, impacto y auditoría.
- Permisos en servidor, comandos idempotentes, revisiones concurrentes y outbox durable.
- Correcciones del grafo: propietario aprobador, vigencia Q2, tercera propiedad de Rol, origen Documento en dependencias y pruebas T11–T13.
- Ocho entregables, diccionarios completos, manual, guion y evidencias actuales.
- 39 pruebas aprobadas; instalación nueva y reinicio sin sobrescritura verificados.
- Informe editable y PDF; presentación editable y PDF; paquete sin credenciales.

## 2026-11-18

- Migración del paquete previo y ZIP con inventario SHA-256.
- Contexto académico, propuesta de integración y revisión adversaria inicial.
- Repositorio público con referencia al chat retirada.

Los artefactos previos del grafo se conservan como antecedentes. Las marcas temporales y salidas actuales están bajo docs/pruebas/evidencias.
