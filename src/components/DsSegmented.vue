<script setup lang="ts">
import { computed, nextTick, ref } from 'vue'
import { areaStyle, type AreaColor } from '../areas'
import { segmentFor } from './segmented'

export interface Segment {
  key: string
  label: string
}

const props = withDefaults(
  defineProps<{
    modelValue: string
    options: Segment[]
    area?: AreaColor
    label?: string
    size?: 'sm' | 'md'
    disabled?: boolean
    wrap?: boolean
  }>(),
  { area: undefined, label: 'Choose one', size: 'md', disabled: false, wrap: false },
)

const emit = defineEmits<{ 'update:modelValue': [value: string] }>()
const group = ref<HTMLElement | null>(null)
const focusable = computed(() => props.options.some(option => option.key === props.modelValue) ? props.modelValue : props.options[0]?.key)

async function move(event: KeyboardEvent) {
  const next = segmentFor(props.options.map(option => option.key), props.modelValue, event.key)
  if (next === null) return
  event.preventDefault()
  emit('update:modelValue', next)
  await nextTick()
  group.value?.querySelector<HTMLElement>(`[data-key="${CSS.escape(next)}"]`)?.focus()
}

const style = computed(() => areaStyle(props.area))
</script>

<template>
  <div
    class="ds-segmented"
    :class="[`ds-segmented--${size}`, { 'ds-segmented--wrap': wrap }]"
    :style="style"
    role="radiogroup"
    :aria-label="label"
    ref="group"
    @keydown="move"
  >
    <button
      v-for="option of options"
      :key="option.key"
      type="button"
      role="radio"
      class="ds-segmented__option"
      :class="{ 'ds-segmented__option--on': option.key === modelValue }"
      :aria-checked="option.key === modelValue"
      :tabindex="option.key === focusable ? 0 : -1"
      :data-key="option.key"
      :disabled="disabled"
      @click="emit('update:modelValue', option.key)"
    >
      {{ option.label }}
    </button>
  </div>
</template>

<style scoped>
.ds-segmented {
  display: inline-flex;
  width: fit-content;
  max-width: 100%;
  gap: 2px;
  padding: 2px;
  overflow-x: auto;
  border-radius: var(--ds-radius-md);
  background: var(--ds-bg-muted);
  scrollbar-width: none;
}

.ds-segmented--md { min-height: var(--ds-control-height-sm); }

.ds-segmented::-webkit-scrollbar { display: none; }

.ds-segmented--wrap { display: flex; width: 100%; overflow: visible; }
.ds-segmented--wrap .ds-segmented__option { flex: 1 1 0; min-width: 0; white-space: normal; text-align: center; }

.ds-segmented__option {
  flex: 0 0 auto;
  padding: 0.3rem 0.75rem;
  border: 0;
  border-radius: var(--ds-radius-sm);
  background: transparent;
  color: var(--ds-text-secondary);
  font: inherit;
  font-size: var(--ds-text-sm);
  line-height: 1.3;
  white-space: nowrap;
  cursor: pointer;
}

.ds-segmented--sm .ds-segmented__option { padding: 0.2rem 0.6rem; font-size: var(--ds-text-xs); }
.ds-segmented__option:hover:not(.ds-segmented__option--on) { color: var(--ds-text-primary); }
.ds-segmented__option:disabled { cursor: not-allowed; opacity: 0.6; }

.ds-segmented__option--on {
  background: var(--ds-area-fill, var(--ds-bg-elevated));
  color: var(--ds-area-ink, var(--ds-text-primary));
  box-shadow: var(--ds-elevation-1);
}

.ds-segmented__option:focus-visible {
  outline: 2px solid var(--ds-area-solid, var(--ds-interactive-primary));
  outline-offset: 1px;
}
</style>
