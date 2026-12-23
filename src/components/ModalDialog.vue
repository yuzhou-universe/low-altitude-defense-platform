<script setup lang="ts">
import { X } from 'lucide-vue-next'

withDefaults(
  defineProps<{
    open: boolean
    title: string
    subtitle?: string
    width?: string
  }>(),
  {
    subtitle: '',
    width: '680px',
  },
)

const emit = defineEmits<{
  close: []
}>()
</script>

<template>
  <Teleport to="body">
    <Transition name="modal">
      <div v-if="open" class="modal-layer" role="dialog" aria-modal="true" :aria-label="title">
        <button class="modal-backdrop" type="button" aria-label="关闭弹窗" @click="emit('close')" />
        <section class="modal-panel" :style="{ maxWidth: width }">
          <header class="modal-head">
            <div>
              <h2>{{ title }}</h2>
              <p v-if="subtitle">{{ subtitle }}</p>
            </div>
            <button class="close-button" type="button" aria-label="关闭弹窗" @click="emit('close')">
              <X :size="19" />
            </button>
          </header>
          <div class="modal-body">
            <slot />
          </div>
          <footer v-if="$slots.footer" class="modal-foot">
            <slot name="footer" />
          </footer>
        </section>
      </div>
    </Transition>
  </Teleport>
</template>

<style scoped lang="less">
.modal-layer {
  position: fixed;
  z-index: 100;
  inset: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 22px;
}

.modal-backdrop {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  background: rgba(1, 8, 12, 0.76);
  backdrop-filter: blur(4px);
  cursor: default;
}

.modal-panel {
  position: relative;
  width: 100%;
  max-height: calc(100vh - 44px);
  overflow-y: auto;
  border: 1px solid var(--border-strong);
  border-radius: 9px;
  background: var(--surface-solid);
  box-shadow: var(--shadow-md);
}

.modal-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 19px 21px 16px;
  border-bottom: 1px solid var(--border);

  h2 {
    margin: 0;
    font-size: 17px;
    line-height: 1.3;
  }

  p {
    margin: 5px 0 0;
    color: var(--muted);
    font-size: 11px;
    line-height: 1.5;
  }
}

.close-button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  flex: 0 0 auto;
  border: 1px solid var(--border);
  border-radius: 5px;
  background: var(--surface-soft);
  color: var(--ink-soft);
  cursor: pointer;
}

.modal-body {
  padding: 20px 21px;
}

.modal-foot {
  display: flex;
  justify-content: flex-end;
  gap: 9px;
  padding: 14px 21px;
  border-top: 1px solid var(--border);
  background: rgba(7, 27, 40, 0.45);
}

.modal-enter-active,
.modal-leave-active {
  transition: opacity 0.2s ease;

  .modal-panel {
    transition:
      transform 0.22s ease,
      opacity 0.22s ease;
  }
}

.modal-enter-from,
.modal-leave-to {
  opacity: 0;

  .modal-panel {
    transform: translateY(12px) scale(0.985);
    opacity: 0;
  }
}

@media (max-width: 600px) {
  .modal-layer {
    align-items: flex-end;
    padding: 0;
  }

  .modal-panel {
    max-height: 92vh;
    border-radius: 10px 10px 0 0;
  }
}
</style>
