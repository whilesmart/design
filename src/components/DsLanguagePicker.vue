<script setup lang="ts">
import { computed } from 'vue'
import { LANGUAGES, currentLanguage, setLanguage, t } from '../i18n'

const props = withDefaults(defineProps<{ compact?: boolean }>(), { compact: false })
const emit = defineEmits<{ change: [language: string] }>()

const language = computed({
  get: () => currentLanguage.value,
  set: (code: string) => { void setLanguage(code).then(active => emit('change', active)) }
})
</script>

<template>
  <label class="ds-language-picker" :class="{ 'ds-language-picker--compact': props.compact }">
    <span class="ds-language-picker__label">{{ t('Language') }}</span>
    <select v-model="language" class="ds-language-picker__select" data-testid="language-picker">
      <option v-for="option in LANGUAGES" :key="option.code" :value="option.code" dir="auto" :lang="option.code">{{ option.name }}</option>
    </select>
  </label>
</template>

<style scoped>
.ds-language-picker {
  display: inline-flex;
  align-items: center;
  gap: var(--ds-space-2);
  font-size: var(--ds-text-xs);
  color: var(--ds-text-secondary);
}

.ds-language-picker--compact .ds-language-picker__label {
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
}

.ds-language-picker__select {
  font: inherit;
  color: inherit;
  background: transparent;
  border: 1px solid transparent;
  border-radius: var(--ds-radius-md);
  padding: var(--ds-space-1) var(--ds-space-2);
  cursor: pointer;
}

.ds-language-picker__select:hover,
.ds-language-picker__select:focus-visible {
  border-color: var(--ds-border-base);
  color: var(--ds-text-primary);
}
</style>
