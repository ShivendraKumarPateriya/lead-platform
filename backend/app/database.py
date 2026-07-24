from sqlalchemy.ext.asyncio import create_async_engine, AsyncSession, async_sessionmaker
from sqlalchemy.orm import DeclarativeBase
import os

DATABASE_URL = os.getenv("DATABASE_URL", "sqlite+aiosqlite:///:memory:")


def _build_engine(url: str):
    """Build async engine, stripping asyncpg-incompatible query params."""
    connect_args = {}
    if "asyncpg" in url:
        from urllib.parse import urlparse, urlunparse, parse_qs, urlencode
        parsed = urlparse(url)
        qs = parse_qs(parsed.query, keep_blank_values=True)
        ssl_mode = qs.pop("sslmode", [None])[0]
        qs.pop("channel_binding", None)
        if ssl_mode in ("require", "verify-ca", "verify-full"):
            connect_args["ssl"] = True
        new_query = urlencode({k: v[0] for k, v in qs.items()})
        url = urlunparse(parsed._replace(query=new_query))
    return create_async_engine(url, echo=False, connect_args=connect_args)


engine = _build_engine(DATABASE_URL)
AsyncSessionLocal = async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)


class Base(DeclarativeBase):
    pass


async def get_db():
    async with AsyncSessionLocal() as session:
        yield session