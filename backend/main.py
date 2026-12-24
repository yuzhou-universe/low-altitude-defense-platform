from __future__ import annotations

import base64
import random
import secrets
import time
from typing import Annotated, Any

from fastapi import Depends, FastAPI, Header, HTTPException, status
from fastapi.middleware.cors import CORSMiddleware

from .schemas import (
    CaptchaResponse,
    ChangePasswordRequest,
    DevicePayload,
    DronePayload,
    EventResolvePayload,
    LoginRequest,
    PersonnelPayload,
    SettingsPayload,
    ZonePayload,
)
from .storage import hash_password, new_id, now_text, read_json, verify_password, write_json

app = FastAPI(
    title="无人机低空反侦平台 API",
    description="本地 JSON 数据源与低空反侦业务接口",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
        "http://localhost:4173",
        "http://127.0.0.1:4173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

ACTIVE_TOKENS: dict[str, str] = {}
CAPTCHA_STORE: dict[str, tuple[str, float]] = {}
CAPTCHA_TTL = 300
CAPTCHA_CHARS = "23456789ABCDEFGHJKLMNPQRSTUVWXYZ"


def public_user(user: dict[str, Any]) -> dict[str, Any]:
    return {key: value for key, value in user.items() if key != "passwordHash"}


def find_user(username: str) -> dict[str, Any] | None:
    users = read_json("users", [])
    return next((user for user in users if user["username"] == username), None)


def require_auth(
    authorization: Annotated[str | None, Header()] = None,
) -> dict[str, Any]:
    if not authorization or not authorization.startswith("Bearer "):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="请先登录")

    token = authorization.removeprefix("Bearer ").strip()
    username = ACTIVE_TOKENS.get(token)
    if not username:
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="登录已失效，请重新登录")

    user = find_user(username)
    if not user:
        ACTIVE_TOKENS.pop(token, None)
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="用户不存在")
    return user


def captcha_svg(code: str) -> str:
    rng = random.SystemRandom()
    width, height = 132, 44
    lines = []
    for _ in range(5):
        x1, y1 = rng.randint(0, width), rng.randint(0, height)
        x2, y2 = rng.randint(0, width), rng.randint(0, height)
        color = rng.choice(["#4d8fa8", "#2fb7a6", "#d2984f", "#6d86b8"])
        lines.append(
            f'<line x1="{x1}" y1="{y1}" x2="{x2}" y2="{y2}" '
            f'stroke="{color}" stroke-opacity="0.55" stroke-width="1.2"/>'
        )

    dots = []
    for _ in range(24):
        x, y = rng.randint(2, width - 2), rng.randint(2, height - 2)
        dots.append(f'<circle cx="{x}" cy="{y}" r="1" fill="#8fc2d1" fill-opacity="0.45"/>')

    characters = []
    for index, char in enumerate(code):
        x = 18 + index * 27
        y = rng.randint(29, 36)
        rotation = rng.randint(-16, 16)
        color = rng.choice(["#e6f7fb", "#7be3d2", "#f2c77e", "#8ec5ff"])
        characters.append(
            f'<text x="{x}" y="{y}" fill="{color}" font-size="24" font-weight="700" '
            f'font-family="Consolas, monospace" text-anchor="middle" '
            f'transform="rotate({rotation} {x} {y})">{char}</text>'
        )

    svg = (
        f'<svg xmlns="http://www.w3.org/2000/svg" width="{width}" height="{height}" '
        f'viewBox="0 0 {width} {height}">'
        '<rect width="132" height="44" rx="6" fill="#0a2433"/>'
        + "".join(lines)
        + "".join(dots)
        + "".join(characters)
        + "</svg>"
    )
    return "data:image/svg+xml;base64," + base64.b64encode(svg.encode("utf-8")).decode("ascii")


def remove_expired_captchas() -> None:
    now = time.time()
    expired = [captcha_id for captcha_id, (_, expires_at) in CAPTCHA_STORE.items() if expires_at < now]
    for captcha_id in expired:
        CAPTCHA_STORE.pop(captcha_id, None)


def update_collection(
    name: str,
    item_id: str,
    payload: dict[str, Any],
    id_key: str = "id",
) -> dict[str, Any]:
    items: list[dict[str, Any]] = read_json(name, [])
    index = next((i for i, item in enumerate(items) if item[id_key] == item_id), None)
    if index is None:
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="记录不存在")
    items[index] = {**items[index], **payload, id_key: item_id, "updatedAt": now_text()}
    write_json(name, items)
    return items[index]


def delete_collection_item(name: str, item_id: str, id_key: str = "id") -> dict[str, str]:
    items: list[dict[str, Any]] = read_json(name, [])
    remaining = [item for item in items if item[id_key] != item_id]
    if len(remaining) == len(items):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="记录不存在")
    write_json(name, remaining)
    return {"message": "删除成功", "id": item_id}


@app.get("/api/health")
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "low-altitude-defense-api"}


@app.get("/api/auth/captcha", response_model=CaptchaResponse)
def get_captcha() -> CaptchaResponse:
    remove_expired_captchas()
    captcha_id = secrets.token_urlsafe(18)
    code = "".join(secrets.choice(CAPTCHA_CHARS) for _ in range(4))
    CAPTCHA_STORE[captcha_id] = (code, time.time() + CAPTCHA_TTL)
    return CaptchaResponse(captcha_id=captcha_id, image=captcha_svg(code), expires_in=CAPTCHA_TTL)


@app.post("/api/auth/login")
def login(payload: LoginRequest) -> dict[str, Any]:
    captcha_record = CAPTCHA_STORE.pop(payload.captcha_id, None)
    if not captcha_record:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="验证码已失效，请刷新后重试")

    expected_code, expires_at = captcha_record
    if expires_at < time.time():
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="验证码已过期，请刷新后重试")
    if payload.captcha_code.upper() != expected_code:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="图片验证码错误")

    user = find_user(payload.username.strip())
    if not user or not verify_password(payload.password, user["passwordHash"]):
        raise HTTPException(status_code=status.HTTP_401_UNAUTHORIZED, detail="账号或密码错误")

    token = secrets.token_urlsafe(32)
    ACTIVE_TOKENS[token] = user["username"]
    return {"token": token, "user": public_user(user)}


@app.post("/api/auth/logout")
def logout(
    authorization: Annotated[str | None, Header()] = None,
) -> dict[str, str]:
    if authorization and authorization.startswith("Bearer "):
        ACTIVE_TOKENS.pop(authorization.removeprefix("Bearer ").strip(), None)
    return {"message": "已退出登录"}


@app.get("/api/auth/me")
def current_user(user: Annotated[dict[str, Any], Depends(require_auth)]) -> dict[str, Any]:
    return {"user": public_user(user)}


@app.post("/api/auth/change-password")
def change_password(
    payload: ChangePasswordRequest,
    user: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, str]:
    if not verify_password(payload.old_password, user["passwordHash"]):
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="原密码不正确")
    if payload.old_password == payload.new_password:
        raise HTTPException(status_code=status.HTTP_400_BAD_REQUEST, detail="新密码不能与原密码相同")

    users: list[dict[str, Any]] = read_json("users", [])
    for item in users:
        if item["username"] == user["username"]:
            item["passwordHash"] = hash_password(payload.new_password)
            item["updatedAt"] = now_text()
            break
    write_json("users", users)
    return {"message": "密码修改成功"}


@app.get("/api/dashboard")
def dashboard_data(_: Annotated[dict[str, Any], Depends(require_auth)]) -> dict[str, Any]:
    drones = read_json("drones", [])
    devices = read_json("devices", [])
    zones = read_json("zones", [])
    personnel = read_json("personnel", [])
    events = read_json("events", [])
    settings = read_json("settings", {})

    stats = {
        "reported": sum(1 for item in drones if item.get("category") == "reported"),
        "reportedFlying": sum(
            1
            for item in drones
            if item.get("category") == "reported" and item.get("status") == "flying"
        ),
        "blacklist": sum(1 for item in drones if item.get("category") == "blacklist"),
        "blacklistFlying": sum(
            1
            for item in drones
            if item.get("category") == "blacklist" and item.get("status") == "flying"
        ),
        "whitelist": sum(1 for item in drones if item.get("category") == "whitelist"),
        "devices": len(devices),
        "devicesOnline": sum(1 for item in devices if item.get("status") == "online"),
        "zones": len(zones),
        "personnel": len(personnel),
        "personnelOnDuty": sum(1 for item in personnel if item.get("status") == "on_duty"),
        "pendingEvents": sum(1 for item in events if not item.get("resolved", False)),
    }
    return {
        "serverTime": now_text(),
        "stats": stats,
        "drones": drones,
        "devices": devices,
        "zones": zones,
        "personnel": personnel,
        "events": events,
        "settings": settings,
    }


@app.get("/api/drones")
def list_drones(
    _: Annotated[dict[str, Any], Depends(require_auth)],
    category: str | None = None,
) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = read_json("drones", [])
    if category:
        items = [item for item in items if item.get("category") == category]
    return items


@app.post("/api/drones", status_code=status.HTTP_201_CREATED)
def create_drone(
    payload: DronePayload,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    items: list[dict[str, Any]] = read_json("drones", [])
    item = {
        **payload.model_dump(),
        "id": new_id("uav"),
        "updatedAt": now_text(),
    }
    items.insert(0, item)
    write_json("drones", items)
    return item


@app.put("/api/drones/{item_id}")
def update_drone(
    item_id: str,
    payload: DronePayload,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    return update_collection("drones", item_id, payload.model_dump())


@app.delete("/api/drones/{item_id}")
def delete_drone(
    item_id: str,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, str]:
    return delete_collection_item("drones", item_id)


@app.get("/api/devices")
def list_devices(
    _: Annotated[dict[str, Any], Depends(require_auth)],
    device_type: str | None = None,
) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = read_json("devices", [])
    if device_type:
        items = [item for item in items if item.get("type") == device_type]
    return items


@app.post("/api/devices", status_code=status.HTTP_201_CREATED)
def create_device(
    payload: DevicePayload,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    items: list[dict[str, Any]] = read_json("devices", [])
    data = payload.model_dump()
    if not data["lastSeen"]:
        data["lastSeen"] = now_text()
    item = {**data, "id": new_id("dev"), "updatedAt": now_text()}
    items.insert(0, item)
    write_json("devices", items)
    return item


@app.put("/api/devices/{item_id}")
def update_device(
    item_id: str,
    payload: DevicePayload,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    data = payload.model_dump()
    if not data["lastSeen"]:
        data["lastSeen"] = now_text()
    return update_collection("devices", item_id, data)


@app.delete("/api/devices/{item_id}")
def delete_device(
    item_id: str,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, str]:
    return delete_collection_item("devices", item_id)


@app.get("/api/zones")
def list_zones(
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> list[dict[str, Any]]:
    return read_json("zones", [])


@app.post("/api/zones", status_code=status.HTTP_201_CREATED)
def create_zone(
    payload: ZonePayload,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    items: list[dict[str, Any]] = read_json("zones", [])
    item = {**payload.model_dump(), "id": new_id("zone"), "updatedAt": now_text()}
    items.insert(0, item)
    write_json("zones", items)
    return item


@app.put("/api/zones/{item_id}")
def update_zone(
    item_id: str,
    payload: ZonePayload,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    return update_collection("zones", item_id, payload.model_dump())


@app.delete("/api/zones/{item_id}")
def delete_zone(
    item_id: str,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, str]:
    return delete_collection_item("zones", item_id)


@app.get("/api/personnel")
def list_personnel(
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> list[dict[str, Any]]:
    return read_json("personnel", [])


@app.post("/api/personnel", status_code=status.HTTP_201_CREATED)
def create_personnel(
    payload: PersonnelPayload,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    items: list[dict[str, Any]] = read_json("personnel", [])
    item = {**payload.model_dump(), "id": new_id("per"), "updatedAt": now_text()}
    items.insert(0, item)
    write_json("personnel", items)
    return item


@app.put("/api/personnel/{item_id}")
def update_personnel(
    item_id: str,
    payload: PersonnelPayload,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    return update_collection("personnel", item_id, payload.model_dump())


@app.delete("/api/personnel/{item_id}")
def delete_personnel(
    item_id: str,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, str]:
    return delete_collection_item("personnel", item_id)


@app.get("/api/events")
def list_events(
    _: Annotated[dict[str, Any], Depends(require_auth)],
    level: str | None = None,
    resolved: bool | None = None,
) -> list[dict[str, Any]]:
    items: list[dict[str, Any]] = read_json("events", [])
    if level:
        items = [item for item in items if item.get("level") == level]
    if resolved is not None:
        items = [item for item in items if bool(item.get("resolved")) == resolved]
    return items


@app.patch("/api/events/{event_id}")
def update_event(
    event_id: str,
    payload: EventResolvePayload,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    return update_collection("events", event_id, {"resolved": payload.resolved})


@app.get("/api/analytics")
def analytics_overview(
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    trend = read_json("analytics", {}).get("trend", {})
    return {"serverTime": now_text(), "trend": trend}


@app.get("/api/settings")
def get_settings(
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    return read_json("settings", {})


@app.put("/api/settings")
def update_settings(
    payload: SettingsPayload,
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    settings = {**payload.model_dump(), "updatedAt": now_text()}
    write_json("settings", settings)
    return settings


# ---------- 实时态势模拟接口 ----------
# 每次调用对在飞无人机的坐标/速度做小幅随机漂移，模拟真实飞行轨迹。

def _drift(value: float, delta: float, min_v: float, max_v: float) -> float:
    """在 value 基础上随机偏移 ±delta，并限制在 [min_v, max_v] 范围内。"""
    new_value = value + random.uniform(-delta, delta)
    return round(max(min_v, min(max_v, new_value)), 6)


@app.get("/api/realtime/tick")
def realtime_tick(
    _: Annotated[dict[str, Any], Depends(require_auth)],
) -> dict[str, Any]:
    """返回一帧实时态势快照：无人机位置/速度漂移 + 设备在线状态抖动。"""
    drones = read_json("drones", [])
    devices = read_json("devices", [])

    flying = [d for d in drones if d.get("status") == "flying"]
    for drone in flying:
        drone["lat"] = _drift(drone.get("lat", 31.23), 0.0008, 31.15, 31.35)
        drone["lng"] = _drift(drone.get("lng", 121.47), 0.0012, 121.35, 121.60)
        drone["altitude"] = round(_drift(drone.get("altitude", 100), 8, 20, 500), 1)
        drone["speed"] = round(_drift(drone.get("speed", 8), 1.5, 1, 25), 1)

    # 设备在线状态小幅抖动（90% 概率保持原状态）
    for device in devices:
        if random.random() < 0.92:
            continue
        device["status"] = "offline" if device.get("status") == "online" else "online"

    write_json("drones", drones)
    write_json("devices", devices)

    return {
        "serverTime": now_text(),
        "flyingCount": len(flying),
        "drones": flying,
        "devicesOnline": sum(1 for d in devices if d.get("status") == "online"),
    }
