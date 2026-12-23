<script setup lang="ts">
import { ArrowLeft, MapPinOff } from 'lucide-vue-next'
import { RouterLink } from 'vue-router'
</script>

<template>
  <div class="page not-found">
    <div class="surface not-found-card">
      <span><MapPinOff :size="30" /></span>
      <p>404 / TARGET NOT FOUND</p>
      <h2>没有找到这个页面</h2>
      <small>当前地址不在平台功能范围内，请返回态势大屏。</small>
      <RouterLink class="btn btn-primary" :to="{ name: 'dashboard' }">
        <ArrowLeft :size="16" />
        返回态势大屏
      </RouterLink>
    </div>
  </div>
</template>

<style scoped lang="less">
.not-found {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: calc(100vh - var(--header-height) - 60px);
}

.not-found-card {
  width: min(440px, 100%);
  padding: 38px 28px;
  text-align: center;

  > span {
    display: inline-flex;
    align-items: center;
    justify-content: center;
    width: 58px;
    height: 58px;
    border: 1px solid var(--accent-border);
    border-radius: 9px;
    background: var(--accent-soft);
    color: var(--accent);
  }

  p {
    margin: 18px 0 4px;
    color: var(--accent);
    font-family: var(--font-number);
    font-size: 10px;
    font-weight: 700;
    letter-spacing: 0.1em;
  }

  h2 {
    margin: 0;
    font-size: 22px;
  }

  small {
    display: block;
    margin: 10px 0 22px;
    color: var(--muted);
    font-size: 12px;
    line-height: 1.6;
  }
}
</style>
