from datetime import datetime
from typing import Annotated, Literal

from pydantic import BaseModel, ConfigDict, Field, SecretStr, field_validator


class InputModel(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Login(InputModel):
    person_id: str = Field(min_length=3, max_length=160)
    password: str = Field(min_length=1, max_length=200)


class UserInput(InputModel):
    name: str = Field(min_length=3, max_length=100)
    email: str = Field(max_length=160, pattern=r"^[^\s@]+@[^\s@]+\.[^\s@]+$")
    department_id: str = Field(min_length=3, max_length=80)
    role: Literal["LIDER", "TECNICO", "SEGURIDAD", "PROPIETARIO", "ADMIN"]
    password: SecretStr = Field(min_length=12, max_length=200)

    @field_validator("password")
    @classmethod
    def password_without_outer_spaces(cls, value):
        raw = value.get_secret_value()
        if raw != raw.strip():
            raise ValueError("La contraseña no puede comenzar o terminar con espacios.")
        return value


class Section(InputModel):
    heading: str = Field(min_length=2, max_length=120)
    body: str = Field(min_length=3, max_length=10000)


# MongoDB rechaza documentos de más de 16 MB; sin tope, el evento del outbox fallaría para siempre
Row = Annotated[
    dict[Annotated[str, Field(max_length=40)], Annotated[str, Field(max_length=2000)]],
    Field(max_length=6),
]


class Content(InputModel):
    summary: str = Field(min_length=10, max_length=2000)
    sections: list[Section] = Field(min_length=1, max_length=30)
    steps: list[Row] | None = Field(default=None, max_length=50)
    endpoints: list[Row] | None = Field(default=None, max_length=50)
    threats: list[Row] | None = Field(default=None, max_length=50)


class VersionInput(InputModel):
    number: str = Field(min_length=1, max_length=30, pattern=r"^[0-9]+\.[0-9]+(?:\.[0-9]+)?$")
    expires_at: datetime
    content: Content

    @field_validator("expires_at")
    @classmethod
    def timezone_required(cls, value):
        if value.tzinfo is None:
            raise ValueError("La fecha debe incluir zona horaria.")
        return value


class DocumentInput(VersionInput):
    title: str = Field(min_length=3, max_length=160)
    kind: Literal["RUNBOOK", "API", "SEGURIDAD", "NOTA"]
    classification: Literal["INTERNO", "RESTRINGIDO"]
    owner_id: str = Field(min_length=3, max_length=80)
    project_id: str = Field(min_length=3, max_length=80)


class ImportedFile(InputModel):
    name: str = Field(min_length=3, max_length=160)
    text: str = Field(min_length=3, max_length=10000)

    @field_validator("name")
    @classmethod
    def supported_extension(cls, value):
        stem, extension = value.rsplit(".", 1) if "." in value else ("", "")
        if len(stem.strip()) < 3 or extension.lower() not in ("txt", "md", "json"):
            raise ValueError("Usa archivos TXT, MD o JSON con un nombre de al menos tres caracteres.")
        return value

    @field_validator("text")
    @classmethod
    def text_only(cls, value):
        if "\0" in value:
            raise ValueError("El archivo debe ser texto.")
        return value


class DocumentImport(InputModel):
    project_id: str = Field(min_length=3, max_length=80)
    classification: Literal["INTERNO", "RESTRINGIDO"]
    files: list[ImportedFile] = Field(min_length=1, max_length=8)


class RenameDocument(InputModel):
    title: str = Field(min_length=3, max_length=160)
    expected_revision: int = Field(ge=1)


class ContentUpdate(InputModel):
    content: Content
    expected_revision: int = Field(ge=1)


class RequestInput(InputModel):
    version_id: str = Field(min_length=3, max_length=80)


class ApprovalInput(InputModel):
    kind: Literal["TECNICA", "SEGURIDAD", "PROPIETARIO"]


class WikiImport(InputModel):
    repo_url: str = Field(min_length=20, max_length=300)
    project_id: str = Field(min_length=3, max_length=80)
    document_id: str | None = Field(default=None, min_length=3, max_length=80)
    language: Literal["es", "en"] = "es"


class PasswordChange(InputModel):
    current_password: str = Field(min_length=1, max_length=200)
    new_password: str = Field(min_length=12, max_length=200)
