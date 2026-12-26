from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent.parent


class Settings(BaseSettings):
    """Application settings loaded from environment variables or .env."""

    sarvam_api_key: str = ""
    internal_api_key: str = "dev-internal-key-change-me"
    allowed_origins: str = "http://localhost:8080"
    doc_ai_poll_interval_seconds: float = 0.5
    doc_ai_max_poll_seconds: float = 30.0
    doc_ai_confidence_threshold: float = 0.75

    model_config = SettingsConfigDict(
        env_file=(BASE_DIR / ".env", ".env"),
        env_file_encoding="utf-8",
        extra="ignore",
    )

    def parsed_allowed_origins(self) -> list[str]:
        origins = [
            origin.strip()
            for origin in self.allowed_origins.split(",")
            if origin.strip() and origin.strip() != "*"
        ]
        return origins or ["http://localhost:8080"]


@lru_cache
def get_settings() -> Settings:
    return Settings()
