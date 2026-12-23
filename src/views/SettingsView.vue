<script setup lang="ts">
import { onBeforeUnmount, reactive, ref, watch } from 'vue'
import { useStore } from 'vuex'
import {
  Building2,
  CheckCircle2,
  KeyRound,
  Palette,
  Save,
  ShieldCheck,
  Type,
} from 'lucide-vue-next'
import { authApi } from '@/api/platform'
import type { FontName, PlatformSettings, ThemeName } from '@/types'
import type { RootState } from '@/store'
import { applyVisualSettings } from '@/utils/visual'

const store = useStore<RootState>()

const themeOptions: Array<{
  value: ThemeName
  name: string
  description: string
  background: string
  accent: string
}> = [
  {
    value: 'aviation',
    name: '航空青蓝',
    description: '深空蓝底与青绿色信号色',
    background: '#04121b',
    accent: '#2dd4bf',
  },
  {
    value: 'government',
    name: '政务深蓝',
    description: '稳重政务蓝与高对比信息层级',
    background: '#07111d',
    accent: '#58a6ff',
  },
  {
    value: 'amber',
    name: '战术琥珀',
    description: '低亮度暖黑底与琥珀警示色',
    background: '#12110d',
    accent: '#f0b35a',
  },
]

const fontOptions: Array<{ value: FontName; label: string; sample: string }> = [
  { value: 'system', label: '系统黑体', sample: '清晰、均衡，适合政务与指挥大屏' },
  { value: 'yahei', label: '微软雅黑 UI', sample: 'Windows 环境显示稳定' },
  { value: 'mono', label: '等宽字体', sample: '强化坐标、编号与情报数据感' },
]

const accentPresets = ['#2dd4bf', '#58a6ff', '#5eead4', '#f0b35a', '#ff7a66', '#a78bfa', '#7dd3fc']

const draft = reactive<PlatformSettings>({ ...store.state.settings })
const saving = ref(false)
const settingsMessage = ref('')
const settingsError = ref('')

const passwordForm = reactive({
  oldPassword: '',
  newPassword: '',
  confirmPassword: '',
})
const passwordSaving = ref(false)
const passwordMessage = ref('')
const passwordError = ref('')

watch(
  () => store.state.settings,
  (settings) => Object.assign(draft, settings),
  { deep: true },
)

watch(
  draft,
  (settings) => {
    applyVisualSettings({ ...settings })
  },
  { deep: true },
)

const selectTheme = (theme: (typeof themeOptions)[number]) => {
  draft.theme = theme.value
  draft.accent = theme.accent
}

const saveSettings = async () => {
  settingsMessage.value = ''
  settingsError.value = ''
  if (draft.platformName.trim().length < 2) {
    settingsError.value = '平台名称至少需要 2 个字符'
    return
  }

  saving.value = true
  try {
    const settings = await store.dispatch('saveSettings', {
      ...draft,
      platformName: draft.platformName.trim(),
    })
    Object.assign(draft, settings)
    settingsMessage.value = '平台设置已保存并同步应用'
  } catch (error) {
    settingsError.value = error instanceof Error ? error.message : '保存失败'
  } finally {
    saving.value = false
  }
}

const changePassword = async () => {
  passwordMessage.value = ''
  passwordError.value = ''

  if (!passwordForm.oldPassword || !passwordForm.newPassword) {
    passwordError.value = '请填写原密码和新密码'
    return
  }
  if (passwordForm.newPassword.length < 8) {
    passwordError.value = '新密码至少需要 8 个字符'
    return
  }
  if (passwordForm.newPassword !== passwordForm.confirmPassword) {
    passwordError.value = '两次输入的新密码不一致'
    return
  }

  passwordSaving.value = true
  try {
    await authApi.changePassword({
      old_password: passwordForm.oldPassword,
      new_password: passwordForm.newPassword,
    })
    passwordMessage.value = '密码修改成功，下次登录请使用新密码'
    passwordForm.oldPassword = ''
    passwordForm.newPassword = ''
    passwordForm.confirmPassword = ''
  } catch (error) {
    passwordError.value = error instanceof Error ? error.message : '密码修改失败'
  } finally {
    passwordSaving.value = false
  }
}

onBeforeUnmount(() => {
  applyVisualSettings(store.state.settings)
})
</script>

<template>
  <div class="page settings-page">
    <div class="page-heading">
      <div>
        <h2>平台设置与账号安全</h2>
        <p>修改平台名称、主题肤色和字体后可实时预览，保存后写入本地 settings.json。</p>
      </div>
    </div>

    <section class="settings-layout">
      <div class="settings-main">
        <article class="surface settings-card">
          <header class="section-head">
            <div>
              <h3><Building2 :size="16" />平台名称</h3>
              <p>显示在登录页、侧边导航与浏览器标题中</p>
            </div>
          </header>
          <div class="card-body">
            <div class="field">
              <label for="platform-name">平台显示名称</label>
              <input
                id="platform-name"
                v-model="draft.platformName"
                type="text"
                maxlength="30"
                placeholder="无人机低空反侦平台"
              />
            </div>
          </div>
        </article>

        <article class="surface settings-card">
          <header class="section-head">
            <div>
              <h3><Palette :size="16" />主题换肤与自由肤色</h3>
              <p>选择基础风格，再使用取色器自由调整强调色</p>
            </div>
          </header>
          <div class="card-body appearance-body">
            <div class="setting-block">
              <h4>基础主题</h4>
              <div class="theme-grid">
                <button
                  v-for="theme in themeOptions"
                  :key="theme.value"
                  class="theme-option"
                  :class="{ 'is-active': draft.theme === theme.value }"
                  type="button"
                  @click="selectTheme(theme)"
                >
                  <span
                    class="theme-preview"
                    :style="{ background: theme.background, '--sample-accent': theme.accent }"
                  >
                    <i />
                    <b />
                    <em />
                  </span>
                  <span class="theme-copy">
                    <strong>{{ theme.name }}</strong>
                    <small>{{ theme.description }}</small>
                  </span>
                  <CheckCircle2 v-if="draft.theme === theme.value" :size="16" />
                </button>
              </div>
            </div>

            <div class="setting-block">
              <h4>自由肤色</h4>
              <div class="accent-row">
                <label class="color-picker">
                  <input v-model="draft.accent" type="color" aria-label="自定义强调色" />
                  <span :style="{ background: draft.accent }" />
                  <strong>{{ draft.accent.toUpperCase() }}</strong>
                </label>
                <div class="accent-presets">
                  <button
                    v-for="color in accentPresets"
                    :key="color"
                    type="button"
                    :class="{ 'is-active': draft.accent.toLowerCase() === color.toLowerCase() }"
                    :style="{ background: color }"
                    :aria-label="`选择颜色 ${color}`"
                    @click="draft.accent = color"
                  />
                </div>
              </div>
            </div>

            <div class="setting-block">
              <h4><Type :size="15" />字体设置</h4>
              <div class="font-options">
                <button
                  v-for="font in fontOptions"
                  :key="font.value"
                  type="button"
                  :class="{ 'is-active': draft.font === font.value }"
                  @click="draft.font = font.value"
                >
                  <strong>{{ font.label }}</strong>
                  <small>{{ font.sample }}</small>
                </button>
              </div>
            </div>
          </div>
          <footer class="settings-foot">
            <span v-if="settingsError" class="field-error">{{ settingsError }}</span>
            <span v-else-if="settingsMessage" class="success-text"><CheckCircle2 :size="14" />{{ settingsMessage }}</span>
            <span v-else class="foot-hint">修改会立即预览，点击保存后持久化。</span>
            <button class="btn btn-primary" type="button" :disabled="saving" @click="saveSettings">
              <Save :size="15" />
              {{ saving ? '正在保存…' : '保存平台设置' }}
            </button>
          </footer>
        </article>
      </div>

      <aside class="settings-side">
        <article class="surface preview-card">
          <header class="section-head">
            <div>
              <h3>实时外观预览</h3>
              <p>当前草稿效果</p>
            </div>
          </header>
          <div
            class="mini-screen"
            :style="{ '--mini-accent': draft.accent, background: themeOptions.find((item) => item.value === draft.theme)?.background }"
          >
            <div class="mini-top">
              <span><i />{{ draft.platformName }}</span>
              <b>DEMO</b>
            </div>
            <div class="mini-map">
              <i class="ring ring-one" />
              <i class="ring ring-two" />
              <span class="mini-target target-one" />
              <span class="mini-target target-two" />
              <span class="mini-target target-three" />
            </div>
            <div class="mini-metrics">
              <span><small>在飞目标</small><strong>04</strong></span>
              <span><small>在线设备</small><strong>05</strong></span>
              <span><small>未处置事件</small><strong>02</strong></span>
            </div>
          </div>
        </article>

        <article class="surface settings-card password-card">
          <header class="section-head">
            <div>
              <h3><KeyRound :size="16" />修改密码</h3>
              <p>密码使用 SHA-256 哈希后写入本地 JSON</p>
            </div>
          </header>
          <form class="card-body password-form" novalidate @submit.prevent="changePassword">
            <div class="field">
              <label for="old-password">原密码</label>
              <input
                id="old-password"
                v-model="passwordForm.oldPassword"
                type="password"
                autocomplete="current-password"
                placeholder="请输入原密码"
              />
            </div>
            <div class="field">
              <label for="new-password">新密码</label>
              <input
                id="new-password"
                v-model="passwordForm.newPassword"
                type="password"
                autocomplete="new-password"
                placeholder="至少 8 个字符"
              />
            </div>
            <div class="field">
              <label for="confirm-password">确认新密码</label>
              <input
                id="confirm-password"
                v-model="passwordForm.confirmPassword"
                type="password"
                autocomplete="new-password"
                placeholder="再次输入新密码"
              />
            </div>
            <div v-if="passwordError" class="field-error">{{ passwordError }}</div>
            <div v-if="passwordMessage" class="success-text"><CheckCircle2 :size="14" />{{ passwordMessage }}</div>
            <button class="btn btn-secondary password-submit" type="submit" :disabled="passwordSaving">
              <ShieldCheck :size="15" />
              {{ passwordSaving ? '正在修改…' : '确认修改密码' }}
            </button>
          </form>
        </article>
      </aside>
    </section>
  </div>
</template>

<style scoped lang="less">
.settings-layout {
  display: grid;
  grid-template-columns: minmax(0, 1.35fr) minmax(300px, 0.65fr);
  align-items: start;
  gap: 14px;
}

.settings-main,
.settings-side {
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.settings-card,
.preview-card {
  overflow: hidden;
}

.section-head h3 {
  display: inline-flex;
  align-items: center;
  gap: 7px;

  svg {
    color: var(--accent);
  }
}

.card-body {
  padding: 17px;
}

.appearance-body {
  display: flex;
  flex-direction: column;
  gap: 21px;
}

.setting-block h4 {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin: 0 0 11px;
  color: var(--ink-soft);
  font-size: 11px;
  font-weight: 600;

  svg {
    color: var(--accent);
  }
}

.theme-grid {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 10px;
}

.theme-option {
  position: relative;
  display: flex;
  flex-direction: column;
  gap: 9px;
  padding: 9px;
  border: 1px solid var(--border);
  border-radius: 6px;
  background: rgba(10, 34, 48, 0.52);
  text-align: left;
  cursor: pointer;
  transition:
    border-color 0.18s ease,
    background-color 0.18s ease;

  &:hover {
    border-color: var(--border-strong);
    background: var(--surface-soft);
  }

  &.is-active {
    border-color: var(--accent);
    background: var(--accent-soft);
  }

  > svg {
    position: absolute;
    top: 14px;
    right: 14px;
    color: var(--accent);
  }
}

.theme-preview {
  position: relative;
  display: block;
  height: 70px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 4px;

  i,
  b,
  em {
    position: absolute;
    display: block;
    border-radius: 2px;
    background: var(--sample-accent);
  }

  i {
    top: 12px;
    left: 11px;
    width: 25px;
    height: 5px;
    opacity: 0.9;
  }

  b {
    top: 25px;
    left: 11px;
    width: 60px;
    height: 24px;
    background: rgba(255, 255, 255, 0.08);
  }

  em {
    top: 27px;
    right: 11px;
    width: 28px;
    height: 28px;
    border: 2px solid var(--sample-accent);
    border-radius: 50%;
    background: transparent;
  }
}

.theme-copy {
  display: flex;
  flex-direction: column;

  strong {
    font-size: 11px;
  }

  small {
    min-height: 28px;
    margin-top: 4px;
    color: var(--muted);
    font-size: 9px;
    line-height: 1.45;
  }
}

.accent-row {
  display: flex;
  align-items: center;
  gap: 14px;
  flex-wrap: wrap;
}

.color-picker {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  height: 38px;
  padding: 0 10px;
  border: 1px solid var(--border-strong);
  border-radius: 5px;
  background: var(--surface-input);
  cursor: pointer;

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
  }

  span {
    width: 19px;
    height: 19px;
    border: 2px solid rgba(255, 255, 255, 0.55);
    border-radius: 4px;
  }

  strong {
    font-family: var(--font-number);
    font-size: 11px;
  }
}

.accent-presets {
  display: flex;
  gap: 7px;

  button {
    width: 25px;
    height: 25px;
    border: 2px solid transparent;
    border-radius: 5px;
    cursor: pointer;
    transition: transform 0.16s ease;

    &:hover {
      transform: translateY(-2px);
    }

    &.is-active {
      border-color: #fff;
      box-shadow: 0 0 0 2px var(--bg);
    }
  }
}

.font-options {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  gap: 9px;

  button {
    display: flex;
    flex-direction: column;
    align-items: flex-start;
    padding: 10px;
    border: 1px solid var(--border);
    border-radius: 5px;
    background: rgba(10, 34, 48, 0.52);
    text-align: left;
    cursor: pointer;

    &.is-active {
      border-color: var(--accent);
      background: var(--accent-soft);
    }
  }

  strong {
    font-size: 10px;
  }

  small {
    margin-top: 5px;
    color: var(--muted);
    font-size: 8px;
    line-height: 1.45;
  }
}

.settings-foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 14px;
  min-height: 58px;
  padding: 10px 17px;
  border-top: 1px solid var(--border);
  background: rgba(7, 27, 40, 0.48);
}

.foot-hint {
  color: var(--muted);
  font-size: 10px;
}

.success-text {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  color: var(--accent);
  font-size: 10px;
  font-weight: 600;
}

.mini-screen {
  --mini-accent: var(--accent);
  margin: 14px;
  padding: 12px;
  border: 1px solid rgba(255, 255, 255, 0.1);
  border-radius: 6px;

  * {
    border-color: rgba(255, 255, 255, 0.11);
  }
}

.mini-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 11px;
  color: #e7f6fa;
  font-size: 9px;

  span {
    display: inline-flex;
    align-items: center;
    gap: 5px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }

  i {
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: var(--mini-accent);
    box-shadow: 0 0 7px var(--mini-accent);
  }

  b {
    color: var(--mini-accent);
    font-family: var(--font-number);
    font-size: 8px;
  }
}

.mini-map {
  position: relative;
  height: 140px;
  overflow: hidden;
  border: 1px solid rgba(255, 255, 255, 0.08);
  background:
    linear-gradient(rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    linear-gradient(90deg, rgba(255, 255, 255, 0.04) 1px, transparent 1px),
    rgba(20, 65, 82, 0.28);
  background-size: 22px 22px;
}

.ring {
  position: absolute;
  top: 50%;
  left: 50%;
  border: 1px solid var(--mini-accent) !important;
  border-radius: 50%;
  opacity: 0.34;
  transform: translate(-50%, -50%);

  &.ring-one {
    width: 72px;
    height: 72px;
  }

  &.ring-two {
    width: 120px;
    height: 120px;
  }
}

.mini-target {
  position: absolute;
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--mini-accent);
  box-shadow: 0 0 8px var(--mini-accent);

  &.target-one {
    top: 32%;
    left: 27%;
  }

  &.target-two {
    top: 58%;
    left: 66%;
    background: #58a6ff;
  }

  &.target-three {
    top: 22%;
    right: 18%;
    background: #ff6464;
  }
}

.mini-metrics {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  gap: 5px;
  margin-top: 8px;

  span {
    display: flex;
    flex-direction: column;
    padding: 7px;
    border: 1px solid rgba(255, 255, 255, 0.08);
    background: rgba(0, 0, 0, 0.16);
  }

  small {
    color: #7693a0;
    font-size: 7px;
  }

  strong {
    margin-top: 3px;
    color: #e8f8fb;
    font-family: var(--font-number);
    font-size: 14px;
  }
}

.password-form {
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.password-submit {
  width: 100%;
  margin-top: 2px;
}

@media (max-width: 1080px) {
  .settings-layout {
    grid-template-columns: 1fr;
  }

  .settings-side {
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 720px) {
  .theme-grid,
  .font-options,
  .settings-side {
    grid-template-columns: 1fr;
  }

  .settings-foot {
    align-items: stretch;
    flex-direction: column;

    .btn {
      width: 100%;
    }
  }
}
</style>
