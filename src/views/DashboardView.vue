<script setup lang="ts">
import { computed, onMounted, onBeforeUnmount, ref } from 'vue'
import { useStore } from 'vuex'
import {
  Activity,
  Crosshair,
  LocateFixed,
  MapPinned,
  Plane,
  RadioTower,
  ShieldAlert,
  UsersRound,
  X,
} from 'lucide-vue-next'
import RealMap from '@/components/RealMap.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import { realtimeApi } from '@/api/platform'
import type { LatLngPoint } from '@/types'
import type { RootState } from '@/store'
import {
  deviceStatusMeta,
  deviceTypeMeta,
  droneCategoryMeta,
  droneStatusMeta,
  eventLevelMeta,
} from '@/utils/labels'

const store = useStore<RootState>()
const mapRef = ref<InstanceType<typeof RealMap> | null>(null)
const selected = ref<{ kind: 'drone' | 'device' | 'event'; id: string } | null>(null)

const flyingTargets = computed(() =>
  store.state.drones
    .filter((item) => item.status === 'flying')
    .sort((a, b) => Number(b.category === 'blacklist') - Number(a.category === 'blacklist')),
)

const sortedEvents = computed(() =>
  [...store.state.events].sort((a, b) => Number(a.resolved) - Number(b.resolved)),
)

const selectedCard = computed(() => {
  if (!selected.value) return null
  const { kind, id } = selected.value

  if (kind === 'drone') {
    const drone = store.state.drones.find((item) => item.id === id)
    if (!drone) return null
    return {
      kindLabel: droneCategoryMeta[drone.category].label,
      title: drone.name,
      subtitle: `${drone.model} · ${drone.serial}`,
      statusLabel: droneStatusMeta[drone.status].label,
      statusTone: droneCategoryMeta[drone.category].tone,
      metrics: [
        { label: '飞行高度', value: `${drone.altitude} m` },
        { label: '实时速度', value: `${drone.speed} m/s` },
        { label: '所属单位 / 飞手', value: drone.operator || '未知' },
        { label: '经纬度', value: `${drone.lat.toFixed(4)}, ${drone.lng.toFixed(4)}` },
      ],
    }
  }

  if (kind === 'device') {
    const device = store.state.devices.find((item) => item.id === id)
    if (!device) return null
    return {
      kindLabel: deviceTypeMeta[device.type].label,
      title: device.name,
      subtitle: `${device.model} · ${device.address}`,
      statusLabel: deviceStatusMeta[device.status].label,
      statusTone: deviceStatusMeta[device.status].tone,
      metrics: [
        { label: '覆盖半径', value: `${device.rangeKm} km` },
        { label: '工作状态', value: deviceStatusMeta[device.status].label },
        { label: '最近在线', value: device.lastSeen },
        { label: '经纬度', value: `${device.lat.toFixed(4)}, ${device.lng.toFixed(4)}` },
      ],
    }
  }

  const event = store.state.events.find((item) => item.id === id)
  if (!event) return null
  return {
    kindLabel: `${eventLevelMeta[event.level].label}事件`,
    title: event.title,
    subtitle: `${event.time} · ${event.source}`,
    statusLabel: event.resolved ? '已处置' : '待处置',
    statusTone: eventLevelMeta[event.level].tone,
    metrics: [
      { label: '事件说明', value: event.detail },
      { label: '目标坐标', value: `${event.lat.toFixed(4)}, ${event.lng.toFixed(4)}` },
    ],
  }
})

const locationLabel = computed(() => {
  const position = store.state.currentPosition
  return position
    ? `${position.lat.toFixed(5)}°N, ${position.lng.toFixed(5)}°E`
    : '尚未获取真实定位'
})

const focusDrone = (droneId: string, point: LatLngPoint) => {
  selected.value = { kind: 'drone', id: droneId }
  mapRef.value?.flyTo(point, 15)
}

const onFeatureClick = (payload: { kind: 'drone' | 'device' | 'event'; id: string }) => {
  selected.value = payload
  const collection =
    payload.kind === 'drone'
      ? store.state.drones
      : payload.kind === 'device'
        ? store.state.devices
        : store.state.events
  const item = collection.find((entry) => entry.id === payload.id)
  if (item) mapRef.value?.flyTo(item, 15)
}

const locate = async () => {
  try {
    const position = await store.dispatch('locateUser')
    mapRef.value?.flyTo(position, 16)
  } catch {
    // 错误信息会由 Vuex 写入并显示在底部状态栏。
  }
}

let realtimeTimer: number | null = null

// 每 5 秒拉一次实时态势，让无人机在地图上"动起来"
async function startRealtimeSync() {
  const tick = async () => {
    try {
      const data = await realtimeApi.tick()
      store.commit('APPLY_REALTIME_DRONES', data.drones)
    } catch {
      // 网络波动时静默跳过，下一帧再试
    }
  }
  await tick()
  realtimeTimer = window.setInterval(tick, 5000)
}

onMounted(() => {
  store.dispatch('locateUser').catch(() => undefined)
  startRealtimeSync()
})

onBeforeUnmount(() => {
  if (realtimeTimer) window.clearInterval(realtimeTimer)
})
</script>

<template>
  <div class="page command-screen">
    <section class="map-shell surface">
      <div class="map-real">
        <RealMap
          ref="mapRef"
          :drones="store.state.drones"
          :devices="store.state.devices"
          :zones="store.state.zones"
          :events="store.state.events"
          :current-position="store.state.currentPosition"
          @feature-click="onFeatureClick"
        />
      </div>

      <aside class="left-panel panel">
        <header class="panel-head">
          <div>
            <h3>低空目标态势</h3>
            <p>真实坐标实时映射</p>
          </div>
          <span class="live-state"><i />数据在线</span>
        </header>

        <div class="stat-grid">
          <div>
            <span class="stat-icon green"><Plane :size="17" /></span>
            <p>已报备在飞</p>
            <strong class="glow-number">{{ store.state.stats.reportedFlying }}<small> 架</small></strong>
          </div>
          <div>
            <span class="stat-icon red"><ShieldAlert :size="17" /></span>
            <p>黑飞目标</p>
            <strong class="glow-number">{{ store.state.stats.blacklistFlying }}<small> 架</small></strong>
          </div>
          <div>
            <span class="stat-icon blue"><RadioTower :size="17" /></span>
            <p>在线设备</p>
            <strong class="glow-number">{{ store.state.stats.devicesOnline }}<small> / {{ store.state.stats.devices }}</small></strong>
          </div>
          <div>
            <span class="stat-icon amber"><UsersRound :size="17" /></span>
            <p>在岗人员</p>
            <strong class="glow-number">{{ store.state.stats.personnelOnDuty }}<small> 人</small></strong>
          </div>
        </div>

        <div class="panel-subhead">
          <span>当前在飞目标</span>
          <b>{{ flyingTargets.length }}</b>
        </div>
        <div class="target-list">
          <button
            v-for="drone in flyingTargets"
            :key="drone.id"
            class="target-row"
            type="button"
            :class="{ 'is-danger': drone.category === 'blacklist' }"
            @click="focusDrone(drone.id, drone)"
          >
            <span class="target-dot" :class="`dot-${drone.category}`" />
            <span class="target-copy">
              <strong>{{ drone.name }}</strong>
              <small>{{ drone.altitude }}m · {{ drone.speed }}m/s · {{ drone.operator }}</small>
            </span>
            <StatusBadge
              :label="droneCategoryMeta[drone.category].label"
              :tone="droneCategoryMeta[drone.category].tone"
              :dot="false"
            />
          </button>
        </div>
      </aside>

      <aside class="right-panel panel">
        <header class="panel-head">
          <div>
            <h3>实时事件</h3>
            <p>{{ store.state.stats.pendingEvents }} 条未处置</p>
          </div>
          <RouterLink class="text-link" :to="{ name: 'events' }">
            <Activity :size="14" />
            全部事件
          </RouterLink>
        </header>
        <div class="event-list">
          <button
            v-for="event in sortedEvents"
            :key="event.id"
            class="event-row"
            type="button"
            :class="{ 'is-resolved': event.resolved }"
            @click="onFeatureClick({ kind: 'event', id: event.id })"
          >
            <span class="event-time">{{ event.time }}</span>
            <span class="event-dot" :class="`event-${event.level}`" />
            <span class="event-copy">
              <strong>{{ event.title }}</strong>
              <small>{{ event.source }}</small>
            </span>
            <StatusBadge
              :label="event.resolved ? '已处置' : eventLevelMeta[event.level].label"
              :tone="event.resolved ? 'neutral' : eventLevelMeta[event.level].tone"
              :dot="false"
            />
          </button>
        </div>
        <div class="device-summary">
          <div class="panel-subhead">
            <span>设备链路</span>
            <b>{{ store.state.stats.devicesOnline }}/{{ store.state.stats.devices }}</b>
          </div>
          <div class="device-bars">
            <span
              v-for="device in store.state.devices.slice(0, 5)"
              :key="device.id"
              :title="device.name"
              :class="`device-${device.status}`"
            />
          </div>
        </div>
      </aside>

      <Transition name="detail">
        <article v-if="selectedCard" class="selected-card panel">
          <header>
            <div>
              <span>{{ selectedCard.kindLabel }}</span>
              <h3>{{ selectedCard.title }}</h3>
              <p>{{ selectedCard.subtitle }}</p>
            </div>
            <button type="button" aria-label="关闭目标详情" @click="selected = null">
              <X :size="17" />
            </button>
          </header>
          <div class="selected-metrics">
            <div v-for="item in selectedCard.metrics" :key="item.label">
              <small>{{ item.label }}</small>
              <strong>{{ item.value }}</strong>
            </div>
          </div>
        </article>
      </Transition>

      <footer class="bottom-bar panel">
        <div class="location-state">
          <span class="locate-icon"><MapPinned :size="17" /></span>
          <span>
            <strong>{{ locationLabel }}</strong>
            <small v-if="store.state.currentPosition">
              定位精度约 {{ store.state.currentPosition.accuracy }} 米 · {{ store.state.currentPosition.updatedAt }}
            </small>
            <small v-else-if="store.state.locationError">{{ store.state.locationError }}</small>
            <small v-else>正在请求浏览器真实定位权限…</small>
          </span>
        </div>

        <div class="map-legend">
          <span><i class="legend-drone" />报备目标</span>
          <span><i class="legend-black" />黑名单</span>
          <span><i class="legend-white" />白名单</span>
          <span><i class="legend-device" />反制设备</span>
        </div>

        <div class="map-actions">
          <button class="btn btn-secondary" type="button" @click="mapRef?.fitAll()">
            <Crosshair :size="15" />
            全图视野
          </button>
          <button class="btn btn-primary" type="button" :disabled="store.state.locating" @click="locate">
            <LocateFixed :size="15" />
            {{ store.state.locating ? '定位中…' : '真实定位' }}
          </button>
        </div>
      </footer>
    </section>
  </div>
</template>

<style scoped lang="less">
.command-screen {
  height: calc(100vh - var(--header-height) - 22px);
  min-height: 690px;
}

.map-shell {
  position: relative;
  height: 100%;
  min-height: 690px;
  overflow: hidden;
  background: #04121b;
}

.map-real {
  position: absolute;
  inset: 0;
}

.panel {
  border: 1px solid var(--border-strong);
  border-radius: 7px;
  background: rgba(5, 22, 33, 0.9);
  box-shadow: 0 12px 34px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(13px);
}

.left-panel,
.right-panel {
  position: absolute;
  z-index: 520;
  top: 14px;
  bottom: 74px;
  display: flex;
  flex-direction: column;
  width: 280px;
  overflow: hidden;
}

.left-panel {
  left: 14px;
}

.right-panel {
  right: 14px;
  width: 302px;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 56px;
  padding: 0 14px;
  border-bottom: 1px solid var(--border);

  h3 {
    margin: 0;
    font-size: 13px;
  }

  p {
    margin: 4px 0 0;
    color: var(--muted);
    font-size: 9px;
  }
}

.live-state {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: #63dfcd;
  font-size: 9px;
  font-weight: 600;
  white-space: nowrap;

  i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 8px var(--accent);
  }
}

.head-icon {
  color: var(--accent);
}

.stat-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 1px;
  border-bottom: 1px solid var(--border);
  background: var(--border);

  > div {
    min-width: 0;
    padding: 12px;
    background: rgba(7, 27, 40, 0.94);
  }

  p {
    margin: 8px 0 3px;
    color: var(--muted);
    font-size: 9px;
  }

  strong {
    font-family: var(--font-number);
    font-size: 21px;
    line-height: 1.2;

    small {
      color: var(--muted);
      font-family: var(--font-sans);
      font-size: 9px;
      font-weight: 500;
    }
  }
}

.stat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 29px;
  height: 29px;
  border: 1px solid currentColor;
  border-radius: 5px;

  &.green {
    background: rgba(45, 212, 191, 0.1);
    color: var(--accent);
  }

  &.red {
    background: rgba(255, 100, 100, 0.1);
    color: var(--danger);
  }

  &.blue {
    background: rgba(88, 166, 255, 0.1);
    color: var(--blue);
  }

  &.amber {
    background: rgba(240, 179, 90, 0.1);
    color: var(--warning);
  }
}

.panel-subhead {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 14px 8px;
  color: var(--muted);
  font-size: 10px;

  b {
    color: var(--accent);
    font-family: var(--font-number);
  }
}

.target-list,
.event-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
}

.target-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 59px;
  padding: 8px 12px;
  border-top: 1px solid rgba(120, 190, 207, 0.1);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s ease;

  &:hover {
    background: rgba(var(--accent-rgb), 0.07);
  }

  &.is-danger {
    background: rgba(255, 100, 100, 0.045);
  }
}

.target-dot {
  width: 8px;
  height: 8px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--accent);
  box-shadow: 0 0 8px var(--accent);

  &.dot-blacklist {
    background: var(--danger);
    box-shadow: 0 0 8px var(--danger);
  }

  &.dot-whitelist {
    background: var(--blue);
    box-shadow: 0 0 8px var(--blue);
  }
}

.target-copy,
.event-copy {
  display: flex;
  min-width: 0;
  flex: 1;
  flex-direction: column;

  strong {
    overflow: hidden;
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    margin-top: 4px;
    overflow: hidden;
    color: var(--muted);
    font-size: 8px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.event-row {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  min-height: 68px;
  padding: 9px 12px;
  border-top: 1px solid rgba(120, 190, 207, 0.1);
  background: transparent;
  text-align: left;
  cursor: pointer;
  transition: background-color 0.16s ease;

  &:hover {
    background: rgba(var(--accent-rgb), 0.07);
  }

  &.is-resolved {
    opacity: 0.62;
  }
}

.event-time {
  width: 48px;
  flex: 0 0 auto;
  color: var(--muted);
  font-family: var(--font-number);
  font-size: 9px;
}

.event-dot {
  width: 6px;
  height: 6px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--info);
  box-shadow: 0 0 7px currentColor;

  &.event-critical {
    background: var(--danger);
  }

  &.event-warning {
    background: var(--warning);
  }
}

.device-summary {
  padding-bottom: 12px;
  border-top: 1px solid var(--border);
  background: rgba(7, 27, 40, 0.72);
}

.device-bars {
  display: flex;
  gap: 5px;
  padding: 2px 14px 0;

  span {
    height: 5px;
    flex: 1;
    border-radius: 3px;
    background: var(--accent);
    box-shadow: 0 0 6px rgba(var(--accent-rgb), 0.4);

    &.device-offline {
      background: #47616c;
      box-shadow: none;
    }

    &.device-maintenance {
      background: var(--danger);
    }

    &.device-standby {
      background: var(--warning);
    }
  }
}

.selected-card {
  position: absolute;
  z-index: 540;
  right: 330px;
  bottom: 74px;
  width: 330px;
  padding: 14px;
  border-color: var(--accent-border);

  header {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
    padding-bottom: 11px;
    border-bottom: 1px solid var(--border);

    span {
      color: var(--accent);
      font-size: 9px;
      font-weight: 700;
    }

    h3 {
      margin: 4px 0;
      font-size: 14px;
    }

    p {
      margin: 0;
      color: var(--muted);
      font-size: 9px;
    }

    button {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 28px;
      height: 28px;
      flex: 0 0 auto;
      border-radius: 4px;
      background: var(--surface-soft);
      color: var(--muted);
      cursor: pointer;
    }
  }
}

.selected-metrics {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 11px;
  padding-top: 11px;

  div {
    min-width: 0;
  }

  small {
    display: block;
    margin-bottom: 4px;
    color: var(--muted);
    font-size: 8px;
  }

  strong {
    display: block;
    overflow-wrap: anywhere;
    color: var(--ink-soft);
    font-size: 10px;
    font-weight: 600;
    line-height: 1.5;
  }
}

.bottom-bar {
  position: absolute;
  z-index: 560;
  right: 14px;
  bottom: 14px;
  left: 14px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  min-height: 50px;
  padding: 7px 10px;
}

.location-state {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;

  > span:last-child {
    display: flex;
    min-width: 0;
    flex-direction: column;
  }

  strong {
    overflow: hidden;
    font-family: var(--font-number);
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    margin-top: 3px;
    overflow: hidden;
    color: var(--muted);
    font-size: 8px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
}

.locate-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  flex: 0 0 auto;
  border: 1px solid rgba(88, 166, 255, 0.3);
  border-radius: 5px;
  background: rgba(88, 166, 255, 0.1);
  color: var(--blue);
}

.map-legend {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 13px;
  color: var(--muted);
  font-size: 9px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 4px;
    white-space: nowrap;
  }

  i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--accent);
  }

  .legend-black {
    background: var(--danger);
  }

  .legend-white {
    background: var(--blue);
  }

  .legend-device {
    border-radius: 1px;
    background: var(--warning);
    transform: rotate(45deg);
  }
}

.map-actions {
  display: flex;
  gap: 7px;

  .btn {
    min-height: 34px;
    padding: 0 11px;
  }
}

.detail-enter-active,
.detail-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.detail-enter-from,
.detail-leave-to {
  transform: translateY(8px);
  opacity: 0;
}

@media (max-width: 1180px) {
  .left-panel {
    width: 246px;
  }

  .right-panel {
    width: 270px;
  }

  .selected-card {
    right: 296px;
  }

  .map-legend {
    display: none;
  }
}

@media (max-width: 900px) {
  .command-screen {
    height: auto;
    min-height: 0;
  }

  .map-shell {
    display: flex;
    height: auto;
    min-height: 0;
    flex-direction: column;
    gap: 8px;
    overflow: visible;
    border: 0;
    background: transparent;
    box-shadow: none;
  }

  .map-real {
    position: relative;
    order: 1;
    height: 520px;
    overflow: hidden;
    border: 1px solid var(--border);
    border-radius: 7px;
  }

  .left-panel,
  .right-panel {
    position: static;
    order: 2;
    width: 100%;
    max-height: none;
  }

  .right-panel {
    order: 3;
  }

  .left-panel {
    bottom: auto;
  }

  .target-list,
  .event-list {
    max-height: 310px;
  }

  .selected-card {
    position: static;
    order: 4;
    width: 100%;
  }

  .bottom-bar {
    position: static;
    order: 5;
    flex-wrap: wrap;
  }

  .location-state {
    flex: 1;
  }
}

@media (max-width: 560px) {
  .map-real {
    height: 430px;
  }

  .bottom-bar {
    align-items: stretch;
    flex-direction: column;
  }

  .map-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}
</style>
