<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useStore } from 'vuex'
import {
  CheckCircle2,
  Pencil,
  Plane,
  Plus,
  Search,
  ShieldAlert,
  ShieldCheck,
  Trash2,
} from 'lucide-vue-next'
import ModalDialog from '@/components/ModalDialog.vue'
import AppPagination from '@/components/AppPagination.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import type { DroneCategory, DronePayload, DroneRecord } from '@/types'
import type { RootState } from '@/store'
import { droneCategoryMeta, droneStatusMeta } from '@/utils/labels'

type CategoryFilter = 'all' | DroneCategory
type DroneForm = DronePayload & { id?: string }

const store = useStore<RootState>()
const activeCategory = ref<CategoryFilter>('all')
const query = ref('')
const modalOpen = ref(false)
const saving = ref(false)
const formError = ref('')
const flashMessage = ref('')
let flashTimer: number | undefined

const defaultForm = (): DroneForm => ({
  name: '',
  model: '',
  serial: '',
  category: 'reported',
  status: 'flying',
  altitude: 100,
  speed: 8,
  lng: 121.4737,
  lat: 31.2304,
  operator: '',
  note: '',
  track: [],
})

const form = reactive<DroneForm>(defaultForm())
const errors = reactive<Record<string, string>>({})

const tabs: Array<{ value: CategoryFilter; label: string }> = [
  { value: 'all', label: '全部记录' },
  { value: 'reported', label: '已报备在飞' },
  { value: 'blacklist', label: '黑名单' },
  { value: 'whitelist', label: '白名单' },
]

const countByCategory = (category: CategoryFilter) =>
  category === 'all'
    ? store.state.drones.length
    : store.state.drones.filter((item) => item.category === category).length

const filteredDrones = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  return store.state.drones.filter((item) => {
    const matchesCategory = activeCategory.value === 'all' || item.category === activeCategory.value
    const matchesKeyword =
      !keyword ||
      [item.name, item.model, item.serial, item.operator, item.note]
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    return matchesCategory && matchesKeyword
  })
})

const page = ref(1)
const pageSize = 8

const pagedDrones = computed(() =>
  filteredDrones.value.slice((page.value - 1) * pageSize, page.value * pageSize),
)

watch([activeCategory, query], () => {
  page.value = 1
})

watch(
  () => filteredDrones.value.length,
  (total) => {
    const maxPage = Math.max(1, Math.ceil(total / pageSize))
    if (page.value > maxPage) page.value = maxPage
  },
)

const showFlash = (message: string) => {
  flashMessage.value = message
  if (flashTimer) window.clearTimeout(flashTimer)
  flashTimer = window.setTimeout(() => {
    flashMessage.value = ''
  }, 2800)
}

const clearErrors = () => {
  Object.keys(errors).forEach((key) => delete errors[key])
  formError.value = ''
}

const openCreate = () => {
  Object.assign(form, defaultForm())
  clearErrors()
  modalOpen.value = true
}

const openEdit = (drone: DroneRecord) => {
  Object.assign(form, {
    ...drone,
    track: drone.track.map((point) => ({ ...point })),
  })
  clearErrors()
  modalOpen.value = true
}

const validate = () => {
  clearErrors()
  if (form.name.trim().length < 2) errors.name = '请输入至少 2 个字符的名称'
  if (!form.model.trim()) errors.model = '请输入设备型号'
  if (form.serial.trim().length < 2) errors.serial = '请输入序列号或识别特征'
  if (!form.operator.trim()) errors.operator = '请输入所属单位、飞手或布控说明'
  if (!Number.isFinite(form.lat) || form.lat < -90 || form.lat > 90) errors.lat = '纬度范围为 -90 至 90'
  if (!Number.isFinite(form.lng) || form.lng < -180 || form.lng > 180) errors.lng = '经度范围为 -180 至 180'
  return Object.keys(errors).length === 0
}

const save = async () => {
  if (!validate()) return
  saving.value = true
  try {
    await store.dispatch('saveDrone', {
      ...form,
      id: form.id,
      name: form.name.trim(),
      model: form.model.trim(),
      serial: form.serial.trim(),
      operator: form.operator.trim(),
      note: form.note.trim(),
      altitude: Number(form.altitude) || 0,
      speed: Number(form.speed) || 0,
      lat: Number(form.lat),
      lng: Number(form.lng),
    })
    modalOpen.value = false
    showFlash(form.id ? '无人机记录已更新' : '无人机记录已新增')
  } catch (error) {
    formError.value = error instanceof Error ? error.message : '保存失败'
  } finally {
    saving.value = false
  }
}

const remove = async (drone: DroneRecord) => {
  if (!window.confirm(`确定删除“${drone.name}”吗？此操作会同步修改本地 JSON 数据。`)) return
  try {
    await store.dispatch('removeDrone', drone.id)
    showFlash('无人机记录已删除')
  } catch (error) {
    showFlash(error instanceof Error ? error.message : '删除失败')
  }
}
</script>

<template>
  <div class="page drones-page">
    <div class="page-heading">
      <div>
        <h2>无人机分类与规则名单</h2>
        <p>维护已报备在飞、黑名单和白名单目标，数据通过本地 FastAPI JSON 接口持久化。</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" type="button" @click="openCreate">
          <Plus :size="16" />
          新增无人机记录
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
        <span class="summary-icon green"><Plane :size="19" /></span>
        <span><p>已报备在飞</p><strong>{{ store.state.stats.reportedFlying }} <small>架</small></strong></span>
        <i>{{ store.state.stats.reported }} 条档案</i>
      </div>
      <div>
        <span class="summary-icon red"><ShieldAlert :size="19" /></span>
        <span><p>黑名单目标</p><strong>{{ store.state.stats.blacklist }} <small>架</small></strong></span>
        <i>{{ store.state.stats.blacklistFlying }} 架在飞</i>
      </div>
      <div>
        <span class="summary-icon blue"><ShieldCheck :size="19" /></span>
        <span><p>白名单目标</p><strong>{{ store.state.stats.whitelist }} <small>架</small></strong></span>
        <i>授权自动放行</i>
      </div>
    </section>

    <section class="surface list-panel">
      <div class="list-toolbar">
        <div class="filter-tabs" aria-label="无人机分类筛选">
          <button
            v-for="tab in tabs"
            :key="tab.value"
            class="filter-tab"
            :class="{ 'is-active': activeCategory === tab.value }"
            type="button"
            @click="activeCategory = tab.value"
          >
            {{ tab.label }}
            <span class="filter-count">{{ countByCategory(tab.value) }}</span>
          </button>
        </div>
        <label class="search-box">
          <span class="sr-only">搜索无人机记录</span>
          <Search :size="15" />
          <input v-model="query" type="search" placeholder="搜索名称、型号、序列号或单位" />
        </label>
      </div>

      <div v-if="filteredDrones.length" class="table-wrap">
        <table class="data-table drones-table">
          <thead>
            <tr>
              <th>目标名称 / 型号</th>
              <th>分类</th>
              <th>状态</th>
              <th>实时位置</th>
              <th>高度 / 速度</th>
              <th>所属单位 / 飞手</th>
              <th>更新时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="drone in pagedDrones" :key="drone.id">
              <td>
                <div class="entity-cell">
                  <span class="entity-icon" :class="`icon-${drone.category}`"><Plane :size="16" /></span>
                  <span>
                    <strong>{{ drone.name }}</strong>
                    <small>{{ drone.model }} · {{ drone.serial }}</small>
                  </span>
                </div>
              </td>
              <td>
                <StatusBadge
                  :label="droneCategoryMeta[drone.category].label"
                  :tone="droneCategoryMeta[drone.category].tone"
                />
              </td>
              <td>
                <StatusBadge
                  :label="droneStatusMeta[drone.status].label"
                  :tone="droneStatusMeta[drone.status].tone"
                />
              </td>
              <td>
                <span class="cell-main">{{ drone.lat.toFixed(4) }}, {{ drone.lng.toFixed(4) }}</span>
                <small class="cell-sub">真实经纬度坐标</small>
              </td>
              <td>
                <span class="cell-main">{{ drone.altitude }} m · {{ drone.speed }} m/s</span>
                <small class="cell-sub">遥测数据</small>
              </td>
              <td>{{ drone.operator }}</td>
              <td>{{ drone.updatedAt }}</td>
              <td>
                <div class="row-actions">
                  <button class="btn btn-quiet" type="button" @click="openEdit(drone)">
                    <Pencil :size="13" />编辑
                  </button>
                  <button class="btn btn-quiet danger-link" type="button" @click="remove(drone)">
                    <Trash2 :size="13" />删除
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <div v-else class="empty-state">
        <Search :size="30" />
        <strong>没有匹配的无人机记录</strong>
        <span>请调整分类筛选或搜索关键词。</span>
      </div>

      <AppPagination
        v-if="filteredDrones.length"
        :total="filteredDrones.length"
        :page="page"
        :page-size="pageSize"
        @update:page="page = $event"
      />
    </section>

    <ModalDialog
      :open="modalOpen"
      :title="form.id ? '编辑无人机记录' : '新增无人机记录'"
      subtitle="经纬度会直接用于首页真实地图定位。"
      width="760px"
      @close="modalOpen = false"
    >
      <form class="form-grid" novalidate @submit.prevent="save">
        <div class="field">
          <label for="drone-name">目标名称</label>
          <input id="drone-name" v-model="form.name" type="text" placeholder="例如：黑飞目标 A-17" />
          <span v-if="errors.name" class="field-error">{{ errors.name }}</span>
        </div>
        <div class="field">
          <label for="drone-model">型号 / 特征</label>
          <input id="drone-model" v-model="form.model" type="text" placeholder="例如：Unknown / 2.4GHz 图传" />
          <span v-if="errors.model" class="field-error">{{ errors.model }}</span>
        </div>
        <div class="field">
          <label for="drone-serial">序列号 / 识别特征</label>
          <input id="drone-serial" v-model="form.serial" type="text" placeholder="输入序列号或识别特征" />
          <span v-if="errors.serial" class="field-error">{{ errors.serial }}</span>
        </div>
        <div class="field">
          <label for="drone-category">名单分类</label>
          <select id="drone-category" v-model="form.category">
            <option value="reported">已报备在飞</option>
            <option value="blacklist">黑名单</option>
            <option value="whitelist">白名单</option>
          </select>
        </div>
        <div class="field">
          <label for="drone-status">当前状态</label>
          <select id="drone-status" v-model="form.status">
            <option value="flying">飞行中</option>
            <option value="idle">待命</option>
            <option value="offline">离线</option>
            <option value="unknown">身份待核</option>
          </select>
        </div>
        <div class="field">
          <label for="drone-operator">所属单位 / 飞手</label>
          <input id="drone-operator" v-model="form.operator" type="text" placeholder="单位、飞手或布控说明" />
          <span v-if="errors.operator" class="field-error">{{ errors.operator }}</span>
        </div>
        <div class="field">
          <label for="drone-lat">纬度（Lat）</label>
          <input id="drone-lat" v-model.number="form.lat" type="number" step="0.000001" />
          <span v-if="errors.lat" class="field-error">{{ errors.lat }}</span>
        </div>
        <div class="field">
          <label for="drone-lng">经度（Lng）</label>
          <input id="drone-lng" v-model.number="form.lng" type="number" step="0.000001" />
          <span v-if="errors.lng" class="field-error">{{ errors.lng }}</span>
        </div>
        <div class="field">
          <label for="drone-altitude">飞行高度（m）</label>
          <input id="drone-altitude" v-model.number="form.altitude" type="number" min="0" step="1" />
        </div>
        <div class="field">
          <label for="drone-speed">实时速度（m/s）</label>
          <input id="drone-speed" v-model.number="form.speed" type="number" min="0" step="0.1" />
        </div>
        <div class="field form-span-2">
          <label for="drone-note">备注说明</label>
          <textarea id="drone-note" v-model="form.note" placeholder="记录判定依据、飞行计划或处置说明" />
        </div>
        <div v-if="formError" class="field-error form-span-2">{{ formError }}</div>
      </form>
      <template #footer>
        <button class="btn btn-secondary" type="button" @click="modalOpen = false">取消</button>
        <button class="btn btn-primary" type="button" :disabled="saving" @click="save">
          {{ saving ? '正在保存…' : '保存记录' }}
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

  &.blue {
    background: rgba(88, 166, 255, 0.1);
    color: var(--blue);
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

.drones-table {
  min-width: 1120px;
}

.entity-cell {
  display: flex;
  align-items: center;
  gap: 9px;

  > span:last-child {
    display: flex;
    min-width: 0;
    flex-direction: column;
  }

  strong {
    color: var(--ink);
    font-size: 11px;
    font-weight: 700;
  }

  small {
    margin-top: 4px;
    color: var(--muted);
    font-family: var(--font-number);
    font-size: 9px;
  }
}

.entity-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  border: 1px solid var(--accent-border);
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);

  &.icon-blacklist {
    border-color: rgba(255, 100, 100, 0.3);
    background: rgba(255, 100, 100, 0.1);
    color: var(--danger);
  }

  &.icon-whitelist {
    border-color: rgba(88, 166, 255, 0.3);
    background: rgba(88, 166, 255, 0.1);
    color: var(--blue);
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

.danger-link {
  color: #ff8d8d;

  &:hover {
    background: rgba(255, 100, 100, 0.1);
  }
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

  .list-toolbar {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
