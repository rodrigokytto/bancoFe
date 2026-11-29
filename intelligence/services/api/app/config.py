"""Configurações da API de Inteligência do Bancofe."""
import os
from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    PROJECT_NAME: str = "Bancofe Intelligence Engine"
    VERSION: str = "2.0.0"
    API_V1_STR: str = "/api/v1"
    
    # Banco de Dados e Cache
    DATABASE_URL: str = os.getenv("DATABASE_URL", "postgresql://bancofe:bancofe_secure_pass@localhost:5432/bancofe_intelligence")
    REDIS_URL: str = os.getenv("REDIS_URL", "redis://localhost:6379/0")
    CACHE_TTL_DAYS: int = int(os.getenv("CACHE_TTL_DAYS", "7"))
    
    # Celery
    CELERY_BROKER_URL: str = os.getenv("CELERY_BROKER_URL", "redis://localhost:6379/0")
    CELERY_RESULT_BACKEND: str = os.getenv("CELERY_RESULT_BACKEND", "redis://localhost:6379/1")
    
    # Motores Externos e Locais
    SEARXNG_URL: str = os.getenv("SEARXNG_URL", "http://searxng:8080")
    SPIDERFOOT_URL: str = os.getenv("SPIDERFOOT_URL", "http://spiderfoot:5001")
    MINHA_RECEITA_URL: str = os.getenv("MINHA_RECEITA_URL", "https://minhareceita.org")
    BRASIL_API_URL: str = os.getenv("BRASIL_API_URL", "https://brasilapi.com.br/api")
    DATAJUD_API_KEY: str = os.getenv("DATAJUD_API_KEY", "cDZHYzlZa0JadVREZDJCendQbXY6SkJlTklyTVFtQlBhQ2g0RHNJREV3UQ==")
    
    # Proxy Rotativo para OSINT
    OSINT_PROXY_URL: str = os.getenv("OSINT_PROXY_URL", "")

    class Config:
        case_sensitive = True


settings = Settings()
