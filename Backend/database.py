
import os

from sqlalchemy import create_engine
from sqlalchemy.orm import DeclarativeBase, sessionmaker

DATABASE_URL = os.getenv("DATABASE_URL")

if not DATABASE_URL:
    postgres_password = os.getenv("POSTGRES_PASSWORD")

    if not postgres_password:
        raise RuntimeError(
            "POSTGRES_PASSWORD or DATABASE_URL must be configured."
        )

    DATABASE_URL = (
        f"postgresql+psycopg://cloudguard:{postgres_password}"
        "@localhost:5432/cloudguard"
    )

engine = create_engine(DATABASE_URL, pool_pre_ping=True)

SessionLocal = sessionmaker(
    bind=engine,
    autoflush=False,
    autocommit=False,
)


class Base(DeclarativeBase):
    pass


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()
