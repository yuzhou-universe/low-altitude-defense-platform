<script setup lang="ts">
import { reactive, ref } from 'vue'
import { useStore } from 'vuex'
import {
  CheckCircle2,
  Map,
  PencilLine,
  Plus,
  RotateCcw,
  Save,
  Trash2,
  Undo2,
  X,
} from 'lucide-vue-next'
import RealMap from '@/components/RealMap.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import type { LatLngPoint, WarningZone, ZoneLevel, ZonePayload } from '@/types'
import type { RootState } from '@/store'
import { zoneLevelMeta } from '@/utils/labels'

const store = useStore<RootState>()
const mapRef = ref<InstanceType<typeof RealMap> | null>(null)
const drawing = ref(false)
const saving = ref(false)
const formError = ref('')
const flashMessage = ref('')
const draftPoints = ref<LatLngPoint[]>([])
let flashTimer: number | undefined

const zoneColors: Record<ZoneLevel, string> = {
  no_fly: '#ff6464',
  restricted: '#58a6ff',
  warning: '#f0b35a',
}

const form = reactive<ZonePayload>({
  name: '',
  level: 'warning',
  color: zoneColors.warning,
  points: [],
  note: '',
})

const showFlash = (message: string) => {
  flashMessage.value = message
  if (flashTimer) window.clearTimeout(flashTimer)
  flashTimer = window.setTimeout(() => {
    flashMessage.value = ''
  }, 2800)
}

const startDrawing = () => {
  drawing.value = true
  draftPoints.value = []
  form.name = ''
  form.level = 'warning'
  form.color = zoneColors.warning
  form.note = ''
  formError.value = ''
  mapRef.value?.flyTo({ lat: 31.2304, lng: 121.4737 }, 14)
}

const addPoint = (point: LatLngPoint) => {
  if (!drawing.value) return
  draftPoints.value.push(point)
}

const undoPoint = () => {
  draftPoints.value.pop()
}

const cancelDrawing = () => {
  drawing.value = false
  draftPoints.value = []
  formError.value = ''
}

const onLevelChange = () => {
  form.color = zoneColors[form.level]
}

const saveZone = async () => {
  formError.value = ''
  if (form.name.trim().length < 2) {
    formError.value = '请输入至少 2 个字符的区域名称'
    return
  }
  if (draftPoints.value.length < 3) {
    formError.value = '电子围栏至少需要 3 个地图顶点'
    return
  }

  saving.value = true
  try {
    await store.dispatch('saveZone', {
      name: form.name.trim(),
      level: form.level,
      color: form.color,
      note: form.note.trim(),
      points: draftPoints.value.map((point) => ({ ...point })),
    })
    drawing.value = false
    draftPoints.value = []
    showFlash('电子围栏已保存到本地 JSON 数据')
  } catch (error) {
    formError.value = error instanceof Error ? error.message : '保存失败'
  } finally {
    saving.value = false
  }
}

const focusZone = (zone: WarningZone) => {
  if (zone.points.length) mapRef.value?.flyTo(zone.points[0], 15)
}

const removeZone = async (zone: WarningZone) => {
  if (!window.confirm(`确定删除“${zone.name}”吗？此操作会同步修改 zones.json。`)) return
  try {
    await store.dispatch('removeZone', zone.id)
    showFlash('警示区已删除')
  } catch (error) {
    showFlash(error instanceof Error ? error.message : '删除失败')
  }
}
</script>

<template>
  <div class="page zones-page">
    <div class="page-heading">
      <div>
        <h2>警示区电子围栏</h2>
        <p>在高德真实地图上逐点绘制电子区域，保存后用于态势大屏展示与规则管理。</p>
      </div>
      <div class="page-actions">
        <button v-if="!drawing" class="btn btn-primary" type="button" @click="startDrawing">
          <Plus :size="16" />
          开始绘制区域
        </button>
        <button v-else class="btn btn-secondary" type="button" @click="cancelDrawing">
          <X :size="16" />
          退出绘制
        </button>
      </div>
    </div>

    <Transition name="toast">
      <div v-if="flashMessage" class="toast-message" role="status">
        <CheckCircle2 :size="16" />
        {{ flashMessage }}
      </div>
    </Transition>

    <section class="zone-workspace surface">
      <div class="map-panel">
        <RealMap
          ref="mapRef"
          :zones="store.state.zones"
          :draft-points="draftPoints"
          :drawing="drawing"
          :show-tracks="false"
          @map-click="addPoint"
        />

        <div class="map-toolbar">
          <div v-if="drawing" class="drawing-status">
            <span class="pulse-dot" />
            <span>
              <strong>正在绘制电子围栏</strong>
              <small>点击地图添加顶点，已添加 {{ draftPoints.length }} 个点</small>
            </span>
          </div>
          <div v-else class="drawing-status idle">
            <Map :size="17" />
            <span>
              <strong>区域地图</strong>
              <small>当前共保存 {{ store.state.zones.length }} 个电子区域</small>
            </span>
          </div>

          <div v-if="drawing" class="drawing-actions">
            <button
              class="btn btn-secondary"
              type="button"
              :disabled="!draftPoints.length"
              @click="undoPoint"
            >
              <Undo2 :size="14" />
              撤销顶点
            </button>
            <button class="btn btn-secondary" type="button" @click="cancelDrawing">
              <RotateCcw :size="14" />
              清空重画
            </button>
          </div>
        </div>
      </div>

      <aside class="zone-sidebar">
        <Transition name="drawer-form">
          <form v-if="drawing" class="draw-form" novalidate @submit.prevent="saveZone">
            <div class="side-head">
              <div>
                <h3>保存当前区域</h3>
                <p>顶点共计 {{ draftPoints.length }} 个</p>
              </div>
              <PencilLine :size="17" />
            </div>
            <div class="field">
              <label for="zone-name">区域名称</label>
              <input id="zone-name" v-model="form.name" type="text" placeholder="例如：滨江临时禁飞区" />
            </div>
            <div class="form-row">
              <div class="field">
                <label for="zone-level">区域级别</label>
                <select id="zone-level" v-model="form.level" @change="onLevelChange">
                  <option value="no_fly">禁飞区</option>
                  <option value="restricted">限制区</option>
                  <option value="warning">警示区</option>
                </select>
              </div>
              <div class="field">
                <label for="zone-color">区域颜色</label>
                <input id="zone-color" v-model="form.color" type="color" />
              </div>
            </div>
            <div class="field">
              <label for="zone-note">说明</label>
              <textarea id="zone-note" v-model="form.note" placeholder="填写管理要求或处置说明" />
            </div>
            <div v-if="formError" class="field-error">{{ formError }}</div>
            <button class="btn btn-primary save-zone-button" type="submit" :disabled="saving || draftPoints.length < 3">
              <Save :size="15" />
              {{ saving ? '正在保存…' : draftPoints.length < 3 ? '至少绘制 3 个顶点' : '保存电子区域' }}
            </button>
          </form>
        </Transition>

        <div class="zone-list-head">
          <div>
            <h3>已保存区域</h3>
            <p>点击区域可在地图中定位</p>
          </div>
          <span>{{ store.state.zones.length }}</span>
        </div>

        <div class="zone-list">
          <article v-for="zone in store.state.zones" :key="zone.id" class="zone-item">
            <button class="zone-main" type="button" @click="focusZone(zone)">
              <i :style="{ background: zone.color, boxShadow: `0 0 8px ${zone.color}` }" />
              <span>
                <strong>{{ zone.name }}</strong>
                <small>{{ zone.points.length }} 个顶点 · {{ zone.updatedAt }}</small>
              </span>
              <StatusBadge
                :label="zoneLevelMeta[zone.level].label"
                :tone="zoneLevelMeta[zone.level].tone"
                :dot="false"
              />
            </button>
            <p>{{ zone.note || '暂无补充说明' }}</p>
            <footer>
              <span>{{ zone.points[0].lat.toFixed(4) }}, {{ zone.points[0].lng.toFixed(4) }}</span>
              <button type="button" @click="removeZone(zone)">
                <Trash2 :size="13" />删除
              </button>
            </footer>
          </article>
        </div>
      </aside>
    </section>
  </div>
</template>

<style scoped lang="less">
.zone-workspace {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 348px;
  min-height: 720px;
  overflow: hidden;
}

.map-panel {
  position: relative;
  min-width: 0;
  min-height: 720px;
  border-right: 1px solid var(--border);
}

.map-toolbar {
  position: absolute;
  z-index: 700;
  top: 13px;
  right: 13px;
  left: 13px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  min-height: 50px;
  padding: 7px 9px 7px 12px;
  border: 1px solid var(--border-strong);
  border-radius: 6px;
  background: rgba(4, 20, 30, 0.9);
  box-shadow: 0 8px 26px rgba(0, 0, 0, 0.28);
  backdrop-filter: blur(12px);
}

.drawing-status {
  display: flex;
  align-items: center;
  gap: 9px;
  min-width: 0;

  > span:last-child {
    display: flex;
    min-width: 0;
    flex-direction: column;
  }

  strong {
    font-size: 11px;
    font-weight: 700;
  }

  small {
    margin-top: 3px;
    color: var(--muted);
    font-size: 9px;
  }

  &.idle {
    color: var(--accent);
  }
}

.pulse-dot {
  width: 8px;
  height: 8px;
  flex: 0 0 auto;
  border-radius: 50%;
  background: var(--warning);
  box-shadow: 0 0 10px var(--warning);
  animation: pulse 1.5s ease-in-out infinite;
}

.drawing-actions {
  display: flex;
  gap: 6px;

  .btn {
    min-height: 32px;
    padding: 0 9px;
  }
}

.zone-sidebar {
  display: flex;
  min-width: 0;
  flex-direction: column;
  background: rgba(7, 25, 37, 0.72);
}

.draw-form {
  padding: 15px;
  border-bottom: 1px solid var(--border);
  background: rgba(var(--accent-rgb), 0.035);
}

.side-head,
.zone-list-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;

  h3 {
    margin: 0;
    font-size: 12px;
  }

  p {
    margin: 3px 0 0;
    color: var(--muted);
    font-size: 9px;
  }

  > svg {
    color: var(--accent);
  }
}

.side-head {
  margin-bottom: 13px;
}

.draw-form .field {
  margin-bottom: 11px;
}

.form-row {
  display: grid;
  grid-template-columns: 1fr 80px;
  gap: 9px;

  input[type='color'] {
    padding: 4px;
    cursor: pointer;
  }
}

.save-zone-button {
  width: 100%;
  margin-top: 2px;
}

.zone-list-head {
  padding: 14px 15px 11px;
  border-bottom: 1px solid var(--border);

  > span {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    min-width: 24px;
    height: 24px;
    border: 1px solid var(--accent-border);
    border-radius: 4px;
    background: var(--accent-soft);
    color: var(--accent);
    font-family: var(--font-number);
    font-size: 11px;
  }
}

.zone-list {
  flex: 1;
  min-height: 0;
  max-height: 590px;
  padding: 8px;
  overflow-y: auto;
}

.zone-item {
  margin-bottom: 8px;
  padding: 10px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: rgba(11, 37, 51, 0.68);
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease;

  &:hover {
    border-color: var(--accent-border);
    background: rgba(15, 47, 64, 0.78);
  }

  > p {
    margin: 9px 0;
    color: var(--muted);
    font-size: 10px;
    line-height: 1.55;
  }

  footer {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;
    padding-top: 8px;
    border-top: 1px solid rgba(120, 190, 207, 0.11);

    span {
      color: var(--muted);
      font-family: var(--font-number);
      font-size: 8px;
    }

    button {
      display: inline-flex;
      align-items: center;
      gap: 4px;
      background: transparent;
      color: #ff8d8d;
      font-size: 9px;
      cursor: pointer;
    }
  }
}

.zone-main {
  display: flex;
  align-items: center;
  gap: 8px;
  width: 100%;
  background: transparent;
  text-align: left;
  cursor: pointer;

  > i {
    width: 7px;
    height: 7px;
    flex: 0 0 auto;
    border-radius: 50%;
  }

  > span:nth-child(2) {
    display: flex;
    min-width: 0;
    flex: 1;
    flex-direction: column;
  }

  strong {
    overflow: hidden;
    color: var(--ink);
    font-size: 11px;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  small {
    margin-top: 4px;
    color: var(--muted);
    font-size: 8px;
  }
}

.drawer-form-enter-active,
.drawer-form-leave-active {
  transition:
    opacity 0.2s ease,
    max-height 0.24s ease;
}

.drawer-form-enter-from,
.drawer-form-leave-to {
  max-height: 0;
  padding-top: 0;
  padding-bottom: 0;
  overflow: hidden;
  opacity: 0;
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

@keyframes pulse {
  50% {
    opacity: 0.45;
    transform: scale(0.78);
  }
}

@media (max-width: 1080px) {
  .zone-workspace {
    grid-template-columns: 1fr;
  }

  .map-panel {
    min-height: 560px;
    height: 560px;
    border-right: 0;
    border-bottom: 1px solid var(--border);
  }

  .zone-list {
    max-height: none;
  }
}

@media (max-width: 620px) {
  .map-panel {
    height: 470px;
    min-height: 470px;
  }

  .map-toolbar {
    align-items: stretch;
    flex-direction: column;
  }

  .drawing-actions {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
}
</style>
