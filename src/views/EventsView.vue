<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { useStore } from 'vuex'
import {
  CheckCircle2,
  MapPin,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
} from 'lucide-vue-next'
import AppPagination from '@/components/AppPagination.vue'
import ModalDialog from '@/components/ModalDialog.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import type { EventLevel, PlatformEvent } from '@/types'
import type { RootState } from '@/store'
import { eventLevelMeta } from '@/utils/labels'

type EventFilter = 'all' | 'pending' | 'resolved'

const store = useStore<RootState>()
const activeFilter = ref<EventFilter>('all')
const levelFilter = ref<'all' | EventLevel>('all')
const query = ref('')
const page = ref(1)
const pageSize = 8
const selected = ref<PlatformEvent | null>(null)
const processingId = ref('')
const refreshing = ref(false)
const flashMessage = ref('')
let flashTimer: number | undefined

const tabs: Array<{ value: EventFilter; label: string }> = [
  { value: 'all', label: '全部事件' },
  { value: 'pending', label: '待处置' },
  { value: 'resolved', label: '已处置' },
]

const levelOptions: Array<{ value: 'all' | EventLevel; label: string }> = [
  { value: 'all', label: '全部等级' },
  { value: 'critical', label: '紧急' },
  { value: 'warning', label: '警告' },
  { value: 'info', label: '提示' },
]

const sortedEvents = computed(() =>
  [...store.state.events].sort((a, b) => b.time.localeCompare(a.time)),
)

const countByFilter = (filter: EventFilter) => {
  if (filter === 'pending') return store.state.events.filter((item) => !item.resolved).length
  if (filter === 'resolved') return store.state.events.filter((item) => item.resolved).length
  return store.state.events.length
}

const filteredEvents = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  return sortedEvents.value.filter((item) => {
    const matchesStatus =
      activeFilter.value === 'all' ||
      (activeFilter.value === 'pending' ? !item.resolved : item.resolved)
    const matchesLevel = levelFilter.value === 'all' || item.level === levelFilter.value
    const matchesKeyword =
      !keyword ||
      [item.title, item.detail, item.source, item.level]
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    return matchesStatus && matchesLevel && matchesKeyword
  })
})

const pagedEvents = computed(() =>
  filteredEvents.value.slice((page.value - 1) * pageSize, page.value * pageSize),
)

const summary = computed(() => {
  const total = store.state.events.length
  const pending = store.state.events.filter((item) => !item.resolved).length
  const critical = store.state.events.filter(
    (item) => item.level === 'critical' && !item.resolved,
  ).length
  return {
    total,
    pending,
    critical,
    resolvedRate: total ? Math.round(((total - pending) / total) * 100) : 0,
  }
})

const showFlash = (message: string) => {
  flashMessage.value = message
  if (flashTimer) window.clearTimeout(flashTimer)
  flashTimer = window.setTimeout(() => {
    flashMessage.value = ''
  }, 2800)
}

const refresh = async () => {
  refreshing.value = true
  try {
    await store.dispatch('initPlatform')
    showFlash('事件数据已刷新')
  } catch (error) {
    showFlash(error instanceof Error ? error.message : '刷新失败')
  } finally {
    refreshing.value = false
  }
}

const toggleResolve = async (event: PlatformEvent) => {
  const nextResolved = !event.resolved
  if (!nextResolved && !window.confirm(`确定撤销“${event.title}”的处置记录吗？`)) return
  processingId.value = event.id
  try {
    const updated = (await store.dispatch('resolveEvent', {
      id: event.id,
      resolved: nextResolved,
    })) as PlatformEvent
    if (selected.value?.id === updated.id) selected.value = updated
    showFlash(nextResolved ? '事件已标记为已处置' : '事件已恢复为待处置')
  } catch (error) {
    showFlash(error instanceof Error ? error.message : '处置失败')
  } finally {
    processingId.value = ''
  }
}

watch([activeFilter, levelFilter, query], () => {
  page.value = 1
})

watch(
  () => filteredEvents.value.length,
  (total) => {
    const maxPage = Math.max(1, Math.ceil(total / pageSize))
    if (page.value > maxPage) page.value = maxPage
  },
)

onMounted(() => {
  if (!store.state.loaded) store.dispatch('initPlatform').catch(() => undefined)
})

onBeforeUnmount(() => {
  if (flashTimer) window.clearTimeout(flashTimer)
})
</script>

<template>
  <div class="page events-page">
    <div class="page-heading">
      <div>
        <h2>告警事件管理</h2>
        <p>集中查看低空安全事件，按等级与处置状态筛选，并完成处置闭环记录。</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-secondary" type="button" :disabled="refreshing" @click="refresh">
          <RefreshCw :size="15" />
          {{ refreshing ? '刷新中…' : '刷新事件' }}
        </button>
      </div>
    </div>

    <Transition name="toast">
      <div v-if="flashMessage" class="toast-message" role="status">
        <CheckCircle2 :size="16" />
        {{ flashMessage }}
      </div>
    </Transition>

    <section class="summary-strip surface">
      <div>
        <span class="summary-icon amber"><ShieldAlert :size="19" /></span>
        <span>
          <p>待处置事件</p>
          <strong>{{ summary.pending }} <small>条</small></strong>
        </span>
        <i>共 {{ summary.total }} 条事件记录</i>
      </div>
      <div>
        <span class="summary-icon red"><ShieldAlert :size="19" /></span>
        <span>
          <p>紧急待处置</p>
          <strong>{{ summary.critical }} <small>条</small></strong>
        </span>
        <i>需优先研判</i>
      </div>
      <div>
        <span class="summary-icon green"><CheckCircle2 :size="19" /></span>
        <span>
          <p>处置完成率</p>
          <strong>{{ summary.resolvedRate }} <small>%</small></strong>
        </span>
        <i>已闭环 {{ summary.total - summary.pending }} 条</i>
      </div>
    </section>

    <section class="surface list-panel">
      <div class="list-toolbar">
        <div class="filter-tabs" aria-label="事件处置状态筛选">
          <button
            v-for="tab in tabs"
            :key="tab.value"
            class="filter-tab"
            :class="{ 'is-active': activeFilter === tab.value }"
            type="button"
            @click="activeFilter = tab.value"
          >
            {{ tab.label }}
            <span class="filter-count">{{ countByFilter(tab.value) }}</span>
          </button>
        </div>
        <div class="toolbar-right">
          <select v-model="levelFilter" class="level-select" aria-label="按风险等级筛选">
            <option v-for="option in levelOptions" :key="option.value" :value="option.value">
              {{ option.label }}
            </option>
          </select>
          <label class="search-box">
            <span class="sr-only">搜索事件</span>
            <Search :size="15" />
            <input v-model="query" type="search" placeholder="搜索事件标题、说明或来源" />
          </label>
        </div>
      </div>

      <div v-if="pagedEvents.length" class="table-wrap">
        <table class="data-table events-table">
          <thead>
            <tr>
              <th>时间</th>
              <th>等级</th>
              <th>事件</th>
              <th>来源</th>
              <th>目标坐标</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="event in pagedEvents" :key="event.id">
              <td>
                <span class="time-cell">{{ event.time }}</span>
              </td>
              <td>
                <StatusBadge
                  :label="eventLevelMeta[event.level].label"
                  :tone="eventLevelMeta[event.level].tone"
                  :dot="false"
                />
              </td>
              <td>
                <button class="event-title" type="button" @click="selected = event">
                  <strong>{{ event.title }}</strong>
                  <small>{{ event.detail }}</small>
                </button>
              </td>
              <td>{{ event.source }}</td>
              <td>
                <span class="cell-main">{{ event.lat.toFixed(4) }}, {{ event.lng.toFixed(4) }}</span>
                <small class="cell-sub">事件发生位置</small>
              </td>
              <td>
                <StatusBadge
                  :label="event.resolved ? '已处置' : '待处置'"
                  :tone="event.resolved ? 'neutral' : 'warning'"
                />
              </td>
              <td>
                <div class="row-actions">
                  <button class="btn btn-quiet" type="button" @click="selected = event">
                    详情
                  </button>
                  <button
                    class="btn btn-quiet"
                    type="button"
                    :disabled="processingId === event.id"
                    @click="toggleResolve(event)"
                  >
                    <template v-if="event.resolved">
                      <RotateCcw :size="13" />
                      撤销
                    </template>
                    <template v-else>
                      <CheckCircle2 :size="13" />
                      处置
                    </template>
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty-state">
        <Search :size="30" />
        <strong>没有匹配的事件</strong>
        <span>请调整处置状态、风险等级或搜索条件。</span>
      </div>

      <AppPagination
        v-if="filteredEvents.length"
        :total="filteredEvents.length"
        :page="page"
        :page-size="pageSize"
        @update:page="page = $event"
      />
    </section>

    <ModalDialog
      :open="Boolean(selected)"
      title="事件详情"
      subtitle="事件处置结果会写回本地 JSON 数据源。"
      width="620px"
      @close="selected = null"
    >
      <div v-if="selected" class="event-detail">
        <div class="detail-head">
          <StatusBadge
            :label="eventLevelMeta[selected.level].label"
            :tone="eventLevelMeta[selected.level].tone"
            :dot="false"
          />
          <StatusBadge
            :label="selected.resolved ? '已处置' : '待处置'"
            :tone="selected.resolved ? 'neutral' : 'warning'"
          />
          <span class="detail-time">{{ selected.time }}</span>
        </div>
        <h3>{{ selected.title }}</h3>
        <p class="detail-text">{{ selected.detail }}</p>
        <dl class="detail-list">
          <div>
            <dt>事件来源</dt>
            <dd>{{ selected.source }}</dd>
          </div>
          <div>
            <dt>目标坐标</dt>
            <dd>{{ selected.lat.toFixed(6) }}, {{ selected.lng.toFixed(6) }}</dd>
          </div>
          <div>
            <dt>处置状态</dt>
            <dd>{{ selected.resolved ? '已处置闭环' : '等待处置' }}</dd>
          </div>
        </dl>
        <p class="detail-hint">
          <MapPin :size="13" />
          该类型事件为教学演示数据，可在首页态势大屏叠加查看发生位置。
        </p>
      </div>
      <template #footer>
        <button class="btn btn-secondary" type="button" @click="selected = null">关闭</button>
        <button
          v-if="selected"
          class="btn btn-primary"
          type="button"
          :disabled="processingId === selected.id"
          @click="toggleResolve(selected)"
        >
          <CheckCircle2 v-if="!selected.resolved" :size="15" />
          <RotateCcw v-else :size="15" />
          {{ selected.resolved ? '撤销处置' : '确认处置' }}
        </button>
      </template>
    </ModalDialog>
  </div>
</template>

<style scoped lang="less">
.summary-strip {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  margin-bottom: 14px;
  overflow: hidden;

  > div {
    display: flex;
    align-items: center;
    gap: 11px;
    min-width: 0;
    padding: 15px 17px;
    border-right: 1px solid var(--border);

    &:last-child {
      border-right: 0;
    }
  }

  > div > span:nth-child(2) {
    display: flex;
    flex-direction: column;
  }

  p {
    margin: 0 0 3px;
    color: var(--muted);
    font-size: 10px;
  }

  strong {
    font-family: var(--font-number);
    font-size: 21px;

    small {
      color: var(--muted);
      font-family: var(--font-sans);
      font-size: 9px;
      font-weight: 500;
    }
  }

  > div > i {
    margin-left: auto;
    color: var(--muted);
    font-size: 9px;
    font-style: normal;
    white-space: nowrap;
  }
}

.summary-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex: 0 0 auto;
  border: 1px solid currentColor;
  border-radius: 6px;

  &.green {
    background: rgba(45, 212, 191, 0.1);
    color: var(--accent);
  }

  &.red {
    background: rgba(255, 100, 100, 0.1);
    color: var(--danger);
  }

  &.amber {
    background: rgba(240, 179, 90, 0.1);
    color: var(--warning);
  }
}

.list-panel {
  overflow: hidden;
}

.list-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  padding: 12px 14px;
  border-bottom: 1px solid var(--border);
}

.toolbar-right {
  display: flex;
  align-items: center;
  gap: 9px;
}

.level-select {
  height: 36px;
  padding: 0 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  background: var(--surface-input);
  color: var(--ink);
  font-size: 12px;
  cursor: pointer;
}

.events-table {
  min-width: 1080px;
}

.time-cell {
  font-family: var(--font-number);
  font-size: 11px;
}

.event-title {
  display: flex;
  max-width: 340px;
  flex-direction: column;
  padding: 0;
  background: transparent;
  text-align: left;
  cursor: pointer;

  strong {
    overflow: hidden;
    color: var(--ink);
    font-size: 11px;
    font-weight: 700;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    margin-top: 4px;
    overflow: hidden;
    color: var(--muted);
    font-size: 9px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  &:hover strong {
    color: var(--accent);
  }
}

.cell-main,
.cell-sub {
  display: block;
}

.cell-main {
  color: var(--ink-soft);
  font-family: var(--font-number);
  font-size: 10px;
}

.cell-sub {
  margin-top: 4px;
  color: var(--muted);
  font-size: 9px;
}

.row-actions {
  display: flex;
  gap: 2px;
}

.event-detail {
  h3 {
    margin: 12px 0 8px;
    font-size: 15px;
  }
}

.detail-head {
  display: flex;
  align-items: center;
  gap: 8px;
}

.detail-time {
  margin-left: auto;
  color: var(--muted);
  font-family: var(--font-number);
  font-size: 11px;
}

.detail-text {
  margin: 0;
  color: var(--ink-soft);
  font-size: 12px;
  line-height: 1.7;
}

.detail-list {
  margin: 16px 0 0;

  > div {
    display: grid;
    grid-template-columns: 82px minmax(0, 1fr);
    padding: 9px 0;
    border-bottom: 1px solid var(--border);
  }

  dt {
    color: var(--muted);
    font-size: 11px;
  }

  dd {
    margin: 0;
    color: var(--ink-soft);
    font-size: 12px;
    overflow-wrap: anywhere;
  }
}

.detail-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin: 14px 0 0;
  color: var(--muted);
  font-size: 10px;
}

.toast-enter-active,
.toast-leave-active {
  transition:
    opacity 0.18s ease,
    transform 0.18s ease;
}

.toast-enter-from,
.toast-leave-to {
  transform: translateY(-5px);
  opacity: 0;
}

@media (max-width: 960px) {
  .list-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .toolbar-right {
    flex-wrap: wrap;
  }
}

@media (max-width: 760px) {
  .summary-strip {
    grid-template-columns: 1fr;

    > div {
      border-right: 0;
      border-bottom: 1px solid var(--border);

      &:last-child {
        border-bottom: 0;
      }
    }
  }
}
</style>
