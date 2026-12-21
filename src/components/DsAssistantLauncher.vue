<script setup lang="ts">
import { onMounted, onUnmounted } from 'vue'
import DsAvatar from './DsAvatar.vue'
import DsIconButton from './DsIconButton.vue'
import { appUrl } from '../composables/useAppUrls'
import { useAssistantIdentity } from '../composables/useOrganizationBrand'

const identity = useAssistantIdentity()

function open() {
  window.location.href = `${appUrl('assistant')}/`
}

onMounted(() => window.addEventListener('desk-assistant:open', open))
onUnmounted(() => window.removeEventListener('desk-assistant:open', open))
</script>

<template>
  <DsIconButton class="ds-assistant-trigger" variant="ghost" :title="identity.name" :aria-label="`Open ${identity.name}`" @click="open">
    <DsAvatar :src="identity.avatar" :name="identity.name" size="sm" aria-hidden="true" />
  </DsIconButton>
</template>

<style scoped>
.ds-assistant-trigger :deep(.ds-avatar) { width: 1.75rem; height: 1.75rem; }
</style>
