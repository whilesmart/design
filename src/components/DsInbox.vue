<script setup lang="ts">
import { ref, watch } from 'vue'
import { type ActivityClient, type ActivitySource, useRecordFeed } from '../composables/recordActivity'
import { t } from '../i18n'
import DsActivity from './DsActivity.vue'
import DsButton from './DsButton.vue'
import DsStatePanel from './DsStatePanel.vue'

const props = defineProps<{ client: ActivityClient }>()
const filter = ref<'all' | 'unread'>('unread')
const selected = ref<ActivitySource>()
const browsing = ref<number>()
watch(() => props.client, () => { selected.value = undefined; browsing.value = undefined })
const records = useRecordFeed(
  () => [props.client, browsing.value],
  async cursor => browsing.value === undefined ? { items: [] } : props.client.records![browsing.value]!.list(cursor)
)
const { rows, next, busy, error, load } = useRecordFeed(
  () => [props.client, filter.value],
  cursor => props.client.inbox.list({ filter: filter.value, cursor })
)
function back() {
  selected.value = undefined
  browsing.value = undefined
  void load()
}
</script>

<template>
  <section v-if="selected">
    <DsButton variant="ghost" @click="back">{{ t('Back to inbox') }}</DsButton>
    <h3>{{ t('Record activity') }}</h3>
    <DsActivity :client="client" :resource="selected" />
  </section>
  <section v-else-if="browsing !== undefined">
    <DsButton variant="ghost" @click="back">{{ t('Back to inbox') }}</DsButton>
    <h3>{{ client.records?.[browsing]?.label }}</h3>
    <DsStatePanel v-if="records.error.value" state="error" :title="t('Could not load activity')" :action-label="t('Try again')" @action="records.load()" />
    <DsStatePanel v-else-if="records.busy.value" state="loading" :title="t('Loading activity')" />
    <DsStatePanel v-else-if="!records.rows.value.length" :title="t('No records available')" :action-label="t('Refresh')" @action="records.load()" />
    <DsButton v-for="entry in records.rows.value" :key="entry.resource.id" variant="ghost" full-width align="start" @click="selected = entry.resource">
      {{ entry.title || entry.resource.id }}
    </DsButton>
    <DsButton v-if="records.next.value" variant="secondary" :loading="records.busy.value" @click="records.load(records.next.value)">{{ t('Show more') }}</DsButton>
  </section>
  <section v-else :aria-label="t('App inbox')" :aria-busy="busy">
    <div class="actions">
      <DsButton size="sm" variant="secondary" @click="filter = filter === 'unread' ? 'all' : 'unread'">
        {{ filter === 'unread' ? t('Include read items') : t('Unread only') }}
      </DsButton>
      <DsButton v-if="rows.some(row => !row.read_at)" variant="ghost" size="sm" :disabled="busy" @click="load(undefined, () => client.inbox.readAll())">{{ t('Mark all read') }}</DsButton>
    </div>
    <DsStatePanel v-if="error" state="error" :title="error === 'denied' ? t('Inbox access denied') : t('Could not load your inbox')" :action-label="t('Try again')" @action="load()" />
    <DsStatePanel v-else-if="busy && !rows.length" state="loading" :title="t('Loading inbox')" />
    <DsStatePanel v-else-if="!rows.length" :title="filter === 'unread' ? t('No unread updates') : t('Your inbox is empty')" :description="t('Updates addressed to you by installed apps appear here.')" :action-label="t('Refresh')" @action="load()" />
    <article v-for="item in rows" :key="item.id">
      <small>{{ item.source.app }} · {{ new Date(item.created_at).toLocaleString() }}</small>
      <strong>{{ item.summary }}</strong>
      <span v-if="item.excerpt">{{ item.excerpt }}</span>
      <div class="actions">
        <DsButton size="sm" variant="secondary" @click="selected = item.source">{{ t('View activity') }}</DsButton>
        <DsButton size="sm" variant="ghost" :disabled="busy" @click="load(undefined, () => client.inbox.mark(item.id, { read: !item.read_at }))">{{ item.read_at ? t('Mark unread') : t('Mark read') }}</DsButton>
        <DsButton size="sm" variant="ghost" :disabled="busy" @click="load(undefined, () => client.inbox.mark(item.id, { done: true }))">{{ t('Done') }}</DsButton>
      </div>
    </article>
    <DsButton v-if="next" variant="secondary" :loading="busy" @click="load(next)">{{ t('Show more') }}</DsButton>
    <template v-if="client.records?.length">
      <h3>{{ t('Record activity') }}</h3>
      <div class="actions">
        <DsButton v-for="(group, index) in client.records" :key="index" size="sm" variant="secondary" @click="browsing = index">{{ group.label }}</DsButton>
      </div>
    </template>
  </section>
</template>

<style scoped>
.actions { display: flex; flex-wrap: wrap; align-items: center; gap: var(--ds-space-2); }
article { display: grid; gap: var(--ds-space-2); padding-block: var(--ds-space-4); margin-top: var(--ds-space-2); border-top: 1px solid var(--ds-border-base); overflow-wrap: anywhere; }
small { color: var(--ds-text-secondary); font-size: var(--ds-text-sm); }
@media (max-width: 30rem) { article .actions > :first-child { width: 100%; } }
</style>
