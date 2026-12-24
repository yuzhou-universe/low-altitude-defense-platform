import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '@/layouts/AppLayout.vue'
import store from '@/store'

const router = createRouter({
  history: createWebHistory(import.meta.env.BASE_URL),
  routes: [
    {
      path: '/login',
      name: 'login',
      component: () => import('@/views/LoginView.vue'),
      meta: { title: '登录', public: true },
    },
    {
      path: '/',
      component: AppLayout,
      redirect: '/dashboard',
      children: [
        {
          path: 'dashboard',
          name: 'dashboard',
          component: () => import('@/views/DashboardView.vue'),
          meta: {
            title: '态势大屏',
            subtitle: '真实地图定位 · 低空目标态势',
            screen: true,
          },
        },
        {
          path: 'drones',
          name: 'drones',
          component: () => import('@/views/DronesView.vue'),
          meta: { title: '无人机管理', subtitle: '已报备、黑名单与白名单' },
        },
        {
          path: 'devices',
          name: 'devices',
          component: () => import('@/views/DevicesView.vue'),
          meta: { title: '设备管理', subtitle: '侦测、打击、侦打一体、雷达与光电' },
        },
        {
          path: 'zones',
          name: 'zones',
          component: () => import('@/views/ZonesView.vue'),
          meta: { title: '警示区管理', subtitle: '地图电子围栏绘制与保存' },
        },
        {
          path: 'events',
          name: 'events',
          component: () => import('@/views/EventsView.vue'),
          meta: { title: '告警事件', subtitle: '低空安全事件处置与闭环' },
        },
        {
          path: 'personnel',
          name: 'personnel',
          component: () => import('@/views/PersonnelView.vue'),
          meta: { title: '人员管理', subtitle: '值班人员与资质档案' },
        },
        {
          path: 'reports',
          name: 'reports',
          component: () => import('@/views/ReportsView.vue'),
          meta: { title: '统计报表', subtitle: '无人机 / 设备 / 事件 / 人员多维统计' },
        },
        {
          path: 'settings',
          name: 'settings',
          component: () => import('@/views/SettingsView.vue'),
          meta: { title: '设置管理', subtitle: '平台名称、主题、字体与密码' },
        },
        {
          path: ':pathMatch(.*)*',
          name: 'not-found',
          component: () => import('@/views/NotFoundView.vue'),
          meta: { title: '页面未找到', subtitle: '访问路径不存在' },
        },
      ],
    },
  ],
})

router.beforeEach(async (to) => {
  const hasToken = Boolean(store.state.token)

  if (to.meta.public) {
    if (to.name === 'login' && hasToken) {
      try {
        if (!store.state.loaded) await store.dispatch('initPlatform')
        return { name: 'dashboard' }
      } catch {
        await store.dispatch('logout')
        return true
      }
    }
    return true
  }

  if (!hasToken) {
    return { name: 'login', query: { redirect: to.fullPath } }
  }

  if (!store.state.loaded) {
    try {
      await store.dispatch('initPlatform')
    } catch {
      await store.dispatch('logout')
      return { name: 'login', query: { redirect: to.fullPath } }
    }
  }

  return true
})

router.afterEach((to) => {
  const pageTitle = String(to.meta.title ?? '运营平台')
  document.title = `${pageTitle} · ${store.state.settings.platformName}`
})

export default router
