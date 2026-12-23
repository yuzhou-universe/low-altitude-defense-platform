<script setup lang="ts">
import { watch } from 'vue'
import { useStore } from 'vuex'
import { applyVisualSettings } from '@/utils/visual'
import type { RootState } from '@/store'

const store = useStore<RootState>()

watch(
  () => store.state.settings,
  (settings) => applyVisualSettings(settings),
  { deep: true, immediate: true },
)
</script>

<template>
  <RouterView />
</template>
