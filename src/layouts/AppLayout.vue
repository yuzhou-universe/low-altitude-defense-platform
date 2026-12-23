<script setup lang="ts">
import { ref } from 'vue'
import { RouterView, useRoute } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppSidebar from '@/components/AppSidebar.vue'

const route = useRoute()
const sidebarOpen = ref(false)
</script>

<template>
  <div class="app-shell">
    <AppSidebar :open="sidebarOpen" @close="sidebarOpen = false" />
    <button
      v-if="sidebarOpen"
      class="sidebar-backdrop"
      type="button"
      aria-label="关闭导航"
      @click="sidebarOpen = false"
    />
    <div class="app-main">
      <AppHeader @toggle-menu="sidebarOpen = !sidebarOpen" />
      <main class="page-content" :class="{ 'is-screen': route.meta.screen }">
        <RouterView />
      </main>
    </div>
  </div>
</template>

<style scoped lang="less">
.app-shell {
  min-height: 100vh;
}

.app-main {
  min-width: 0;
  min-height: 100vh;
  margin-left: var(--sidebar-width);
}

.page-content {
  padding: 20px 22px 34px;
}

.page-content.is-screen {
  padding: 10px 12px 12px;
}

.sidebar-backdrop {
  display: none;
}

@media (max-width: 1024px) {
  .app-main {
    margin-left: 0;
  }

  .page-content {
    padding: 18px 16px 30px;
  }

  .page-content.is-screen {
    padding: 8px 10px 12px;
  }

  .sidebar-backdrop {
    position: fixed;
    z-index: 45;
    inset: 0;
    display: block;
    background: rgba(1, 7, 11, 0.68);
    backdrop-filter: blur(2px);
    cursor: default;
  }
}

@media (max-width: 640px) {
  .page-content {
    padding: 16px 12px 28px;
  }

  .page-content.is-screen {
    padding: 8px;
  }
}
</style>
