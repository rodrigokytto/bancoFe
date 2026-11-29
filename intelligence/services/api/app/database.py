"""Conexão assíncrona ao PostgreSQL com fallback resiliente em memória para cache."""
import os
import asyncpg
from typing import Optional

_pool: Optional[asyncpg.Pool] = None
_in_memory_cache = {}
_in_memory_jobs = {}


async def get_db_pool():
    """Retorna o pool de conexões do PostgreSQL se disponível."""
    global _pool
    if _pool is None:
        db_url = os.getenv("DATABASE_URL")
        if db_url and "postgresql://" in db_url:
            try:
                _pool = await asyncpg.create_pool(db_url, min_size=1, max_size=10, timeout=3.0)
            except Exception:
                _pool = None
    return _pool


def get_memory_store():
    """Fallback em memória para persistência rápida sem dependência de banco externo."""
    return _in_memory_jobs, _in_memory_cache
