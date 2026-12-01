"""Importa wikis generadas por deepwiki-open como borradores gobernados y exporta versiones a Markdown."""
import os
import re
from datetime import datetime, timedelta, timezone

import httpx

from backend.errors import DomainError

REPO_URL = re.compile(r"^https://github\.com/([A-Za-z0-9_.-]+)/([A-Za-z0-9_.-]+?)(?:\.git)?/?$")


def parse_repo_url(url):
    match = REPO_URL.match(url.strip())
    if not match or match.group(2) in (".", ".."):
        raise DomainError(422, "Usa una URL pública de GitHub con la forma https://github.com/organizacion/repositorio.")
    return match.group(1), match.group(2)


def deepwiki_call(method, path, **kwargs):
    base = os.getenv("DEEPWIKI_URL", "").rstrip("/")
    if not base:
        raise DomainError(503, "Configura DEEPWIKI_URL e inicia deepwiki-open con docker compose --profile wiki up -d.")
    try:
        response = httpx.request(method, base + path, timeout=15, **kwargs)
        response.raise_for_status()
        return response.json()
    except (httpx.HTTPError, ValueError):
        raise DomainError(502, "deepwiki-open no respondió. Inicia el perfil wiki y vuelve a intentarlo.") from None


def fetch_wiki(owner, repo, language):
    """Devuelve la wiki en caché; si no existe, pide a deepwiki-open que la genere y avisa para reintentar."""
    params = {"owner": owner, "repo": repo, "repo_type": "github", "language": language}
    cache = deepwiki_call("GET", "/api/wiki_cache", params=params)
    if cache:
        return cache
    task = deepwiki_call("POST", "/wiki/tasks", json={
        "repo_url": f"https://github.com/{owner}/{repo}", "type": "github", "owner": owner, "repo": repo,
        "language": language, "provider": os.getenv("DEEPWIKI_PROVIDER", "google"),
        "model": os.getenv("DEEPWIKI_MODEL") or None,
    })
    if task.get("from_cache"):
        cache = deepwiki_call("GET", "/api/wiki_cache", params=params)
        if cache:
            return cache
    raise DomainError(409, f"deepwiki-open está generando la wiki de {owner}/{repo} (estado: {task.get('status', 'pendiente')}). "
                           "Vuelve a importar en unos minutos.")


def clip(text, limit):
    text = (text or "").strip()
    return text if len(text) <= limit else text[: limit - 30].rstrip() + "\n\n[contenido recortado]"


def wiki_content(cache, repo_url):
    """Convierte WikiCacheData de deepwiki-open al contenido RUNBOOK de NexusKM (máx. 30 secciones)."""
    structure = cache.get("wiki_structure") or {}
    generated = cache.get("generated_pages") or {}
    pages = [generated.get(page["id"], page) for page in structure.get("pages", [])]
    sections = [
        {"heading": clip(page.get("title") or page.get("id"), 120), "body": clip(page.get("content"), 10000)}
        for page in pages if len((page.get("content") or "").strip()) >= 3 and len((page.get("title") or page.get("id") or "").strip()) >= 2
    ]
    if not sections:
        raise DomainError(422, "La wiki de deepwiki-open no tiene páginas con contenido.")
    omitted = len(sections) - 30
    summary = structure.get("description") or structure.get("title") or ""
    summary = f"Wiki generada con IA por deepwiki-open desde {repo_url}. {summary}"
    if omitted > 0:
        summary += f" Se omitieron {omitted} páginas por el límite de 30 secciones."
    return {
        "summary": clip(summary, 2000),
        "sections": sections[:30],
        "steps": [{
            "title": "Revisar contenido generado por IA",
            "instruction": f"Contrastar cada sección con el repositorio {repo_url} antes de enviar a revisión.",
        }],
    }


def wiki_document(cache, repo_url, owner, repo, person_id, project_id):
    title = clip(f"Wiki {owner}/{repo}", 160)
    return {
        "title": title,
        "kind": "RUNBOOK",
        "classification": "INTERNO",
        "owner_id": person_id,
        "project_id": project_id,
        "number": "1.0",
        # fecha fija por día para que reintentar con la misma Idempotency-Key repita el mismo cuerpo
        "expires_at": (datetime.now(timezone.utc) + timedelta(days=180)).replace(
            hour=23, minute=59, second=0, microsecond=0).isoformat(),
        "content": wiki_content(cache, repo_url),
    }


def to_markdown(document, version, content):
    lines = [
        f"# {document['title']}",
        "",
        f"> {document['document_id']} · versión {version['number']} · {version['state']}",
        "",
        content["summary"],
    ]
    for section in content["sections"]:
        lines += ["", f"## {section['heading']}", "", section["body"]]
    for key, heading, first, second in [("steps", "Pasos", "title", "instruction"),
                                        ("endpoints", "Endpoints", "method", "path"),
                                        ("threats", "Amenazas", "title", "mitigation")]:
        if content.get(key):
            lines += ["", f"## {heading}", ""] + [f"- **{row.get(first, '')}**: {row.get(second, '')}" for row in content[key]]
    return "\n".join(lines) + "\n"
