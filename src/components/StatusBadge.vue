<script setup lang="ts">
import type { BadgeTone } from '@/utils/labels'

withDefaults(
  defineProps<{
    label: string
    tone?: BadgeTone
    dot?: boolean
  }>(),
  {
    tone: 'neutral',
    dot: true,
  },
)
</script>

<template>
  <span class="status-badge" :class="`tone-${tone}`">
    <i v-if="dot" aria-hidden="true" />
    {{ label }}
  </span>
</template>

<style scoped lang="less">
.status-badge {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  min-height: 23px;
  padding: 0 8px;
  border: 1px solid transparent;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  line-height: 1;
  white-space: nowrap;

  i {
    width: 5px;
    height: 5px;
    border-radius: 50%;
    background: currentColor;
  }
}

.tone-success {
  border-color: rgba(45, 212, 191, 0.25);
  background: rgba(45, 212, 191, 0.12);
  color: #59e2cf;
}

.tone-warning {
  border-color: rgba(240, 179, 90, 0.26);
  background: rgba(240, 179, 90, 0.12);
  color: #f3c47c;
}

.tone-danger {
  border-color: rgba(255, 100, 100, 0.28);
  background: rgba(255, 100, 100, 0.12);
  color: #ff8d8d;
}

.tone-info {
  border-color: rgba(88, 183, 212, 0.26);
  background: rgba(88, 183, 212, 0.12);
  color: #82cde2;
}

.tone-blue {
  border-color: rgba(88, 166, 255, 0.26);
  background: rgba(88, 166, 255, 0.12);
  color: #8dc0ff;
}

.tone-neutral {
  border-color: rgba(143, 165, 173, 0.2);
  background: rgba(143, 165, 173, 0.1);
  color: #a7bdc5;
}
</style>
