import type {
  DeviceStatus,
  DeviceType,
  DroneCategory,
  DroneStatus,
  EventLevel,
  PersonnelRole,
  PersonnelStatus,
  ZoneLevel,
} from '@/types'

export type BadgeTone = 'success' | 'warning' | 'danger' | 'info' | 'blue' | 'neutral'

export const droneCategoryMeta: Record<DroneCategory, { label: string; tone: BadgeTone }> = {
  reported: { label: '已报备在飞', tone: 'success' },
  blacklist: { label: '黑名单', tone: 'danger' },
  whitelist: { label: '白名单', tone: 'blue' },
}

export const droneStatusMeta: Record<DroneStatus, { label: string; tone: BadgeTone }> = {
  flying: { label: '飞行中', tone: 'success' },
  idle: { label: '待命', tone: 'info' },
  offline: { label: '离线', tone: 'neutral' },
  unknown: { label: '身份待核', tone: 'warning' },
}

export const deviceTypeMeta: Record<DeviceType, { label: string; short: string; tone: BadgeTone }> = {
  detection: { label: '侦测设备', short: '侦测', tone: 'success' },
  strike: { label: '打击设备', short: '打击', tone: 'danger' },
  integrated: { label: '侦打一体', short: '侦打', tone: 'warning' },
  radar: { label: '雷达设备', short: '雷达', tone: 'blue' },
  electro_optical: { label: '光电设备', short: '光电', tone: 'info' },
}

export const deviceStatusMeta: Record<DeviceStatus, { label: string; tone: BadgeTone }> = {
  online: { label: '在线', tone: 'success' },
  standby: { label: '待命', tone: 'warning' },
  offline: { label: '离线', tone: 'neutral' },
  maintenance: { label: '维护中', tone: 'danger' },
}

export const zoneLevelMeta: Record<ZoneLevel, { label: string; tone: BadgeTone }> = {
  no_fly: { label: '禁飞区', tone: 'danger' },
  restricted: { label: '限制区', tone: 'blue' },
  warning: { label: '警示区', tone: 'warning' },
}

export const personnelRoleMeta: Record<PersonnelRole, { label: string; tone: BadgeTone }> = {
  commander: { label: '指挥员', tone: 'blue' },
  operator: { label: '操作员', tone: 'success' },
  analyst: { label: '研判员', tone: 'info' },
  maintainer: { label: '保障员', tone: 'warning' },
}

export const personnelStatusMeta: Record<PersonnelStatus, { label: string; tone: BadgeTone }> = {
  on_duty: { label: '在岗', tone: 'success' },
  off_duty: { label: '离岗', tone: 'neutral' },
}

export const eventLevelMeta: Record<EventLevel, { label: string; tone: BadgeTone }> = {
  critical: { label: '紧急', tone: 'danger' },
  warning: { label: '警告', tone: 'warning' },
  info: { label: '提示', tone: 'info' },
}
