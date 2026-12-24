<script setup lang="ts">
import {
  BarChart3,
  LayoutDashboard,
  Map,
  Plane,
  Radar,
  RadioTower,
  Settings2,
  ShieldAlert,
  ShieldCheck,
  UsersRound,
  X,
} from 'lucide-vue-next'
import { computed } from 'vue'
import { RouterLink } from 'vue-router'
import { useStore } from 'vuex'
import type { RootState } from '@/store'

defineProps<{
  open: boolean
}>()

defineEmits<{
  close: []
}>()

const store = useStore<RootState>()
const platformName = computed(() => store.state.settings.platformName)

const navigation = [
  { name: 'dashboard', label: '态势大屏', icon: LayoutDashboard },
  { name: 'drones', label: '无人机管理', icon: Plane },
  { name: 'devices', label: '设备管理', icon: RadioTower },
  { name: 'zones', label: '警示区管理', icon: Map },
  { name: 'events', label: '告警事件', icon: ShieldAlert },
  { name: 'personnel', label: '人员管理', icon: UsersRound },
  { name: 'reports', label: '统计报表', icon: BarChart3 },
  { name: 'settings', label: '设置管理', icon: Settings2 },
]
</script>

<template>
  <aside class="sidebar" :class="{ 'is-open': open }" aria-label="主导航">
    <div class="brand">
      <span class="brand-mark" aria-hidden="true">
        <Radar :size="22" :stroke-width="2.1" />
      </span>
      <span class="brand-copy">
        <strong>{{ platformName }}</strong>
        <small>LOW-ALTITUDE DEFENSE</small>
      </span>
      <button class="close-button" type="button" aria-label="关闭导航" @click="$emit('close')">
        <X :size="19" />
      </button>
    </div>

    <nav class="nav-list">
      <p class="nav-label">反侦业务</p>
      <RouterLink
        v-for="item in navigation"
        :key="item.name"
        :to="{ name: item.name }"
        class="nav-item"
        active-class="is-active"
        @click="$emit('close')"
      >
        <component :is="item.icon" :size="17" :stroke-width="2" />
        <span>{{ item.label }}</span>
      </RouterLink>
    </nav>

    <div class="sidebar-foot">
      <div class="system-state">
        <ShieldCheck :size="17" />
        <span>
          <strong>本地 JSON API</strong>
          <small>FastAPI 数据链路</small>
        </span>
        <i aria-hidden="true" />
      </div>
      <p>Defense Console · v1.0.0</p>
    </div>
  </aside>
</template>

<style scoped lang="less">
.sidebar {
  position: fixed;
  z-index: 50;
  inset: 0 auto 0 0;
  display: flex;
  flex-direction: column;
  width: var(--sidebar-width);
  padding: 0 12px 16px;
  border-right: 1px solid var(--border);
  background:
    linear-gradient(180deg, rgba(var(--accent-rgb), 0.06), transparent 22%),
    var(--sidebar);
  color: var(--ink-soft);
}

.brand {
  display: flex;
  align-items: center;
  gap: 10px;
  min-height: var(--header-height);
  padding: 0 7px;
  border-bottom: 1px solid var(--border);
}

.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  flex: 0 0 auto;
  border: 1px solid var(--accent-border);
  border-radius: 7px;
  background: var(--accent-soft);
  color: var(--accent);
  box-shadow: inset 0 0 18px rgba(var(--accent-rgb), 0.07);
}

.brand-copy {
  display: flex;
  min-width: 0;
  flex-direction: column;
  line-height: 1.2;

  strong {
    overflow: hidden;
    color: var(--ink);
    font-size: 13px;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    margin-top: 4px;
    color: var(--muted);
    font-family: var(--font-number);
    font-size: 8px;
    letter-spacing: 0.08em;
  }
}

.close-button {
  display: none;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  margin-left: auto;
  border-radius: 5px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.nav-list {
  flex: 1;
  padding-top: 22px;
}

.nav-label {
  margin: 0 10px 9px;
  color: #547582;
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.08em;
}

.nav-item {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  height: 43px;
  margin-bottom: 5px;
  padding: 0 11px;
  border: 1px solid transparent;
  border-radius: 6px;
  color: #86a3ad;
  font-size: 12px;
  font-weight: 600;
  transition:
    background-color 0.18s ease,
    border-color 0.18s ease,
    color 0.18s ease;

  &:hover {
    background: rgba(255, 255, 255, 0.035);
    color: var(--ink);
  }

  &.is-active {
    border-color: var(--accent-border);
    background: var(--accent-soft);
    color: var(--accent);

    &::before {
      position: absolute;
      left: -13px;
      width: 2px;
      height: 20px;
      background: var(--accent);
      box-shadow: 0 0 10px var(--accent);
      content: '';
    }
  }
}

.sidebar-foot {
  padding-top: 15px;
  border-top: 1px solid var(--border);

  > p {
    margin: 12px 4px 0;
    color: #496773;
    font-family: var(--font-number);
    font-size: 9px;
    letter-spacing: 0.04em;
  }
}

.system-state {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 9px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: rgba(255, 255, 255, 0.025);
  color: var(--accent);

  > span {
    display: flex;
    min-width: 0;
    flex-direction: column;
  }

  strong {
    color: var(--ink-soft);
    font-size: 10px;
    font-weight: 600;
  }

  small {
    margin-top: 3px;
    color: var(--muted);
    font-size: 9px;
  }

  i {
    width: 6px;
    height: 6px;
    margin-left: auto;
    border-radius: 50%;
    background: var(--accent);
    box-shadow: 0 0 8px var(--accent);
  }
}

@media (max-width: 1024px) {
  .sidebar {
    transform: translateX(-102%);
    transition: transform 0.24s ease;

    &.is-open {
      transform: translateX(0);
    }
  }

  .close-button {
    display: inline-flex;
  }
}
</style>
