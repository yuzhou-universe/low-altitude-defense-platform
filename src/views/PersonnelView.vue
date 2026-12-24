<script setup lang="ts">
import { computed, reactive, ref, watch } from 'vue'
import { useStore } from 'vuex'
import {
  BadgeCheck,
  CheckCircle2,
  Pencil,
  Phone,
  Plus,
  Search,
  Trash2,
  UsersRound,
} from 'lucide-vue-next'
import ModalDialog from '@/components/ModalDialog.vue'
import AppPagination from '@/components/AppPagination.vue'
import StatusBadge from '@/components/StatusBadge.vue'
import type { PersonnelPayload, PersonnelRecord, PersonnelStatus } from '@/types'
import type { RootState } from '@/store'
import { personnelRoleMeta, personnelStatusMeta } from '@/utils/labels'

type PersonnelFilter = 'all' | PersonnelStatus
type PersonnelForm = PersonnelPayload & { id?: string }

const store = useStore<RootState>()
const activeFilter = ref<PersonnelFilter>('all')
const query = ref('')
const modalOpen = ref(false)
const saving = ref(false)
const formError = ref('')
const flashMessage = ref('')
let flashTimer: number | undefined

const defaultForm = (): PersonnelForm => ({
  name: '',
  employeeNo: '',
  role: 'operator',
  team: '',
  phone: '',
  status: 'on_duty',
  certification: '',
})

const form = reactive<PersonnelForm>(defaultForm())
const errors = reactive<Record<string, string>>({})

const tabs: Array<{ value: PersonnelFilter; label: string }> = [
  { value: 'all', label: '全部人员' },
  { value: 'on_duty', label: '在岗' },
  { value: 'off_duty', label: '离岗' },
]

const countByStatus = (status: PersonnelFilter) =>
  status === 'all'
    ? store.state.personnel.length
    : store.state.personnel.filter((item) => item.status === status).length

const filteredPersonnel = computed(() => {
  const keyword = query.value.trim().toLowerCase()
  return store.state.personnel.filter((item) => {
    const matchesStatus = activeFilter.value === 'all' || item.status === activeFilter.value
    const matchesKeyword =
      !keyword ||
      [item.name, item.employeeNo, item.team, item.phone, item.certification]
        .join(' ')
        .toLowerCase()
        .includes(keyword)
    return matchesStatus && matchesKeyword
  })
})

const page = ref(1)
const pageSize = 8

const pagedPersonnel = computed(() =>
  filteredPersonnel.value.slice((page.value - 1) * pageSize, page.value * pageSize),
)

watch([activeFilter, query], () => {
  page.value = 1
})

watch(
  () => filteredPersonnel.value.length,
  (total) => {
    const maxPage = Math.max(1, Math.ceil(total / pageSize))
    if (page.value > maxPage) page.value = maxPage
  },
)

const roleCount = (role: PersonnelRecord['role']) =>
  store.state.personnel.filter((item) => item.role === role).length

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

const openEdit = (person: PersonnelRecord) => {
  Object.assign(form, { ...person })
  clearErrors()
  modalOpen.value = true
}

const validate = () => {
  clearErrors()
  if (form.name.trim().length < 2) errors.name = '请输入至少 2 个字符的姓名'
  if (form.employeeNo.trim().length < 2) errors.employeeNo = '请输入工号'
  if (form.team.trim().length < 2) errors.team = '请输入所属班组'
  const phone = form.phone.replace(/[-\s]/g, '')
  if (phone.length < 5 || !/^\d+$/.test(phone)) errors.phone = '请输入有效联系电话'
  if (!form.certification.trim()) errors.certification = '请输入岗位资质'
  return Object.keys(errors).length === 0
}

const save = async () => {
  if (!validate()) return
  saving.value = true
  try {
    await store.dispatch('savePersonnel', {
      ...form,
      id: form.id,
      name: form.name.trim(),
      employeeNo: form.employeeNo.trim(),
      team: form.team.trim(),
      phone: form.phone.trim(),
      certification: form.certification.trim(),
    })
    modalOpen.value = false
    showFlash(form.id ? '人员档案已更新' : '人员档案已新增')
  } catch (error) {
    formError.value = error instanceof Error ? error.message : '保存失败'
  } finally {
    saving.value = false
  }
}

const remove = async (person: PersonnelRecord) => {
  if (!window.confirm(`确定删除“${person.name}”的人员档案吗？`)) return
  try {
    await store.dispatch('removePersonnel', person.id)
    showFlash('人员档案已删除')
  } catch (error) {
    showFlash(error instanceof Error ? error.message : '删除失败')
  }
}
</script>

<template>
  <div class="page personnel-page">
    <div class="page-heading">
      <div>
        <h2>反制队伍与人员档案</h2>
        <p>管理指挥、操作、研判和装备保障人员，记录班组、联系电话与岗位资质。</p>
      </div>
      <div class="page-actions">
        <button class="btn btn-primary" type="button" @click="openCreate">
          <Plus :size="16" />
          新增人员
        </button>
      </div>
    </div>

    <Transition name="toast">
      <div v-if="flashMessage" class="toast-message" role="status">
        <CheckCircle2 :size="16" />
        {{ flashMessage }}
      </div>
    </Transition>

    <section class="personnel-summary">
      <article class="surface summary-main">
        <span class="summary-icon"><UsersRound :size="21" /></span>
        <div>
          <p>在册人员</p>
          <strong>{{ store.state.stats.personnel }} <small>人</small></strong>
        </div>
        <i>{{ store.state.stats.personnelOnDuty }} 人在岗</i>
      </article>
      <article class="surface">
        <span>指挥员</span>
        <strong>{{ roleCount('commander') }}</strong>
      </article>
      <article class="surface">
        <span>操作员</span>
        <strong>{{ roleCount('operator') }}</strong>
      </article>
      <article class="surface">
        <span>研判员</span>
        <strong>{{ roleCount('analyst') }}</strong>
      </article>
      <article class="surface">
        <span>保障员</span>
        <strong>{{ roleCount('maintainer') }}</strong>
      </article>
    </section>

    <section class="surface list-panel">
      <div class="list-toolbar">
        <div class="filter-tabs" aria-label="在岗状态筛选">
          <button
            v-for="tab in tabs"
            :key="tab.value"
            class="filter-tab"
            :class="{ 'is-active': activeFilter === tab.value }"
            type="button"
            @click="activeFilter = tab.value"
          >
            {{ tab.label }}
            <span class="filter-count">{{ countByStatus(tab.value) }}</span>
          </button>
        </div>
        <label class="search-box">
          <span class="sr-only">搜索人员</span>
          <Search :size="15" />
          <input v-model="query" type="search" placeholder="搜索姓名、工号、班组或资质" />
        </label>
      </div>

      <div v-if="filteredPersonnel.length" class="table-wrap">
        <table class="data-table personnel-table">
          <thead>
            <tr>
              <th>人员</th>
              <th>岗位</th>
              <th>所属班组</th>
              <th>联系电话</th>
              <th>岗位资质</th>
              <th>状态</th>
              <th>更新时间</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="person in pagedPersonnel" :key="person.id">
              <td>
                <div class="person-cell">
                  <span class="person-avatar">{{ person.name.slice(0, 1) }}</span>
                  <span>
                    <strong>{{ person.name }}</strong>
                    <small>{{ person.employeeNo }}</small>
                  </span>
                </div>
              </td>
              <td>
                <StatusBadge
                  :label="personnelRoleMeta[person.role].label"
                  :tone="personnelRoleMeta[person.role].tone"
                  :dot="false"
                />
              </td>
              <td>{{ person.team }}</td>
              <td>
                <span class="phone-cell"><Phone :size="13" />{{ person.phone }}</span>
              </td>
              <td>
                <span class="cert-cell"><BadgeCheck :size="14" />{{ person.certification }}</span>
              </td>
              <td>
                <StatusBadge
                  :label="personnelStatusMeta[person.status].label"
                  :tone="personnelStatusMeta[person.status].tone"
                />
              </td>
              <td>{{ person.updatedAt }}</td>
              <td>
                <div class="row-actions">
                  <button class="btn btn-quiet" type="button" @click="openEdit(person)">
                    <Pencil :size="13" />编辑
                  </button>
                  <button class="btn btn-quiet danger-link" type="button" @click="remove(person)">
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
        <strong>没有匹配的人员</strong>
        <span>请调整在岗状态或搜索条件。</span>
      </div>

      <AppPagination
        v-if="filteredPersonnel.length"
        :total="filteredPersonnel.length"
        :page="page"
        :page-size="pageSize"
        @update:page="page = $event"
      />
    </section>

    <ModalDialog
      :open="modalOpen"
      :title="form.id ? '编辑人员档案' : '新增人员档案'"
      subtitle="人员状态会同步计入首页大屏的在岗人数。"
      width="700px"
      @close="modalOpen = false"
    >
      <form class="form-grid" novalidate @submit.prevent="save">
        <div class="field">
          <label for="person-name">姓名</label>
          <input id="person-name" v-model="form.name" type="text" placeholder="输入姓名" />
          <span v-if="errors.name" class="field-error">{{ errors.name }}</span>
        </div>
        <div class="field">
          <label for="person-number">工号</label>
          <input id="person-number" v-model="form.employeeNo" type="text" placeholder="例如：DF-2026-001" />
          <span v-if="errors.employeeNo" class="field-error">{{ errors.employeeNo }}</span>
        </div>
        <div class="field">
          <label for="person-role">岗位</label>
          <select id="person-role" v-model="form.role">
            <option value="commander">指挥员</option>
            <option value="operator">操作员</option>
            <option value="analyst">研判员</option>
            <option value="maintainer">保障员</option>
          </select>
        </div>
        <div class="field">
          <label for="person-status">在岗状态</label>
          <select id="person-status" v-model="form.status">
            <option value="on_duty">在岗</option>
            <option value="off_duty">离岗</option>
          </select>
        </div>
        <div class="field">
          <label for="person-team">所属班组</label>
          <input id="person-team" v-model="form.team" type="text" placeholder="例如：侦测处置一组" />
          <span v-if="errors.team" class="field-error">{{ errors.team }}</span>
        </div>
        <div class="field">
          <label for="person-phone">联系电话</label>
          <input id="person-phone" v-model="form.phone" type="tel" placeholder="例如：138-0000-1001" />
          <span v-if="errors.phone" class="field-error">{{ errors.phone }}</span>
        </div>
        <div class="field form-span-2">
          <label for="person-cert">岗位资质</label>
          <input
            id="person-cert"
            v-model="form.certification"
            type="text"
            placeholder="例如：反无人驾驶航空器操作员"
          />
          <span v-if="errors.certification" class="field-error">{{ errors.certification }}</span>
        </div>
        <div v-if="formError" class="field-error form-span-2">{{ formError }}</div>
      </form>
      <template #footer>
        <button class="btn btn-secondary" type="button" @click="modalOpen = false">取消</button>
        <button class="btn btn-primary" type="button" :disabled="saving" @click="save">
          {{ saving ? '正在保存…' : '保存人员' }}
        </button>
      </template>
    </ModalDialog>
  </div>
</template>

<style scoped lang="less">
.personnel-summary {
  display: grid;
  grid-template-columns: minmax(220px, 1.5fr) repeat(4, minmax(90px, 0.65fr));
  gap: 10px;
  margin-bottom: 14px;

  article {
    min-width: 0;
    padding: 14px 16px;
  }

  article:not(.summary-main) {
    display: flex;
    align-items: center;
    justify-content: space-between;
    gap: 8px;

    span {
      color: var(--muted);
      font-size: 10px;
    }

    strong {
      font-family: var(--font-number);
      font-size: 20px;
    }
  }
}

.summary-main {
  display: flex;
  align-items: center;
  gap: 10px;

  > div {
    display: flex;
    flex-direction: column;
  }

  p {
    margin: 0 0 2px;
    color: var(--muted);
    font-size: 9px;
  }

  strong {
    font-family: var(--font-number);
    font-size: 20px;

    small {
      color: var(--muted);
      font-family: var(--font-sans);
      font-size: 9px;
      font-weight: 500;
    }
  }

  > i {
    margin-left: auto;
    color: var(--accent);
    font-size: 9px;
    font-style: normal;
  }
}

.summary-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  flex: 0 0 auto;
  border: 1px solid var(--accent-border);
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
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

.personnel-table {
  min-width: 1060px;
}

.person-cell {
  display: flex;
  align-items: center;
  gap: 9px;

  > span:last-child {
    display: flex;
    flex-direction: column;
  }

  strong {
    color: var(--ink);
    font-size: 11px;
  }

  small {
    margin-top: 3px;
    color: var(--muted);
    font-family: var(--font-number);
    font-size: 9px;
  }
}

.person-avatar {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border: 1px solid var(--accent-border);
  border-radius: 6px;
  background: var(--accent-soft);
  color: var(--accent);
  font-size: 12px;
  font-weight: 700;
}

.phone-cell,
.cert-cell {
  display: inline-flex;
  align-items: center;
  gap: 5px;
}

.phone-cell svg,
.cert-cell svg {
  color: var(--accent);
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

@media (max-width: 1040px) {
  .personnel-summary {
    grid-template-columns: repeat(4, minmax(0, 1fr));
  }

  .summary-main {
    grid-column: 1 / -1;
  }
}

@media (max-width: 720px) {
  .personnel-summary {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .list-toolbar {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
