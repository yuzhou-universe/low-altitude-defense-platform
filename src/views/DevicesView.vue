<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useStore } from 'vuex'
import {
  Camera,
  CheckCircle2,
  Crosshair,
  Pencil,
  Plus,
  Radar,
  RadioTower,
  ScanLine,
  Search,
  Trash2,
  Zap,
} from 'lucide-vue-next'
import ModalDialog from '@/components/ModalDialog.vue'
import AppPagination from '@/components/AppPagination.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import type { DevicePayload, DeviceRecord, DeviceType } from '@/types'
import type { RootState } from '@/store'
import { deviceStatusMeta, deviceTypeMeta } from '@/utils/labels'

type DeviceFilter = 'all' | DeviceType
type DeviceForm = DevicePayload & { id?: string }

const store = useStore<RootState>()
const activeType = ref<DeviceFilter>('all')
const query = ref('')
const modalOpen = ref(false)
const saving = ref(false)
const formError = ref('')
const flashMessage = ref('')
let flashTimer: number | undefined

const typeIcons = {
  detection: ScanLine,
  strike: Zap,
  integrated: Crosshair,
  radar: Radar,
  electro_optical: Camera,
}

const defaultForm = (): DeviceForm => ({
  name: '',
  type: 'detection',
  model: '',
  status: 'online',
  lng: 121.4737,
  lat: 31.2304,
  address: '',
  rangeKm: 5,
  lastSeen: '',
})

const form = reactive<DeviceForm>(defaultForm())
const errors = reactive<Record<string, string>>({})

const tabs: Array<{ value: DeviceFilter; label: string }> = [
  { value: 'all', label: '全部设备' },
  { value: 'detection', label: '侦测' },
  { value: 'strike', label: '打击' },
  { value: 'integrated', label: '侦打一体' },
  { value: 'radar', label: '雷达' },
  { value: 'electro_optical', label: '光电' },
]

const countByType = (type: DeviceFilter) =>
  type === 'all'
    ? store.state.devices.length
    : store.state.devices.filter((item) => item.type === type).length

const filteredDevices = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  return store.state.devices.filter((item) => {
    const matchesType = activeType.value === 'all' || item.type === activeType.value
    const matchesKeyword =
      !keyword ||
      [item.name, item.model, item.address, deviceTypeMeta[item.type].label]
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    return matchesType && matchesKeyword
  })
})

const page = ref(1)
const pageSize = 8

const pagedDevices = computed(() =>
  filteredDevices.value.slice((page.value - 1) * pageSize, page.value * pageSize),
)

watch([activeType, query], () => {
  page.value = 1
})

watch(
  () => filteredDevices.value.length,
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

const openEdit = (device: DeviceRecord) => {
  Object.assign(form, { ...device })
  clearErrors()
  modalOpen.value = true
}

const validate = () => {
  clearErrors()
  if (form.name.trim().length < 2) errors.name = '请输入至少 2 个字符的设备名称'
  if (!form.model.trim()) errors.model = '请输入设备型号'
  if (form.address.trim().length < 2) errors.address = '请输入部署位置'
  if (!Number.isFinite(form.lat) || form.lat < -90 || form.lat > 90) errors.lat = '纬度范围为 -90 至 90'
  if (!Number.isFinite(form.lng) || form.lng < -180 || form.lng > 180) errors.lng = '经度范围为 -180 至 180'
  if (!Number.isFinite(form.rangeKm) || form.rangeKm <= 0) errors.rangeKm = '覆盖半径必须大于 0'
  return Object.keys(errors).length === 0
}

const save = async () => {
  if (!validate()) return
  saving.value = true
  try {
    await store.dispatch('saveDevice', {
      ...form,
      id: form.id,
      name: form.name.trim(),
      model: form.model.trim(),
      address: form.address.trim(),
      lastSeen: form.lastSeen.trim(),
      lat: Number(form.lat),
      lng: Number(form.lng),
      rangeKm: Number(form.rangeKm),
    })
    modalOpen.value = false
    showFlash(form.id ? '设备信息已更新' : '设备已新增')
  } catch (error) {
    formError.value = error instanceof Error ? error.message : '保存失败'
  } finally {
    saving.value = false
  }
}

const remove = async (device: DeviceRecord) => {
  if (!window.confirm(`确定删除“${device.name}”吗？此操作会同步修改本地 JSON 数据。`)) return
  try {
    await store.dispatch('removeDevice', device.id)
    showFlash('设备已删除')
  } catch (error) {
    showFlash(error instanceof Error ? error.message : '删除失败')
  }
}
</script>

<template>
  <div class="page devices-page">
    <div class="page-heading">
      <div>
        <h2>低空反制设备管理</h2>
        <p>统一管理侦测、打击、侦打一体、雷达和光电设备的位置、状态与覆盖范围。</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" type="button" @click="openCreate">
          <Plus :size="16" />
          新增设备
        </button>
      </div>
    </div>

    <Transition name="toast">
      <div v-if="flashMessage" class="toast-message" role="status">
        <CheckCircle2 :size="16" />
        {{ flashMessage }}
      </div>
    </Transition>

    <section class="device-overview surface">
      <div class="overview-main">
        <span><RadioTower :size="21" /></span>
        <div>
          <p>设备在线率</p>
          <strong>
            {{ store.state.stats.devicesOnline }}
            <small>/ {{ store.state.stats.devices }} 台</small>
          </strong>
        </div>
        <i :style="{ width: `${store.state.stats.devices ? (store.state.stats.devicesOnline / store.state.stats.devices) * 100 : 0}%` }" />
      </div>
      <div v-for="tab in tabs.slice(1)" :key="tab.value" class="overview-type">
        <component :is="typeIcons[tab.value as DeviceType]" :size="16" />
        <span>{{ tab.label }}</span>
        <strong>{{ countByType(tab.value) }}</strong>
      </div>
    </section>

    <section class="surface list-panel">
      <div class="list-toolbar">
        <div class="filter-tabs" aria-label="设备类型筛选">
          <button
            v-for="tab in tabs"
            :key="tab.value"
            class="filter-tab"
            :class="{ 'is-active': activeType === tab.value }"
            type="button"
            @click="activeType = tab.value"
          >
            {{ tab.label }}
            <span class="filter-count">{{ countByType(tab.value) }}</span>
          </button>
        </div>
        <label class="search-box">
          <span class="sr-only">搜索设备</span>
          <Search :size="15" />
          <input v-model="query" type="search" placeholder="搜索设备名称、型号或位置" />
        </label>
      </div>

      <div v-if="filteredDevices.length" class="table-wrap">
        <table class="data-table devices-table">
          <thead>
            <tr>
              <th>设备名称 / 型号</th>
              <th>类型</th>
              <th>状态</th>
              <th>部署位置</th>
              <th>覆盖半径</th>
              <th>坐标</th>
              <th>最近在线</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="device in pagedDevices" :key="device.id">
              <td>
                <div class="entity-cell">
                  <span class="device-icon" :class="`device-icon-${device.type}`">
                    <component :is="typeIcons[device.type]" :size="16" />
                  </span>
                  <span>
                    <strong>{{ device.name }}</strong>
                    <small>{{ device.model }}</small>
                  </span>
                </div>
              </td>
              <td>
                <StatusBadge
                  :label="deviceTypeMeta[device.type].label"
                  :tone="deviceTypeMeta[device.type].tone"
                  :dot="false"
                />
              </td>
              <td>
                <StatusBadge
                  :label="deviceStatusMeta[device.status].label"
                  :tone="deviceStatusMeta[device.status].tone"
                />
              </td>
              <td>
                <span class="cell-main">{{ device.address }}</span>
                <small class="cell-sub">真实部署点</small>
              </td>
              <td>
                <strong class="number-cell">{{ device.rangeKm }} km</strong>
              </td>
              <td>
                <span class="cell-main">{{ device.lat.toFixed(4) }}, {{ device.lng.toFixed(4) }}</span>
                <small class="cell-sub">WGS / GCJ 地图坐标</small>
              </td>
              <td>{{ device.lastSeen }}</td>
              <td>
                <div class="row-actions">
                  <button class="btn btn-quiet" type="button" @click="openEdit(device)">
                    <Pencil :size="13" />编辑
                  </button>
                  <button class="btn btn-quiet danger-link" type="button" @click="remove(device)">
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
        <strong>没有匹配的设备</strong>
        <span>请切换设备类型或调整搜索条件。</span>
      </div>

      <AppPagination
        v-if="filteredDevices.length"
        :total="filteredDevices.length"
        :page="page"
        :page-size="pageSize"
        @update:page="page = $event"
      />
    </section>

    <ModalDialog
      :open="modalOpen"
      :title="form.id ? '编辑设备信息' : '新增反制设备'"
      subtitle="设备类型限定为侦测、打击、侦打一体、雷达、光电五类。"
      width="720px"
      @close="modalOpen = false"
    >
      <form class="form-grid" novalidate @submit.prevent="save">
        <div class="field">
          <label for="device-name">设备名称</label>
          <input id="device-name" v-model="form.name" type="text" placeholder="例如：核心区频谱侦测站 01" />
          <span v-if="errors.name" class="field-error">{{ errors.name }}</span>
        </div>
        <div class="field">
          <label for="device-model">设备型号</label>
          <input id="device-model" v-model="form.model" type="text" placeholder="输入设备型号" />
          <span v-if="errors.model" class="field-error">{{ errors.model }}</span>
        </div>
        <div class="field">
          <label for="device-type">设备类型</label>
          <select id="device-type" v-model="form.type">
            <option value="detection">侦测</option>
            <option value="strike">打击</option>
            <option value="integrated">侦打一体</option>
            <option value="radar">雷达</option>
            <option value="electro_optical">光电</option>
          </select>
        </div>
        <div class="field">
          <label for="device-status">运行状态</label>
          <select id="device-status" v-model="form.status">
            <option value="online">在线</option>
            <option value="standby">待命</option>
            <option value="offline">离线</option>
            <option value="maintenance">维护中</option>
          </select>
        </div>
        <div class="field form-span-2">
          <label for="device-address">部署位置</label>
          <input id="device-address" v-model="form.address" type="text" placeholder="例如：人民广场东侧楼顶" />
          <span v-if="errors.address" class="field-error">{{ errors.address }}</span>
        </div>
        <div class="field">
          <label for="device-lat">纬度（Lat）</label>
          <input id="device-lat" v-model.number="form.lat" type="number" step="0.000001" />
          <span v-if="errors.lat" class="field-error">{{ errors.lat }}</span>
        </div>
        <div class="field">
          <label for="device-lng">经度（Lng）</label>
          <input id="device-lng" v-model.number="form.lng" type="number" step="0.000001" />
          <span v-if="errors.lng" class="field-error">{{ errors.lng }}</span>
        </div>
        <div class="field">
          <label for="device-range">覆盖半径（km）</label>
          <input id="device-range" v-model.number="form.rangeKm" type="number" min="0.1" step="0.1" />
          <span v-if="errors.rangeKm" class="field-error">{{ errors.rangeKm }}</span>
        </div>
        <div class="field">
          <label for="device-lastSeen">最近在线时间</label>
          <input id="device-lastSeen" v-model="form.lastSeen" type="text" placeholder="留空时自动填写当前时间" />
        </div>
        <div v-if="formError" class="field-error form-span-2">{{ formError }}</div>
      </form>
      <template #footer>
        <button class="btn btn-secondary" type="button" @click="modalOpen = false">取消</button>
        <button class="btn btn-primary" type="button" :disabled="saving" @click="save">
          {{ saving ? '正在保存…' : '保存设备' }}
        </button>
      </template>
    </ModalDialog>
  </div>
</template>

<style scoped lang="less">
.device-overview {
  display: grid;
  grid-template-columns: minmax(220px, 1.35fr) repeat(5, minmax(100px, 0.65fr));
  margin-bottom: 14px;
  overflow: hidden;
}

.overview-main {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 14px 16px 18px;
  border-right: 1px solid var(--border);
  overflow: hidden;

  > span {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 38px;
    height: 38px;
    border: 1px solid var(--accent-border);
    border-radius: 6px;
    background: var(--accent-soft);
    color: var(--accent);
  }

  p {
    margin: 0 0 3px;
    color: var(--muted);
    font-size: 9px;
  }

  strong {
    font-family: var(--font-number);
    font-size: 21px;

    small {
      color: var(--muted);
      font-family: var(--font-sans);
      font-size: 9px;
    }
  }

  > i {
    position: absolute;
    bottom: 0;
    left: 0;
    height: 2px;
    background: var(--accent);
    box-shadow: 0 0 8px var(--accent);
  }
}

.overview-type {
  display: flex;
  align-items: center;
  gap: 7px;
  padding: 0 12px;
  border-right: 1px solid var(--border);
  color: var(--muted);

  &:last-child {
    border-right: 0;
  }

  svg {
    color: var(--accent);
  }

  span {
    font-size: 10px;
    white-space: nowrap;
  }

  strong {
    margin-left: auto;
    color: var(--ink);
    font-family: var(--font-number);
    font-size: 16px;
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

.devices-table {
  min-width: 1130px;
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
    font-size: 9px;
  }
}

.device-icon {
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

  &.device-icon-strike {
    border-color: rgba(255, 100, 100, 0.3);
    background: rgba(255, 100, 100, 0.1);
    color: var(--danger);
  }

  &.device-icon-integrated {
    border-color: rgba(240, 179, 90, 0.3);
    background: rgba(240, 179, 90, 0.1);
    color: var(--warning);
  }

  &.device-icon-radar {
    border-color: rgba(88, 166, 255, 0.3);
    background: rgba(88, 166, 255, 0.1);
    color: var(--blue);
  }

  &.device-icon-electro_optical {
    border-color: rgba(88, 183, 212, 0.3);
    background: rgba(88, 183, 212, 0.1);
    color: var(--info);
  }
}

.cell-main,
.cell-sub {
  display: block;
}

.cell-main {
  color: var(--ink-soft);
  font-size: 11px;
}

.cell-sub {
  margin-top: 4px;
  color: var(--muted);
  font-size: 9px;
}

.number-cell {
  color: var(--ink);
  font-family: var(--font-number);
  font-size: 12px;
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

@media (max-width: 1200px) {
  .device-overview {
    grid-template-columns: repeat(3, minmax(0, 1fr));

    > div {
      min-height: 62px;
      border-bottom: 1px solid var(--border);
    }
  }

  .overview-main {
    grid-column: span 3;
    border-right: 0;
  }
}

@media (max-width: 760px) {
  .device-overview {
    grid-template-columns: repeat(2, minmax(0, 1fr));

    > div {
      border-right: 1px solid var(--border);
    }
  }

  .overview-main {
    grid-column: span 2;
  }

  .list-toolbar {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
