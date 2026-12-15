<script setup>
import { computed, nextTick, reactive, watch } from 'vue';
import { DEFAULT_CONTACTS, DEFAULT_NAV_LINKS, safeParseCmsJson } from '../../composables/usePortalContent.js';
import { useI18n } from '../../composables/useI18n.js';

const props = defineProps({
  settings: { type: Object, required: true },
  syncing: { type: Boolean, default: false },
  sectionFocus: { type: String, default: 'all' },
  focusField: { type: String, default: '' }
});

const emit = defineEmits(['save-settings', 'show-all']);
const { t } = useI18n();

const navForm = reactive({ ...DEFAULT_NAV_LINKS });
const contactForm = reactive({ ...DEFAULT_CONTACTS });

const navKeys = [
  'activeLetter',
  'calendar',
  'curriculum',
  'munaqasyah',
  'research',
  'rplGuide',
  'rplRegulations',
  'rplDecree'
];

const navSectionMap = {
  academic: ['activeLetter', 'calendar', 'curriculum', 'munaqasyah'],
  publication: ['research'],
  rpl: ['rplGuide', 'rplRegulations', 'rplDecree']
};

const visibleNavKeys = computed(() => navSectionMap[props.sectionFocus] || navKeys);
const showContactsForm = computed(() => props.sectionFocus === 'all');

watch(
  [() => props.sectionFocus, () => props.focusField],
  async ([, field]) => {
    if (!field || typeof document === 'undefined') return;
    await nextTick();
    document.getElementById(`cms-nav-${field}`)?.focus();
  },
  { immediate: true }
);

const contactKeys = [
  'waPmbUrl',
  'waAdminUrl',
  'campusBuilding',
  'addressText',
  'phoneText',
  'mapsEmbedUrl',
  'guestLectureUrl',
  'sklKomprehensifUrl'
];

function hydrateNav(rawNav) {
  const navOverride = safeParseCmsJson(rawNav, {});
  for (const key of navKeys) {
    navForm[key] = navOverride[key] !== undefined ? String(navOverride[key]) : DEFAULT_NAV_LINKS[key];
  }
}

function hydrateContacts(rawContacts) {
  const contactOverride = safeParseCmsJson(rawContacts, {});
  for (const key of contactKeys) {
    if (key === 'guestLectureUrl' || key === 'sklKomprehensifUrl') {
      contactForm[key] = contactOverride[key] !== undefined ? String(contactOverride[key]) : '';
    } else {
      contactForm[key] = contactOverride[key] !== undefined ? String(contactOverride[key]) : DEFAULT_CONTACTS[key];
    }
  }
}

watch(() => props.settings?.cms_nav_links, hydrateNav, { immediate: true });
watch(() => props.settings?.cms_contacts, hydrateContacts, { immediate: true });

function saveNav() {
  const payload = {};
  for (const key of navKeys) {
    payload[key] = String(navForm[key] || '').trim();
  }
  emit(
    'save-settings',
    { cms_nav_links: JSON.stringify(payload) },
    t('adminDashboard.cmsPanel.portalMenus.navSaved')
  );
}

function saveContacts() {
  const payload = {};
  for (const key of contactKeys) {
    payload[key] = String(contactForm[key] || '').trim();
  }
  emit(
    'save-settings',
    { cms_contacts: JSON.stringify(payload) },
    t('adminDashboard.cmsPanel.portalMenus.contactsSaved')
  );
}
</script>

<template>
  <div class="space-y-6">
    <form class="rounded-2xl border border-surface-border bg-white p-6 shadow-card space-y-5" @submit.prevent="saveNav">
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-brand-900">{{ t('adminDashboard.cmsPanel.portalMenus.heading') }}</h2>
          <p class="mt-1 text-xs text-slate-500">{{ t('adminDashboard.cmsPanel.portalMenus.subtitle') }}</p>
        </div>
        <div class="flex flex-wrap items-center gap-2">
          <button
            v-if="sectionFocus !== 'all'"
            type="button"
            class="min-h-[42px] rounded-xl border border-surface-border bg-surface-page px-4 text-xs font-bold text-slate-700 hover:bg-brand-50 hover:text-brand-700"
            @click="emit('show-all')"
          >
            {{ t('adminDashboard.tree.showAllLinks') }}
          </button>
          <button
            type="submit"
            :disabled="syncing"
            class="min-h-[42px] rounded-xl bg-brand-600 px-5 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
          >
            {{ t('adminDashboard.cmsPanel.portalMenus.saveNavBtn') }}
          </button>
        </div>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div v-for="key in visibleNavKeys" :key="key">
          <label :for="`cms-nav-${key}`" class="mb-1.5 block text-xs font-bold text-slate-600">
            {{ t(`adminDashboard.cmsPanel.portalMenus.fields.${key}`) }}
          </label>
          <input
            :id="`cms-nav-${key}`"
            v-model="navForm[key]"
            type="text"
            placeholder="https://... atau /path"
            class="min-h-[42px] w-full rounded-xl border border-surface-border px-3.5 text-sm"
            :class="focusField === key ? 'border-brand-500 ring-2 ring-brand-500/20' : ''"
          />
        </div>
      </div>
    </form>

    <form
      v-if="showContactsForm"
      class="rounded-2xl border border-surface-border bg-white p-6 shadow-card space-y-5"
      @submit.prevent="saveContacts"
    >
      <div class="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 class="text-lg font-extrabold text-brand-900">{{ t('adminDashboard.cmsPanel.portalMenus.contactsHeading') }}</h2>
          <p class="mt-1 text-xs text-slate-500">{{ t('adminDashboard.cmsPanel.portalMenus.contactsSubtitle') }}</p>
        </div>
        <button
          type="submit"
          :disabled="syncing"
          class="min-h-[42px] rounded-xl bg-brand-600 px-5 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50"
        >
          {{ t('adminDashboard.cmsPanel.portalMenus.saveContactsBtn') }}
        </button>
      </div>

      <div class="grid grid-cols-1 gap-4 md:grid-cols-2">
        <div
          v-for="key in contactKeys"
          :key="key"
          :class="key === 'mapsEmbedUrl' || key === 'guestLectureUrl' || key === 'sklKomprehensifUrl' ? 'md:col-span-2' : ''"
        >
          <label :for="`cms-contact-${key}`" class="mb-1.5 block text-xs font-bold text-slate-600">
            {{ t(`adminDashboard.cmsPanel.portalMenus.fields.${key}`) }}
          </label>
          <input
            :id="`cms-contact-${key}`"
            v-model="contactForm[key]"
            type="text"
            :placeholder="
              key === 'guestLectureUrl'
                ? DEFAULT_CONTACTS.guestLectureUrl
                : key === 'sklKomprehensifUrl'
                  ? DEFAULT_CONTACTS.sklKomprehensifUrl
                  : ''
            "
            class="min-h-[42px] w-full rounded-xl border border-surface-border px-3.5 text-sm"
          />
        </div>
      </div>
    </form>
  </div>
</template>
