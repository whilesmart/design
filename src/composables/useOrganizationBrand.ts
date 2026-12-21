import { computed, readonly, ref, watch } from 'vue'

export interface BrandOwner { type: string; id: string }
export interface OrganizationBrand {
  logo?: string
  logo_file_id?: string
  primary_color?: string
  secondary_color?: string
  website?: string
  legal_name?: string
  assistant?: { name?: string; avatar?: string; avatar_file_id?: string; character?: string }
}
export interface AssistantResource { app: string; type: string; id: string; name: string }
export interface AssistantContext { app?: string; owner?: BrandOwner; resource?: AssistantResource; id?: string; name?: string }

export function brandImageURL(filesBase: string, owner: BrandOwner, fileID: string) {
  const query = new URLSearchParams({ owner_type: owner.type, owner_id: owner.id })
  return `${filesBase.replace(/\/$/, '')}/files/${encodeURIComponent(fileID)}/content?${query}`
}

export function resolveBrand(brand: OrganizationBrand | undefined, owner: BrandOwner | undefined, filesBase: string) {
  const image = (fileID?: string, url?: string) => fileID && owner ? brandImageURL(filesBase, owner, fileID) : url || ''
  return {
    assistantName: brand?.assistant?.name?.trim() || 'Assistant',
    assistantAvatar: image(brand?.assistant?.avatar_file_id, brand?.assistant?.avatar),
    logo: image(brand?.logo_file_id, brand?.logo),
  }
}

export function useOrganizationBrand(owner: () => BrandOwner | undefined, load: (id: string) => Promise<{ name?: string; brand?: OrganizationBrand } | null | undefined>, filesBase: string) {
  const brand = ref<OrganizationBrand>()
  const name = ref('')
  const brandOwner = ref<BrandOwner>()
  let request = 0
  watch(() => owner() ? `${owner()!.type}:${owner()!.id}` : '', async () => {
    const current = owner(), token = ++request
    brand.value = undefined
    brandOwner.value = undefined
    name.value = ''
    if (current?.type !== 'team') return
    try {
      const profile = await load(current.id)
      if (token !== request) return
      brand.value = profile?.brand
      name.value = profile?.name || ''
      brandOwner.value = current
    } catch {
      if (token === request) brand.value = undefined
    }
  }, { immediate: true })
  return { brand, name, resolved: computed(() => resolveBrand(brand.value, brandOwner.value, filesBase)) }
}

export function openAssistant(detail: { prompt?: string; resource?: AssistantResource; owner?: BrandOwner } = {}) {
  window.dispatchEvent(new CustomEvent('desk-assistant:open', { detail }))
}

const assistantIdentity = ref({ name: 'Assistant', avatar: '' })

export function setAssistantIdentity(identity: { assistantName: string; assistantAvatar: string }) {
  assistantIdentity.value = { name: identity.assistantName, avatar: identity.assistantAvatar }
}

export function useAssistantIdentity() {
  return readonly(assistantIdentity)
}
