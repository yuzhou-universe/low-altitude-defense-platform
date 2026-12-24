import { request } from './http'
import type {
  AnalyticsResponse,
  CaptchaResponse,
  DashboardResponse,
  DevicePayload,
  DeviceRecord,
  DronePayload,
  DroneRecord,
  LoginResponse,
  PersonnelPayload,
  PersonnelRecord,
  PlatformEvent,
  PlatformSettings,
  WarningZone,
  ZonePayload,
} from '@/types'

export const authApi = {
  captcha: () => request<CaptchaResponse>('/auth/captcha'),
  login: (payload: {
    username: string
    password: string
    captcha_id: string
    captcha_code: string
  }) =>
    request<LoginResponse>('/auth/login', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
  logout: () => request<{ message: string }>('/auth/logout', { method: 'POST' }),
  changePassword: (payload: { old_password: string; new_password: string }) =>
    request<{ message: string }>('/auth/change-password', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
}

export const dashboardApi = {
  get: () => request<DashboardResponse>('/dashboard'),
}

export const realtimeApi = {
  tick: () =>
    request<{
      serverTime: string
      flyingCount: number
      drones: DroneRecord[]
      devicesOnline: number
    }>('/realtime/tick'),
}

export const droneApi = {
  create: (payload: DronePayload) =>
    request<DroneRecord>('/drones', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: string, payload: DronePayload) =>
    request<DroneRecord>(`/drones/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id: string) => request<{ message: string }>(`/drones/${id}`, { method: 'DELETE' }),
}

export const deviceApi = {
  create: (payload: DevicePayload) =>
    request<DeviceRecord>('/devices', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: string, payload: DevicePayload) =>
    request<DeviceRecord>(`/devices/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id: string) => request<{ message: string }>(`/devices/${id}`, { method: 'DELETE' }),
}

export const zoneApi = {
  create: (payload: ZonePayload) =>
    request<WarningZone>('/zones', { method: 'POST', body: JSON.stringify(payload) }),
  remove: (id: string) => request<{ message: string }>(`/zones/${id}`, { method: 'DELETE' }),
}

export const personnelApi = {
  create: (payload: PersonnelPayload) =>
    request<PersonnelRecord>('/personnel', { method: 'POST', body: JSON.stringify(payload) }),
  update: (id: string, payload: PersonnelPayload) =>
    request<PersonnelRecord>(`/personnel/${id}`, { method: 'PUT', body: JSON.stringify(payload) }),
  remove: (id: string) =>
    request<{ message: string }>(`/personnel/${id}`, { method: 'DELETE' }),
}

export const eventApi = {
  update: (id: string, resolved: boolean) =>
    request<PlatformEvent>(`/events/${id}`, {
      method: 'PATCH',
      body: JSON.stringify({ resolved }),
    }),
}

export const analyticsApi = {
  get: () => request<AnalyticsResponse>('/analytics'),
}

export const settingsApi = {
  update: (payload: PlatformSettings) =>
    request<PlatformSettings>('/settings', { method: 'PUT', body: JSON.stringify(payload) }),
}
