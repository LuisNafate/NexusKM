"""Asigna una contraseña aleatoria propia a cada persona activa (o a las indicadas) y la imprime una sola vez.

Uso en la PC anfitriona: docker compose exec app python -m scripts.passwords [--first-time] [PER-001 ...]
--first-time no hace nada si alguna contraseña ya se asignó o cambió (lo usa el instalador al repetirse).
Entrega cada contraseña en privado; cada persona la cambia después desde la interfaz.
"""
import secrets
import sys

from backend.auth import hash_password
from backend.repositories.relational import audit, connection


def already_assigned():
    with connection() as conn:
        return bool(conn.execute(
            "SELECT 1 FROM audit_events WHERE action IN ('CONTRASENA_ASIGNADA','CONTRASENA_CAMBIADA') LIMIT 1"
        ).fetchone())


def reset(person_ids=None):
    with connection() as conn:
        people = conn.execute(
            "SELECT person_id,name FROM people WHERE active AND (%s::text[] IS NULL OR person_id=ANY(%s::text[])) ORDER BY person_id",
            (person_ids or None, person_ids or None),
        ).fetchall()
        result = {}
        for person in people:
            password = secrets.token_urlsafe(12)
            conn.execute(
                "UPDATE people SET password_hash=%s WHERE person_id=%s",
                (hash_password(password), person["person_id"]),
            )
            audit(conn, None, "CONTRASENA_ASIGNADA", person["person_id"])
            result[person["person_id"]] = (person["name"], password)
    return result


if __name__ == "__main__":
    args = sys.argv[1:]
    if "--first-time" in args:
        args.remove("--first-time")
        if already_assigned():
            sys.exit(0)
    for person_id, (name, password) in reset(args).items():
        print(f"{person_id}\t{name}\t{password}")
