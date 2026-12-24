from __future__ import annotations

from typing import Literal

from pydantic import BaseModel, Field, field_validator


class CaptchaResponse(BaseModel):
    captcha_id: str
    image: str
    expires_in: int


class LoginRequest(BaseModel):
    username: str = Field(min_length=2, max_length=32)
    password: str = Field(min_length=6, max_length=64)
    captcha_id: str = Field(min_length=4, max_length=64)
    captcha_code: str = Field(min_length=4, max_length=8)


class ChangePasswordRequest(BaseModel):
    old_password: str = Field(min_length=6, max_length=64)
    new_password: str = Field(min_length=8, max_length=64)


class LatLngPoint(BaseModel):
    lat: float = Field(ge=-90, le=90)
    lng: float = Field(ge=-180, le=180)


class DronePayload(BaseModel):
    name: str = Field(min_length=2, max_length=40)
    model: str = Field(min_length=1, max_length=60)
    serial: str = Field(min_length=2, max_length=60)
    category: Literal["reported", "blacklist", "whitelist"]
    status: Literal["flying", "idle", "offline", "unknown"]
    altitude: float = Field(default=0, ge=0, le=30000)
    speed: float = Field(default=0, ge=0, le=600)
    lng: float = Field(ge=-180, le=180)
    lat: float = Field(ge=-90, le=90)
    operator: str = Field(default="", max_length=60)
    note: str = Field(default="", max_length=240)
    track: list[LatLngPoint] = Field(default_factory=list)


class DevicePayload(BaseModel):
    name: str = Field(min_length=2, max_length=40)
    type: Literal["detection", "strike", "integrated", "radar", "electro_optical"]
    model: str = Field(min_length=1, max_length=60)
    status: Literal["online", "standby", "offline", "maintenance"]
    lng: float = Field(ge=-180, le=180)
    lat: float = Field(ge=-90, le=90)
    address: str = Field(min_length=2, max_length=100)
    rangeKm: float = Field(ge=0.1, le=200)
    lastSeen: str = Field(default="")


class ZonePayload(BaseModel):
    name: str = Field(min_length=2, max_length=40)
    level: Literal["restricted", "warning", "no_fly"]
    color: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    points: list[LatLngPoint] = Field(min_length=3)
    note: str = Field(default="", max_length=240)


class PersonnelPayload(BaseModel):
    name: str = Field(min_length=2, max_length=30)
    employeeNo: str = Field(min_length=2, max_length=30)
    role: Literal["commander", "operator", "analyst", "maintainer"]
    team: str = Field(min_length=2, max_length=40)
    phone: str = Field(min_length=5, max_length=24)
    status: Literal["on_duty", "off_duty"]
    certification: str = Field(default="", max_length=80)

    @field_validator("phone")
    @classmethod
    def validate_phone(cls, value: str) -> str:
        cleaned = value.replace("-", "").replace(" ", "")
        if not cleaned.isdigit():
            raise ValueError("联系电话只能包含数字、空格或短横线")
        return value


class EventResolvePayload(BaseModel):
    resolved: bool


class SettingsPayload(BaseModel):
    platformName: str = Field(min_length=2, max_length=30)
    theme: Literal["aviation", "government", "amber"]
    accent: str = Field(pattern=r"^#[0-9a-fA-F]{6}$")
    font: Literal["system", "yahei", "mono"]
