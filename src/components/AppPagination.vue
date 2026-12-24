<script setup lang="ts">
import { computed } from 'vue'
import { ChevronLeft, ChevronRight } from 'lucide-vue-next'

const props = withDefaults(defineProps<{ total: number; page: number; pageSize?: number }>(), {
  pageSize: 8,
})

const emit = defineEmits<{ 'update:page': [page: number] }>()

const pages = computed(() => Math.max(1, Math.ceil(props.total / props.pageSize)))

const go = (target: number) => {
  if (target < 1 || target > pages.value || target === props.page) return
  emit('update:page', target)
}
</script>

<template>
  <div class="pager">
    <span class="pager-info">共 {{ total }} 条记录 · 第 {{ page }} / {{ pages }} 页</span>
    <div class="pager-actions">
      <button class="btn btn-secondary" type="button" :disabled="page <= 1" @click="go(page - 1)">
        <ChevronLeft :size="14" />
        上一页
      </button>
      <button class="btn btn-secondary" type="button" :disabled="page >= pages" @click="go(page + 1)">
        下一页
        <ChevronRight :size="14" />
      </button>
    </div>
  </div>
</template>

<style scoped lang="less">
.pager {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 11px 15px;
  border-top: 1px solid var(--border);
  color: var(--muted);
  font-size: 11px;
}

.pager-actions {
  display: flex;
  gap: 7px;

  .btn {
    min-height: 30px;
    padding: 0 10px;
  }
}

@media (max-width: 560px) {
  .pager {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
