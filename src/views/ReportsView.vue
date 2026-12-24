<script setup lang="ts">
import { computed } from 'vue'
import { useStore } from 'vuex'
import {
  Plane,
  RadioTower,
  ShieldAlert,
  MapPinned,
  UsersRound,
  Activity,
} from 'lucide-vue-next'
import type { RootState } from '@/store'
import { deviceTypeMeta, droneCategoryMeta, eventLevelMeta } from '@/utils/labels'

const store = useStore<RootState>()

// 无人机分类统计
const droneStats = computed(() => {
  const groups: Record<string, number> = { reported: 0, blacklist: 0, whitelist: 0 }
  for (const drone of store.state.drones) {
    groups[drone.category] = (groups[drone.category] ?? 0) + 1
  }
  return Object.entries(groups).map(([key, count]) => ({
    key,
    label: droneCategoryMeta[key as keyof typeof droneCategoryMeta]?.label ?? key,
    count,
    tone: droneCategoryMeta[key as keyof typeof droneCategoryMeta]?.tone ?? 'neutral',
  }))
})

// 设备类型统计
const deviceStats = computed(() => {
  const groups: Record<string, number> = {}
  for (const device of store.state.devices) {
    groups[device.type] = (groups[device.type] ?? 0) + 1
  }
  return Object.entries(groups).map(([key, count]) => ({
    key,
    label: deviceTypeMeta[key as keyof typeof deviceTypeMeta]?.label ?? key,
    count,
    online: store.state.devices.filter((d) => d.type === key && d.status === 'online').length,
  }))
})

// 事件等级统计
const eventStats = computed(() => {
  const groups: Record<string, number> = {}
  for (const event of store.state.events) {
    groups[event.level] = (groups[event.level] ?? 0) + 1
  }
  return Object.entries(groups).map(([key, count]) => ({
    key,
    label: eventLevelMeta[key as keyof typeof eventLevelMeta]?.label ?? key,
    count,
    resolved: store.state.events.filter((e) => e.level === key && e.resolved).length,
  }))
})

// 人员在岗统计
const personnelStats = computed(() => {
  const total = store.state.personnel.length
  const onDuty = store.state.personnel.filter((p) => p.status === 'on_duty').length
  return { total, onDuty, offDuty: total - onDuty }
})

// 顶部概览卡片
const overviewCards = computed(() => [
  { label: '无人机总数', value: store.state.drones.length, icon: Plane, color: '#2dd4bf' },
  { label: '设备总数', value: store.state.devices.length, icon: RadioTower, color: '#58a6ff' },
  { label: '警示区域', value: store.state.zones.length, icon: MapPinned, color: '#f0b35a' },
  { label: '事件总数', value: store.state.events.length, icon: Activity, color: '#ff6464' },
])

// 最大占比（用于进度条宽度）
const maxDroneCount = computed(() => Math.max(1, ...droneStats.value.map((d) => d.count)))
const maxDeviceCount = computed(() => Math.max(1, ...deviceStats.value.map((d) => d.count)))
</script>

<template>
  <div class="page">
    <header class="page-heading">
      <div>
        <h2>统计报表</h2>
        <p>无人机 / 设备 / 警示区 / 事件 / 人员的多维统计分析</p>
      </div>
    </header>

    <!-- 顶部概览卡片 -->
    <section class="overview-grid">
      <div v-for="card in overviewCards" :key="card.label" class="surface surface-scan overview-card">
        <span class="overview-icon" :style="{ color: card.color, background: card.color + '22' }">
          <component :is="card.icon" :size="22" />
        </span>
        <div>
          <p>{{ card.label }}</p>
          <strong class="glow-number">{{ card.value }}</strong>
        </div>
      </div>
    </section>

    <div class="report-grid">
      <!-- 无人机分类 -->
      <section class="surface report-panel">
        <div class="section-head">
          <div>
            <h3>无人机分类分布</h3>
            <p>按报备 / 黑名单 / 白名单统计</p>
          </div>
          <Plane :size="18" />
        </div>
        <div class="bar-list">
          <div v-for="item in droneStats" :key="item.key" class="bar-row">
            <div class="bar-label">
              <span>{{ item.label }}</span>
              <b>{{ item.count }} 架</b>
            </div>
            <div class="bar-track">
              <div
                class="bar-fill"
                :style="{
                  width: (item.count / maxDroneCount) * 100 + '%',
                  background: 'var(--accent)',
                }"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- 设备类型 -->
      <section class="surface report-panel">
        <div class="section-head">
          <div>
            <h3>设备类型分布</h3>
            <p>侦测 / 打击 / 侦打一体 / 雷达 / 光电</p>
          </div>
          <RadioTower :size="18" />
        </div>
        <div class="bar-list">
          <div v-for="item in deviceStats" :key="item.key" class="bar-row">
            <div class="bar-label">
              <span>{{ item.label }}</span>
              <b>{{ item.online }}/{{ item.count }} 在线</b>
            </div>
            <div class="bar-track">
              <div
                class="bar-fill"
                :style="{
                  width: (item.count / maxDeviceCount) * 100 + '%',
                  background: '#58a6ff',
                }"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- 事件等级 -->
      <section class="surface report-panel">
        <div class="section-head">
          <div>
            <h3>事件等级分布</h3>
            <p>按严重等级与处置状态统计</p>
          </div>
          <ShieldAlert :size="18" />
        </div>
        <div class="bar-list">
          <div v-for="item in eventStats" :key="item.key" class="bar-row">
            <div class="bar-label">
              <span>{{ item.label }}</span>
              <b>{{ item.resolved }}/{{ item.count }} 已处置</b>
            </div>
            <div class="bar-track">
              <div
                class="bar-fill"
                :style="{
                  width: (item.count / Math.max(1, store.state.events.length)) * 100 + '%',
                  background: '#ff6464',
                }"
              />
            </div>
          </div>
        </div>
      </section>

      <!-- 人员在岗 -->
      <section class="surface report-panel">
        <div class="section-head">
          <div>
            <h3>人员在岗情况</h3>
            <p>值班人员实时在岗率</p>
          </div>
          <UsersRound :size="18" />
        </div>
        <div class="personnel-summary">
          <div class="personnel-item">
            <strong class="glow-number">{{ personnelStats.onDuty }}</strong>
            <span>在岗</span>
          </div>
          <div class="personnel-item">
            <strong>{{ personnelStats.offDuty }}</strong>
            <span>离岗</span>
          </div>
          <div class="personnel-item">
            <strong>{{ personnelStats.total }}</strong>
            <span>总人数</span>
          </div>
          <div class="duty-rate">
            <div class="rate-ring">
              <span>{{ personnelStats.total ? Math.round((personnelStats.onDuty / personnelStats.total) * 100) : 0 }}%</span>
            </div>
            <p>在岗率</p>
          </div>
        </div>
      </section>
    </div>
  </div>
</template>

<style scoped lang="less">
.overview-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 14px;
  margin-bottom: 16px;
}

.overview-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;

  .overview-icon {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 46px;
    height: 46px;
    border-radius: 8px;
  }

  p {
    margin: 0 0 4px;
    color: var(--muted);
    font-size: 11px;
  }

  strong {
    font-family: var(--font-number);
    font-size: 24px;
    color: var(--ink);
  }
}

.report-grid {
  display: grid;
  grid-template-columns: repeat(2, 1fr);
  gap: 14px;
}

.report-panel {
  min-height: 220px;
}

.bar-list {
  padding: 16px;
}

.bar-row {
  margin-bottom: 14px;

  &:last-child {
    margin-bottom: 0;
  }
}

.bar-label {
  display: flex;
  justify-content: space-between;
  margin-bottom: 6px;
  font-size: 12px;
  color: var(--ink-soft);

  b {
    color: var(--muted);
    font-family: var(--font-number);
    font-weight: 600;
  }
}

.bar-track {
  height: 8px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.06);
  overflow: hidden;
}

.bar-fill {
  height: 100%;
  border-radius: 4px;
  transition: width 0.6s ease;
  box-shadow: 0 0 8px rgba(var(--accent-rgb), 0.4);
}

.personnel-summary {
  display: flex;
  align-items: center;
  gap: 20px;
  padding: 20px 16px;
}

.personnel-item {
  display: flex;
  flex-direction: column;
  align-items: center;

  strong {
    font-family: var(--font-number);
    font-size: 26px;
    color: var(--ink);
  }

  span {
    margin-top: 4px;
    color: var(--muted);
    font-size: 11px;
  }
}

.duty-rate {
  margin-left: auto;
  text-align: center;

  p {
    margin: 6px 0 0;
    color: var(--muted);
    font-size: 11px;
  }
}

.rate-ring {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 64px;
  height: 64px;
  border: 3px solid var(--accent);
  border-radius: 50%;
  box-shadow: 0 0 12px rgba(var(--accent-rgb), 0.3);

  span {
    font-family: var(--font-number);
    font-size: 16px;
    font-weight: 700;
    color: var(--accent);
  }
}

@media (max-width: 1024px) {
  .overview-grid {
    grid-template-columns: repeat(2, 1fr);
  }
  .report-grid {
    grid-template-columns: 1fr;
  }
}
</style>
