<script setup>
import { computed, onMounted, onUnmounted, ref } from 'vue';
import {
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Settings,
  Sun
} from 'lucide-vue-next';
import LanguageDropdown from '../LanguageDropdown.vue';
import AdminSidebarNav from './AdminSidebarNav.vue';
import { useAuthStore } from '../../stores/auth.store.js';
import { useUiStore } from '../../stores/ui.store.js';
import { useI18n } from '../../composables/useI18n.js';
import { useFocusTrap } from '../../composables/useFocusTrap.js';

const props = defineProps({
  navGroups: { type: Array, required: true },
  activeNavKey: { type: String, required: true },
  syncing: { type: Boolean, default: false }
});

const emit = defineEmits(['select-node', 'logout', 'open-account']);

const auth = useAuthStore();
const ui = useUiStore();
const { t } = useI18n();
const mobileDrawerOpen = ref(false);
const mobileDrawerRef = ref(null);
const profileMenuOpen = ref(false);
const profileMenuRef = ref(null);

const activeLocation = computed(() => {
  for (const group of props.navGroups) {
    const found = group.items.find((item) => item.navKey === props.activeNavKey);
    if (found) return { group, item: found };
  }
  return { group: props.navGroups[0] || null, item: null };
});

function selectNode(node) {
  emit('select-node', node);
  mobileDrawerOpen.value = false;
}

function openAccountSettings() {
  profileMenuOpen.value = false;
  emit('open-account');
}

function handleAdminLogout() {
  profileMenuOpen.value = false;
  emit('logout');
}

function handleDocumentClick(event) {
  if (profileMenuRef.value && !profileMenuRef.value.contains(event.target)) {
    profileMenuOpen.value = false;
  }
}

function handleDocumentKeydown(event) {
  if (event.key === 'Escape') {
    profileMenuOpen.value = false;
  }
}

onMounted(() => {
  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('keydown', handleDocumentKeydown);
});

onUnmounted(() => {
  document.removeEventListener('click', handleDocumentClick);
  document.removeEventListener('keydown', handleDocumentKeydown);
});

useFocusTrap(mobileDrawerRef, () => mobileDrawerOpen.value, {
  onEscape: () => {
    mobileDrawerOpen.value = false;
  }
});
</script>

<template>
  <div class="min-h-screen bg-surface-page text-brand-900 lg:flex">
    <aside class="hidden w-[296px] shrink-0 flex-col border-r border-surface-border bg-white lg:sticky lg:top-0 lg:flex lg:h-screen">
      <AdminSidebarNav
        :nav-groups="navGroups"
        :active-nav-key="activeNavKey"
        :syncing="syncing"
        @select-node="selectNode"
      />
    </aside>

    <Teleport to="body">
      <div
        v-if="mobileDrawerOpen"
        class="fixed inset-0 z-50 flex bg-slate-950/60 backdrop-blur-xs lg:hidden"
        @click.self="mobileDrawerOpen = false"
      >
        <aside
          ref="mobileDrawerRef"
          tabindex="-1"
          role="dialog"
          aria-modal="true"
          :aria-label="t('adminDashboard.openMenuAria')"
          class="flex h-full w-[296px] max-w-[85vw] flex-col bg-white shadow-float focus:outline-none"
        >
          <AdminSidebarNav
            :nav-groups="navGroups"
            :active-nav-key="activeNavKey"
            :syncing="syncing"
            :is-mobile-drawer="true"
            @select-node="selectNode"
            @close-drawer="mobileDrawerOpen = false"
          />
        </aside>
      </div>
    </Teleport>

    <div class="flex min-w-0 flex-1 flex-col">
      <header class="sticky top-0 z-30 border-b border-surface-border/80 bg-white/95 backdrop-blur-md">
        <div class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-3 sm:px-6 lg:px-8">
          <div class="flex min-w-0 items-center gap-3">
            <button
              type="button"
              :aria-label="t('adminDashboard.openMenuAria')"
              class="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-surface-border bg-white text-slate-700 lg:hidden"
              @click="mobileDrawerOpen = true"
            >
              <Menu class="h-5 w-5" aria-hidden="true" />
            </button>
            <div class="min-w-0">
              <p class="truncate text-xs font-semibold text-slate-500">
                {{ activeLocation.group?.label || t('brand.faculty') }}
              </p>
              <p class="truncate text-sm font-extrabold text-brand-900 sm:text-base">
                {{ activeLocation.item?.label || t('adminDashboard.nav.overview') }}
              </p>
            </div>
          </div>

          <div class="flex shrink-0 items-center gap-2">
            <LanguageDropdown compact />

            <button
              type="button"
              data-testid="theme-toggle"
              :aria-pressed="ui.isNight"
              :aria-label="ui.isNight ? t('theme.switchToLight') : t('theme.switchToNight')"
              :title="ui.isNight ? t('theme.switchToLight') : t('theme.switchToNight')"
              class="inline-flex min-h-[38px] min-w-[38px] items-center justify-center rounded-xl border border-surface-border bg-white text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
              @click="ui.toggleTheme"
            >
              <Moon v-if="ui.isNight" class="h-4 w-4 text-amber-300" aria-hidden="true" />
              <Sun v-else class="h-4 w-4 text-amber-500" aria-hidden="true" />
            </button>

            <div v-if="auth.user" ref="profileMenuRef" class="relative">
              <button
                type="button"
                data-testid="admin-profile-trigger"
                aria-haspopup="menu"
                :aria-expanded="profileMenuOpen"
                :title="t('nav.profileMenu')"
                class="inline-flex min-h-[38px] items-center gap-2 rounded-xl border border-surface-border bg-white px-3 py-1.5 text-xs font-bold text-brand-900 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
                @click="profileMenuOpen = !profileMenuOpen"
              >
                <span class="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-brand-600 text-[11px] font-extrabold text-white">
                  {{ (auth.user.name || 'A').charAt(0).toUpperCase() }}
                </span>
                <span>{{ t('nav.profileMenu') }}</span>
                <ChevronDown
                  class="h-3.5 w-3.5 text-slate-500 transition-transform duration-150"
                  :class="{ 'rotate-180 text-brand-600': profileMenuOpen }"
                  aria-hidden="true"
                />
              </button>

              <div
                v-if="profileMenuOpen"
                role="menu"
                :aria-label="t('nav.profileMenu')"
                class="absolute right-0 top-full z-50 mt-1.5 w-48 rounded-2xl border border-surface-border bg-white p-1.5 shadow-float"
              >
                <button
                  type="button"
                  role="menuitem"
                  data-testid="admin-profile-settings"
                  class="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
                  @click="openAccountSettings"
                >
                  <Settings class="h-4 w-4 text-brand-600" aria-hidden="true" />
                  <span>{{ t('adminDashboard.settingsMenu') }}</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  data-testid="admin-profile-logout"
                  class="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-xs font-bold text-slate-700 transition hover:bg-rose-50 hover:text-rose-700"
                  @click="handleAdminLogout"
                >
                  <LogOut class="h-4 w-4" aria-hidden="true" />
                  <span>{{ t('nav.logout') }}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </header>

      <div class="mx-auto w-full max-w-7xl flex-1 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <section class="rounded-3xl bg-brand-900 p-6 text-white shadow-card sm:p-7">
          <div class="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p class="text-xs font-bold uppercase tracking-wider text-amber-300">{{ t('adminDashboard.badge') }}</p>
              <h1 class="mt-1 text-xl font-extrabold sm:text-2xl">{{ t('adminDashboard.heading') }}</h1>
              <p class="mt-1 max-w-2xl text-xs text-slate-300 sm:text-sm">{{ t('adminDashboard.subtitle') }}</p>
            </div>
          </div>
        </section>

        <slot />
      </div>
    </div>
  </div>
</template>
