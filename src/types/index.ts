export type ThemeName = 'aviation' | 'government' | 'amber'
export type FontName = 'system' | 'yahei' | 'mono'

export interface User {
  id: string
  username: string
  displayName: string
  role: string
}

export interface PlatformSettings {
  platformName: string
  theme: ThemeName
  accent: string
  font: FontName
  updatedAt?: string
}

export interface LatLngPoint {
  lat: number
  lng: number
}

export interface CurrentPosition extends LatLngPoint {
  accuracy: number
  updatedAt: string
}

export type DroneCategory = 'reported' | 'blacklist' | 'whitelist'
export type DroneStatus = 'flying' | 'idle' | 'offline' | 'unknown'

export interface DronePayload {
  name: string
  model: string
  serial: string
  category: DroneCategory
  status: DroneStatus
  altitude: number
  speed: number
  lng: number
  lat: number
  operator: string
  note: string
  track: LatLngPoint[]
}

export interface DroneRecord extends DronePayload {
  id: string
  updatedAt: string
}

export type DeviceType = 'detection' | 'strike' | 'integrated' | 'radar' | 'electro_optical'
export type DeviceStatus = 'online' | 'standby' | 'offline' | 'maintenance'

export interface DevicePayload {
  name: string
  type: DeviceType
  model: string
  status: DeviceStatus
  lng: number
  lat: number
  address: string
  rangeKm: number
  lastSeen: string
}

export interface DeviceRecord extends DevicePayload {
  id: string
  updatedAt: string
}

export type ZoneLevel = 'restricted' | 'warning' | 'no_fly'

export interface ZonePayload {
  name: string
  level: ZoneLevel
  color: string
  points: LatLngPoint[]
  note: string
}

export interface WarningZone extends ZonePayload {
  id: string
  updatedAt: string
}

export type PersonnelRole = 'commander' | 'operator' | 'analyst' | 'maintainer'
export type PersonnelStatus = 'on_duty' | 'off_duty'

export interface PersonnelPayload {
  name: string
  employeeNo: string
  role: PersonnelRole
  team: string
  phone: string
  status: PersonnelStatus
  certification: string
}

export interface PersonnelRecord extends PersonnelPayload {
  id: string
  updatedAt: string
}

export type EventLevel = 'critical' | 'warning' | 'info'

export interface PlatformEvent extends LatLngPoint {
  id: string
  time: string
  level: EventLevel
  title: string
  detail: string
  source: string
  resolved: boolean
}

export interface DashboardStats {
  reported: number
  reportedFlying: number
  blacklist: number
  blacklistFlying: number
  whitelist: number
  devices: number
  devicesOnline: number
  zones: number
  personnel: number
  personnelOnDuty: number
  pendingEvents: number
}

export interface DashboardResponse {
  serverTime: string
  stats: DashboardStats
  drones: DroneRecord[]
  devices: DeviceRecord[]
  zones: WarningZone[]
  personnel: PersonnelRecord[]
  events: PlatformEvent[]
  settings: PlatformSettings
}

export interface TrendSeries {
  times: string[]
  detections: number[]
  alerts: number[]
}

export interface AnalyticsResponse {
  serverTime: string
  trend: TrendSeries
}

export interface CaptchaResponse {
  captcha_id: string
  image: string
  expires_in: number
}

export interface LoginResponse {
  token: string
  user: User
}
