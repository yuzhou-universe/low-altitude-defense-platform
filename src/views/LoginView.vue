<script setup lang="ts">
import { onMounted, reactive, ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useStore } from 'vuex'
import {
  Eye,
  EyeOff,
  KeyRound,
  LoaderCircle,
  LockKeyhole,
  Radar,
  RefreshCw,
  ShieldCheck,
  UserRound,
} from 'lucide-vue-next'
import { authApi } from '@/api/platform'
import type { CaptchaResponse } from '@/types'
import type { RootState } from '@/store'

const store = useStore<RootState>()
const router = useRouter()
const route = useRoute()

const form = reactive({
  username: 'admin',
  password: '',
  captchaCode: '',
})
const captcha = ref<CaptchaResponse | null>(null)
const captchaLoading = ref(false)
const submitting = ref(false)
const showPassword = ref(false)
const errorMessage = ref('')

const refreshCaptcha = async () => {
  captchaLoading.value = true
  errorMessage.value = ''
  try {
    captcha.value = await authApi.captcha()
    form.captchaCode = ''
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '验证码加载失败'
  } finally {
    captchaLoading.value = false
  }
}

const submit = async () => {
  if (!form.username.trim() || !form.password) {
    errorMessage.value = '请输入账号和密码'
    return
  }
  if (!captcha.value) {
    errorMessage.value = '验证码尚未加载，请刷新后重试'
    return
  }
  if (form.captchaCode.trim().length !== 4) {
    errorMessage.value = '请输入 4 位图片验证码'
    return
  }

  submitting.value = true
  errorMessage.value = ''
  try {
    await store.dispatch('login', {
      username: form.username.trim(),
      password: form.password,
      captcha_id: captcha.value.captcha_id,
      captcha_code: form.captchaCode.trim(),
    })
    await store.dispatch('initPlatform')
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : '/dashboard'
    await router.replace(redirect)
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '登录失败，请重试'
    await refreshCaptcha()
  } finally {
    submitting.value = false
  }
}

onMounted(refreshCaptcha)
</script>

<template>
  <main class="login-page">
    <div class="coordinate coordinate-top">31°14'00.8"N · 121°28'48.1"E</div>
    <div class="coordinate coordinate-bottom">LOW ALTITUDE SURVEILLANCE / 2026</div>

    <section class="login-intro">
      <div class="intro-brand">
        <span><Radar :size="28" :stroke-width="2" /></span>
        <div>
          <strong>{{ store.state.settings.platformName }}</strong>
          <small>LOW-ALTITUDE DEFENSE PLATFORM</small>
        </div>
      </div>

      <div class="intro-copy">
        <p>低空态势感知与反制教学系统</p>
        <h1>{{ store.state.settings.platformName }}</h1>
        <span>面向低空目标的发现、识别、预警与处置，提供统一态势展示和业务管理能力。</span>
      </div>

      <div class="capability-list">
        <div>
          <ShieldCheck :size="18" />
          <span><strong>真实地图定位</strong><small>高德真实底图与浏览器定位</small></span>
        </div>
        <div>
          <Radar :size="18" />
          <span><strong>目标规则管理</strong><small>报备、黑名单与白名单统一管理</small></span>
        </div>
        <div>
          <KeyRound :size="18" />
          <span><strong>本地 JSON API</strong><small>FastAPI 提供完整数据读写接口</small></span>
        </div>
      </div>
    </section>

    <section class="login-panel">
      <div class="panel-head">
        <span class="panel-icon"><LockKeyhole :size="21" /></span>
        <div>
          <h2>身份登录</h2>
          <p>请输入平台账号并完成图片验证</p>
        </div>
      </div>

      <form class="login-form" novalidate @submit.prevent="submit">
        <div class="field">
          <label for="login-username">账号</label>
          <div class="input-wrap">
            <UserRound :size="16" />
            <input
              id="login-username"
              v-model="form.username"
              type="text"
              autocomplete="username"
              placeholder="请输入账号"
            />
          </div>
        </div>

        <div class="field">
          <label for="login-password">密码</label>
          <div class="input-wrap">
            <LockKeyhole :size="16" />
            <input
              id="login-password"
              v-model="form.password"
              :type="showPassword ? 'text' : 'password'"
              autocomplete="current-password"
              placeholder="请输入密码"
            />
            <button
              class="password-toggle"
              type="button"
              :aria-label="showPassword ? '隐藏密码' : '显示密码'"
              @click="showPassword = !showPassword"
            >
              <EyeOff v-if="showPassword" :size="16" />
              <Eye v-else :size="16" />
            </button>
          </div>
        </div>

        <div class="field">
          <label for="login-captcha">图片验证码</label>
          <div class="captcha-row">
            <div class="input-wrap">
              <ShieldCheck :size="16" />
              <input
                id="login-captcha"
                v-model="form.captchaCode"
                type="text"
                inputmode="text"
                maxlength="4"
                autocomplete="off"
                placeholder="4 位验证码"
              />
            </div>
            <button
              class="captcha-button"
              type="button"
              aria-label="刷新图片验证码"
              :disabled="captchaLoading"
              @click="refreshCaptcha"
            >
              <img v-if="captcha" :src="captcha.image" alt="图片验证码" />
              <LoaderCircle v-else :size="19" class="spin" />
              <span class="captcha-refresh"><RefreshCw :size="12" /></span>
            </button>
          </div>
        </div>

        <div v-if="errorMessage" class="login-error" role="alert">{{ errorMessage }}</div>

        <button class="btn btn-primary login-submit" type="submit" :disabled="submitting">
          <LoaderCircle v-if="submitting" :size="16" class="spin" />
          <ShieldCheck v-else :size="16" />
          {{ submitting ? '正在验证…' : '进入平台' }}
        </button>
      </form>

      <div class="demo-account">
        <span>教学演示账号</span>
        <strong>admin</strong>
        <i>/</i>
        <strong>Admin@123</strong>
      </div>
    </section>
  </main>
</template>

<style scoped lang="less">
.login-page {
  position: relative;
  display: grid;
  grid-template-columns: minmax(0, 1.2fr) minmax(360px, 440px);
  align-items: center;
  gap: 7vw;
  min-height: 100vh;
  padding: 54px max(6vw, 44px);
  overflow: hidden;
  background:
    linear-gradient(rgba(72, 150, 176, 0.055) 1px, transparent 1px),
    linear-gradient(90deg, rgba(72, 150, 176, 0.055) 1px, transparent 1px),
    radial-gradient(circle at 28% 46%, rgba(var(--accent-rgb), 0.1), transparent 34%),
    var(--bg-deep);
  background-size:
    48px 48px,
    48px 48px,
    auto,
    auto;

  &::before,
  &::after {
    position: absolute;
    width: 190px;
    height: 190px;
    border-color: var(--accent-border);
    border-style: solid;
    pointer-events: none;
    content: '';
  }

  &::before {
    top: 24px;
    left: 24px;
    border-width: 1px 0 0 1px;
  }

  &::after {
    right: 24px;
    bottom: 24px;
    border-width: 0 1px 1px 0;
  }
}

.coordinate {
  position: absolute;
  color: rgba(132, 180, 195, 0.44);
  font-family: var(--font-number);
  font-size: 9px;
  letter-spacing: 0.12em;
}

.coordinate-top {
  top: 30px;
  right: 34px;
}

.coordinate-bottom {
  bottom: 30px;
  left: 34px;
}

.login-intro,
.login-panel {
  position: relative;
  z-index: 1;
}

.intro-brand {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: clamp(48px, 10vh, 100px);

  > span {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 48px;
    height: 48px;
    border: 1px solid var(--accent-border);
    border-radius: 8px;
    background: var(--accent-soft);
    color: var(--accent);
  }

  > div {
    display: flex;
    flex-direction: column;
  }

  strong {
    font-size: 15px;
  }

  small {
    margin-top: 3px;
    color: var(--muted);
    font-family: var(--font-number);
    font-size: 8px;
    letter-spacing: 0.14em;
  }
}

.intro-copy {
  max-width: 650px;

  > p {
    margin: 0 0 14px;
    color: var(--accent);
    font-size: 12px;
    font-weight: 700;
    letter-spacing: 0.12em;
  }

  h1 {
    margin: 0 0 18px;
    font-size: clamp(36px, 4vw, 58px);
    line-height: 1.16;
    letter-spacing: 0.03em;
  }

  > span {
    display: block;
    max-width: 570px;
    color: #8eaab4;
    font-size: 14px;
    line-height: 1.9;
  }
}

.capability-list {
  display: flex;
  gap: 28px;
  margin-top: clamp(34px, 7vh, 70px);

  > div {
    display: flex;
    align-items: flex-start;
    gap: 9px;
    color: var(--accent);
  }

  span {
    display: flex;
    flex-direction: column;
  }

  strong {
    color: var(--ink-soft);
    font-size: 11px;
    font-weight: 600;
  }

  small {
    margin-top: 5px;
    color: var(--muted);
    font-size: 9px;
  }
}

.login-panel {
  padding: 28px;
  border: 1px solid var(--border-strong);
  border-radius: 10px;
  background: rgba(7, 26, 38, 0.9);
  box-shadow: 0 26px 70px rgba(0, 0, 0, 0.35);
  backdrop-filter: blur(18px);
}

.panel-head {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 25px;
  padding-bottom: 20px;
  border-bottom: 1px solid var(--border);

  h2 {
    margin: 0 0 4px;
    font-size: 19px;
  }

  p {
    margin: 0;
    color: var(--muted);
    font-size: 11px;
  }
}

.panel-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border: 1px solid var(--accent-border);
  border-radius: 7px;
  background: var(--accent-soft);
  color: var(--accent);
}

.login-form {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.input-wrap {
  position: relative;
  display: flex;
  align-items: center;

  > svg {
    position: absolute;
    left: 11px;
    color: var(--muted);
    pointer-events: none;
  }

  input {
    width: 100%;
    height: 42px;
    padding: 0 40px 0 36px;
    border: 1px solid var(--border-strong);
    border-radius: 5px;
    background: var(--surface-input);
    color: var(--ink);
    font-size: 13px;
    transition:
      border-color 0.18s ease,
      box-shadow 0.18s ease;

    &::placeholder {
      color: #537480;
    }

    &:focus {
      border-color: var(--accent);
      box-shadow: 0 0 0 3px var(--accent-soft);
      outline: 0;
    }
  }
}

.password-toggle {
  position: absolute;
  right: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.captcha-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 132px;
  gap: 9px;
}

.captcha-button {
  position: relative;
  height: 42px;
  overflow: hidden;
  border: 1px solid var(--border-strong);
  border-radius: 5px;
  background: var(--surface-input);
  color: var(--muted);
  cursor: pointer;

  img {
    display: block;
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.captcha-refresh {
  position: absolute;
  right: 4px;
  bottom: 4px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 22px;
  height: 22px;
  border: 1px solid var(--border-strong);
  border-radius: 4px;
  background: rgba(4, 18, 27, 0.88);
  color: var(--ink-soft);
}

.login-error {
  padding: 9px 10px;
  border: 1px solid rgba(255, 100, 100, 0.28);
  border-radius: 5px;
  background: rgba(255, 100, 100, 0.1);
  color: #ff9a9a;
  font-size: 11px;
  line-height: 1.5;
}

.login-submit {
  width: 100%;
  height: 42px;
  margin-top: 2px;
}

.demo-account {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  margin-top: 18px;
  padding-top: 16px;
  border-top: 1px solid var(--border);
  color: var(--muted);
  font-size: 10px;

  strong {
    color: var(--ink-soft);
    font-family: var(--font-number);
    font-weight: 600;
  }

  i {
    color: #476571;
    font-style: normal;
  }
}

.spin {
  animation: spin 1s linear infinite;
}

@keyframes spin {
  to {
    transform: rotate(360deg);
  }
}

@media (max-width: 980px) {
  .login-page {
    grid-template-columns: 1fr;
    gap: 34px;
    padding: 72px 24px 42px;
  }

  .login-intro {
    text-align: center;
  }

  .intro-brand,
  .capability-list {
    justify-content: center;
  }

  .intro-brand {
    margin-bottom: 34px;
  }

  .intro-copy {
    margin: 0 auto;
  }

  .capability-list {
    display: none;
  }

  .login-panel {
    width: min(440px, 100%);
    margin: 0 auto;
  }
}

@media (max-width: 520px) {
  .login-page {
    align-items: start;
    padding: 62px 14px 34px;
  }

  .coordinate {
    display: none;
  }

  .intro-copy h1 {
    font-size: 31px;
  }

  .intro-copy > span {
    font-size: 12px;
  }

  .login-panel {
    padding: 22px 18px;
  }
}
</style>
