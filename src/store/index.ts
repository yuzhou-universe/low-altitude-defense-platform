import { createStore } from 'vuex'
import {
  analyticsApi,
  authApi,
  dashboardApi,
  deviceApi,
  droneApi,
  eventApi,
  personnelApi,
  settingsApi,
  zoneApi,
} from '@/api/platform'
import { getStoredToken, TOKEN_KEY, USER_KEY } from '@/api/http'
import type {
  CurrentPosition,
  DashboardStats,
  DevicePayload,
  DeviceRecord,
  DronePayload,
  DroneRecord,
  PersonnelPayload,
  PersonnelRecord,
  PlatformEvent,
  PlatformSettings,
  User,
  WarningZone,
  ZonePayload,
} from '@/types'

export interface RootState {
  token: string
  user: User | null
  loaded: boolean
  settings: PlatformSettings
  stats: DashboardStats
  drones: DroneRecord[]
  devices: DeviceRecord[]
  zones: WarningZone[]
  personnel: PersonnelRecord[]
  events: PlatformEvent[]
  currentPosition: CurrentPosition | null
  locating: boolean
  locationError: string
}

export const defaultSettings: PlatformSettings = {
  platformName: '无人机低空反侦平台',
  theme: 'aviation',
  accent: '#2dd4bf',
  font: 'system',
}

const defaultStats: DashboardStats = {
  reported: 0,
  reportedFlying: 0,
  blacklist: 0,
  blacklistFlying: 0,
  whitelist: 0,
  devices: 0,
  devicesOnline: 0,
  zones: 0,
  personnel: 0,
  personnelOnDuty: 0,
  pendingEvents: 0,
}

function readStoredUser(): User | null {
  try {
    const value = localStorage.getItem(USER_KEY)
    return value ? (JSON.parse(value) as User) : null
  } catch {
    return null
  }
}

function recomputeStats(state: RootState): void {
  state.stats = {
    ...state.stats,
    reported: state.drones.filter((item) => item.category === 'reported').length,
    reportedFlying: state.drones.filter(
      (item) => item.category === 'reported' && item.status === 'flying',
    ).length,
    blacklist: state.drones.filter((item) => item.category === 'blacklist').length,
    blacklistFlying: state.drones.filter(
      (item) => item.category === 'blacklist' && item.status === 'flying',
    ).length,
    whitelist: state.drones.filter((item) => item.category === 'whitelist').length,
    devices: state.devices.length,
    devicesOnline: state.devices.filter((item) => item.status === 'online').length,
    zones: state.zones.length,
    personnel: state.personnel.length,
    personnelOnDuty: state.personnel.filter((item) => item.status === 'on_duty').length,
    pendingEvents: state.events.filter((item) => !item.resolved).length,
  }
}

const store = createStore<RootState>({
  state: () => ({
    token: getStoredToken(),
    user: readStoredUser(),
    loaded: false,
    settings: { ...defaultSettings },
    stats: { ...defaultStats },
    drones: [],
    devices: [],
    zones: [],
    personnel: [],
    events: [],
    currentPosition: null,
    locating: false,
    locationError: '',
  }),
  getters: {
    isAuthenticated: (state): boolean => Boolean(state.token),
    flyingTargets: (state): DroneRecord[] =>
      state.drones.filter((item) => item.status === 'flying'),
    activeZones: (state): WarningZone[] => state.zones,
  },
  mutations: {
    SET_SESSION(state, payload: { token: string; user: User }) {
      state.token = payload.token
      state.user = payload.user
    },
    CLEAR_SESSION(state) {
      state.token = ''
      state.user = null
      state.loaded = false
    },
    HYDRATE_DASHBOARD(state, payload: Awaited<ReturnType<typeof dashboardApi.get>>) {
      state.stats = payload.stats
      state.drones = payload.drones
      state.devices = payload.devices
      state.zones = payload.zones
      state.personnel = payload.personnel
      state.events = payload.events
      state.settings = payload.settings
      state.loaded = true
    },
    SET_SETTINGS(state, settings: PlatformSettings) {
      state.settings = settings
    },
    UPSERT_DRONE(state, drone: DroneRecord) {
      const index = state.drones.findIndex((item) => item.id === drone.id)
      if (index >= 0) state.drones.splice(index, 1, drone)
      else state.drones.unshift(drone)
      recomputeStats(state)
    },
    REMOVE_DRONE(state, id: string) {
      state.drones = state.drones.filter((item) => item.id !== id)
      recomputeStats(state)
    },
    UPSERT_DEVICE(state, device: DeviceRecord) {
      const index = state.devices.findIndex((item) => item.id === device.id)
      if (index >= 0) state.devices.splice(index, 1, device)
      else state.devices.unshift(device)
      recomputeStats(state)
    },
    REMOVE_DEVICE(state, id: string) {
      state.devices = state.devices.filter((item) => item.id !== id)
      recomputeStats(state)
    },
    UPSERT_ZONE(state, zone: WarningZone) {
      const index = state.zones.findIndex((item) => item.id === zone.id)
      if (index >= 0) state.zones.splice(index, 1, zone)
      else state.zones.unshift(zone)
      recomputeStats(state)
    },
    REMOVE_ZONE(state, id: string) {
      state.zones = state.zones.filter((item) => item.id !== id)
      recomputeStats(state)
    },
    UPSERT_PERSONNEL(state, person: PersonnelRecord) {
      const index = state.personnel.findIndex((item) => item.id === person.id)
      if (index >= 0) state.personnel.splice(index, 1, person)
      else state.personnel.unshift(person)
      recomputeStats(state)
    },
    REMOVE_PERSONNEL(state, id: string) {
      state.personnel = state.personnel.filter((item) => item.id !== id)
      recomputeStats(state)
    },
    UPSERT_EVENT(state, event: PlatformEvent) {
      const index = state.events.findIndex((item) => item.id === event.id)
      if (index >= 0) state.events.splice(index, 1, event)
      else state.events.unshift(event)
      recomputeStats(state)
    },
    SET_POSITION(state, position: CurrentPosition) {
      state.currentPosition = position
      state.locating = false
      state.locationError = ''
    },
    SET_LOCATING(state, value: boolean) {
      state.locating = value
    },
    SET_LOCATION_ERROR(state, message: string) {
      state.locating = false
      state.locationError = message
    },
    // 用实时接口返回的在飞无人机列表，按 id 合并更新坐标/速度/高度
    APPLY_REALTIME_DRONES(state, drones: DroneRecord[]) {
      for (const fresh of drones) {
        const index = state.drones.findIndex((item) => item.id === fresh.id)
        if (index >= 0) {
          state.drones.splice(index, 1, { ...state.drones[index], ...fresh })
        }
      }
      recomputeStats(state)
    },
  },
  actions: {
    async login({ commit }, payload: Parameters<typeof authApi.login>[0]) {
      const result = await authApi.login(payload)
      localStorage.setItem(TOKEN_KEY, result.token)
      localStorage.setItem(USER_KEY, JSON.stringify(result.user))
      commit('SET_SESSION', result)
      return result
    },
    async logout({ commit }) {
      try {
        if (getStoredToken()) await authApi.logout()
      } finally {
        localStorage.removeItem(TOKEN_KEY)
        localStorage.removeItem(USER_KEY)
        commit('CLEAR_SESSION')
      }
    },
    async initPlatform({ commit }) {
      const data = await dashboardApi.get()
      commit('HYDRATE_DASHBOARD', data)
    },
    async saveSettings({ commit }, payload: PlatformSettings) {
      const settings = await settingsApi.update(payload)
      commit('SET_SETTINGS', settings)
      return settings
    },
    async saveDrone({ commit }, payload: Partial<DronePayload> & { id?: string }) {
      const { id, ...data } = payload
      const drone = id
        ? await droneApi.update(id, data as DronePayload)
        : await droneApi.create(data as DronePayload)
      commit('UPSERT_DRONE', drone)
      return drone
    },
    async removeDrone({ commit }, id: string) {
      await droneApi.remove(id)
      commit('REMOVE_DRONE', id)
    },
    async saveDevice({ commit }, payload: Partial<DevicePayload> & { id?: string }) {
      const { id, ...data } = payload
      const device = id
        ? await deviceApi.update(id, data as DevicePayload)
        : await deviceApi.create(data as DevicePayload)
      commit('UPSERT_DEVICE', device)
      return device
    },
    async removeDevice({ commit }, id: string) {
      await deviceApi.remove(id)
      commit('REMOVE_DEVICE', id)
    },
    async saveZone({ commit }, payload: ZonePayload) {
      const zone = await zoneApi.create(payload)
      commit('UPSERT_ZONE', zone)
      return zone
    },
    async removeZone({ commit }, id: string) {
      await zoneApi.remove(id)
      commit('REMOVE_ZONE', id)
    },
    async savePersonnel({ commit }, payload: Partial<PersonnelPayload> & { id?: string }) {
      const { id, ...data } = payload
      const person = id
        ? await personnelApi.update(id, data as PersonnelPayload)
        : await personnelApi.create(data as PersonnelPayload)
      commit('UPSERT_PERSONNEL', person)
      return person
    },
    async removePersonnel({ commit }, id: string) {
      await personnelApi.remove(id)
      commit('REMOVE_PERSONNEL', id)
    },
    async resolveEvent({ commit }, payload: { id: string; resolved: boolean }) {
      const event = await eventApi.update(payload.id, payload.resolved)
      commit('UPSERT_EVENT', event)
      return event
    },
    async loadAnalytics() {
      return analyticsApi.get()
    },
    locateUser({ commit }): Promise<CurrentPosition> {
      return new Promise((resolve, reject) => {
        if (!navigator.geolocation) {
          const message = '当前浏览器不支持真实定位'
          commit('SET_LOCATION_ERROR', message)
          reject(new Error(message))
          return
        }

        commit('SET_LOCATING', true)
        navigator.geolocation.getCurrentPosition(
          (result) => {
            const position: CurrentPosition = {
              lat: result.coords.latitude,
              lng: result.coords.longitude,
              accuracy: Math.round(result.coords.accuracy),
              updatedAt: new Date().toLocaleTimeString('zh-CN', { hour12: false }),
            }
            commit('SET_POSITION', position)
            resolve(position)
          },
          (error) => {
            const message =
              error.code === error.PERMISSION_DENIED
                ? '定位权限未开启，请在浏览器中允许位置访问'
                : '暂时无法获取当前位置，请稍后重试'
            commit('SET_LOCATION_ERROR', message)
            reject(new Error(message))
          },
          { enableHighAccuracy: true, timeout: 10000, maximumAge: 30000 },
        )
      })
    },
  },
})

export default store
