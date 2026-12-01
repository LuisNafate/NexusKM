"""Asigna una contraseña aleatoria propia a cada persona activa (o a las indicadas) y la imprime una sola vez.

Uso en la PC anfitriona: docker compose exec app python -m scripts.passwords [PER-001 ...]
Entrega cada contraseña en privado; cada persona la cambia después desde la interfaz.
"""
import secrets
import sys

from backend.auth import hash_password
from backend.repositories.relational import audit, connection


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
    for person_id, (name, password) in reset(sys.argv[1:]).items():
        print(f"{person_id}\t{name}\t{password}")
