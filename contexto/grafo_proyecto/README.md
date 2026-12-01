# Grafo del proyecto

![Estado](https://img.shields.io/badge/grafo-vigente-23734a?style=flat-square) ![Actualizado](https://img.shields.io/badge/actualizado-1%20dic%202026-1d5fbf?style=flat-square)

Mapa jerárquico de NexusKM: áreas, módulos, bases y documentos de contexto con sus relaciones. La fuente de verdad es [grafo.json](grafo.json) (`nodos` con `padre` para la jerarquía y `relaciones` para dependencias). Se actualiza en cada cambio que afecte estructura, decisiones o entregables, junto con [contexto/seguimiento.md](../seguimiento.md).

```mermaid
flowchart TD
  N[NexusKM] --> C[contexto/]
  N --> K[backend + frontend]
  N --> D[database/]
  N --> O[scripts, tests, compose]
  N --> E[docs/ → entrega/]
  N --> A[NexusKM/ antecedentes]
  C --> PW[propuesta_wiki_repos<br/>IMPLEMENTADA]
  C --> GP[grafo_proyecto]
  K --> API[api.py] --> SV[service.py]
  SV -->|escribe primero| PG[(PostgreSQL)]
  SV -->|outbox| SY[synchronization.py]
  SY -->|proyecta| MG[(MongoDB)]
  SY -->|proyecta| NJ[(Neo4j)]
  FE[frontend] --> API
  TS[Tailscale<br/>share.ps1] -->|publica solo la app| API
  INS[instalar.cmd] --> O
  INS --> TS
  INS --> PWD
  PWD[passwords.py] -->|contraseña por persona| PG
  O -->|verifica| API
  PW -.se implementa en.-> WK[wiki.py]
  API --> WK
  WK -->|lee caché y solicita generación| DW[deepwiki-open<br/>Google Gemini]
  WK -->|crea borrador| SV
```

## Historial de actualizaciones

| Fecha | Cambio | Procedencia |
| --- | --- | --- |
| 1 dic 2026 | Depuración sin cambios de nodos: output/ fuera de Git, carpetas locales obsoletas a la Papelera | Solicitud del usuario |
| 1 dic 2026 | Nodo pruebas.aisladas (compose.test.yaml); arreglos de auditoría (37 nodos, 29 relaciones) | Corrección pedida por el usuario |
| 1 dic 2026 | deepwiki usa Google Gemini; wiki.py solicita la generación (36 nodos, 28 relaciones) | Decisión del usuario |
| 30 nov 2026 | Nodo instalador (36 nodos, 28 relaciones) | Solicitud del usuario |
| 30 nov 2026 | Nodos Tailscale y passwords.py (35 nodos, 24 relaciones); propósito: instancia privada por organización | Decisión del usuario |
| 30 nov 2026 | Se retira el nodo CI (33 nodos, 21 relaciones): no es requisito de la entrega | Decisión del usuario |
| 30 nov 2026 | Grafo movido a contexto/grafo_proyecto; nodos wiki.py, deepwiki y CI (34 nodos, 22 relaciones); propuesta pasa a IMPLEMENTADA; correcciones de outbox, login y health | Indicación del usuario y corrección de hallazgos |
| 30 nov 2026 | Creación del grafo con 31 nodos y 18 relaciones; nodo de la propuesta de wiki de repositorios en estado PROPUESTA | Solicitud del usuario de mantener una jerarquía actualizable |
