from __future__ import annotations

import hashlib
import json
import uuid
from datetime import datetime
from pathlib import Path
from threading import Lock
from typing import Any

BASE_DIR = Path(__file__).resolve().parent
DATA_DIR = BASE_DIR / "data"
_LOCK = Lock()


def read_json(name: str, default: Any) -> Any:
    path = DATA_DIR / f"{name}.json"
    if not path.exists():
        return default

    with _LOCK:
        with path.open("r", encoding="utf-8") as file:
            return json.load(file)


def write_json(name: str, data: Any) -> None:
    path = DATA_DIR / f"{name}.json"
    DATA_DIR.mkdir(parents=True, exist_ok=True)

    with _LOCK:
        with path.open("w", encoding="utf-8") as file:
            json.dump(data, file, ensure_ascii=False, indent=2)
            file.write("\n")


def new_id(prefix: str) -> str:
    return f"{prefix}-{uuid.uuid4().hex[:8]}"


def now_text() -> str:
    return datetime.now().strftime("%Y-%m-%d %H:%M")


def hash_password(password: str) -> str:
    return hashlib.sha256(password.encode("utf-8")).hexdigest()


def verify_password(password: str, password_hash: str) -> bool:
    return hash_password(password) == password_hash
