<script setup lang="ts">
import { type ActivityClient, type ActivitySource, useRecordFeed } from '../composables/recordActivity'
import { t } from '../i18n'
import DsButton from './DsButton.vue'
import DsStatePanel from './DsStatePanel.vue'

const props = defineProps<{ client: Pick<ActivityClient, 'activity'>; resource: ActivitySource }>()
const { rows, next, busy, error, load } = useRecordFeed(
  () => [props.client, props.resource.app, props.resource.type, props.resource.id],
  cursor => props.client.activity.list(props.resource, { cursor })
)
</script>

<template>
  <section :aria-label="t('Record activity')" :aria-busy="busy">
    <DsStatePanel v-if="error" state="error" :title="error === 'denied' ? t('You cannot open this record') : t('Could not load activity')" :action-label="t('Try again')" @action="load()" />
    <DsStatePanel v-else-if="busy && !rows.length" state="loading" :title="t('Loading activity')" />
    <DsStatePanel v-else-if="!rows.length" :title="t('No activity yet')" :description="t('Changes to this record will appear here.')" :action-label="t('Refresh')" @action="load()" />
    <ol v-else>
      <li v-for="item in rows" :key="item.id">
        {{ item.summary }}
        <time :datetime="item.occurred_at">{{ new Date(item.occurred_at).toLocaleString() }}</time>
      </li>
    </ol>
    <DsButton v-if="next" variant="secondary" :loading="busy" @click="load(next)">{{ t('Show more') }}</DsButton>
  </section>
</template>

<style scoped>
ol { margin: 0; padding: 0; list-style: none; }
li { display: grid; gap: var(--ds-space-1); padding-block: var(--ds-space-3); border-bottom: 1px solid var(--ds-border-base); overflow-wrap: anywhere; }
time { font-size: var(--ds-text-sm); color: var(--ds-text-secondary); }
</style>
