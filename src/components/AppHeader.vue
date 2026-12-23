<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import { LogOut, Menu, Radio, UserRound } from 'lucide-vue-next'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import type { RootState } from '@/store'

defineEmits<{
  toggleMenu: []
}>()

const route = useRoute()
const router = useRouter()
const store = useStore<RootState>()
const now = ref(new Date())
let timer: number | undefined

const title = computed(() => String(route.meta.title ?? '态势大屏'))
const subtitle = computed(() => String(route.meta.subtitle ?? ''))
const dateLabel = computed(() =>
  new Intl.DateTimeFormat('zh-CN', {
    month: '2-digit',
    day: '2-digit',
    weekday: 'short',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false,
  }).format(now.value),
)

const logout = async () => {
  await store.dispatch('logout')
  await router.replace({ name: 'login' })
}

onMounted(() => {
  timer = window.setInterval(() => {
    now.value = new Date()
  }, 1000)
})

onBeforeUnmount(() => {
  if (timer) window.clearInterval(timer)
})
</script>

<template>
  <header class="topbar">
    <div class="topbar-left">
      <button class="menu-button" type="button" aria-label="打开导航" @click="$emit('toggleMenu')">
        <Menu :size="20" />
      </button>
      <div class="page-identity">
        <h1>{{ title }}</h1>
        <p>{{ subtitle }}</p>
      </div>
    </div>

    <div class="topbar-right">
      <span class="api-state"><Radio :size="13" />API 已连接</span>
      <span class="clock">{{ dateLabel }}</span>
      <div class="operator">
        <span class="avatar"><UserRound :size="17" /></span>
        <span class="operator-copy">
          <strong>{{ store.state.user?.displayName ?? '值班管理员' }}</strong>
          <small>{{ store.state.user?.role ?? '系统管理员' }}</small>
        </span>
      </div>
      <button class="logout-button" type="button" aria-label="退出登录" title="退出登录" @click="logout">
        <LogOut :size="17" />
      </button>
    </div>
  </header>
</template>

<style scoped lang="less">
.topbar {
  position: sticky;
  z-index: 40;
  top: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 18px;
  height: var(--header-height);
  padding: 0 22px;
  border-bottom: 1px solid var(--border);
  background: rgba(4, 18, 27, 0.92);
  backdrop-filter: blur(14px);
}

.topbar-left,
.topbar-right,
.operator {
  display: flex;
  align-items: center;
}

.topbar-left {
  min-width: 0;
  gap: 11px;
}

.topbar-right {
  flex: 0 0 auto;
  gap: 13px;
}

.menu-button,
.logout-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: rgba(10, 34, 48, 0.76);
  color: var(--ink-soft);
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    color 0.18s ease;

  &:hover {
    border-color: var(--accent-border);
    color: var(--accent);
  }
}

.menu-button {
  display: none;
}

.logout-button:hover {
  border-color: rgba(255, 100, 100, 0.32);
  color: #ff8d8d;
}

.page-identity {
  min-width: 0;

  h1 {
    margin: 0;
    font-size: 15px;
    font-weight: 700;
    line-height: 1.3;
  }

  p {
    margin: 3px 0 0;
    color: var(--muted);
    font-size: 10px;
    white-space: nowrap;
  }
}

.api-state {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  padding: 5px 8px;
  border: 1px solid rgba(45, 212, 191, 0.2);
  border-radius: 4px;
  background: rgba(45, 212, 191, 0.08);
  color: #5fe0cd;
  font-size: 10px;
  font-weight: 600;
  white-space: nowrap;
}

.clock {
  padding-right: 13px;
  border-right: 1px solid var(--border);
  color: var(--muted);
  font-family: var(--font-number);
  font-size: 11px;
  white-space: nowrap;
}

.operator {
  gap: 8px;
}

.avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--accent-border);
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
}

.operator-copy {
  display: flex;
  flex-direction: column;
  line-height: 1.25;

  strong {
    font-size: 11px;
    font-weight: 700;
  }

  small {
    margin-top: 3px;
    color: var(--muted);
    font-size: 9px;
  }
}

@media (max-width: 1024px) {
  .menu-button {
    display: inline-flex;
  }
}

@media (max-width: 760px) {
  .api-state,
  .clock,
  .operator-copy {
    display: none;
  }

  .topbar {
    padding: 0 14px;
  }

  .page-identity p {
    display: none;
  }
}
</style>
