<script setup>
import { computed, onMounted, onUnmounted, ref, watch } from 'vue';
import { useRoute, useRouter } from 'vue-router';
import {
  LogOut,
  LayoutDashboard,
  ChevronDown,
  ExternalLink,
  Sun,
  Moon,
  Search
} from 'lucide-vue-next';
import ftarLogo from '../assets/ftar-logo.png';
import LanguageDropdown from './LanguageDropdown.vue';
import MobileBottomNav from './MobileBottomNav.vue';
import SearchModal from './SearchModal.vue';
import { useAuthStore } from '../stores/auth.store.js';
import { useUiStore } from '../stores/ui.store.js';
import { useToast } from '../composables/useToast.js';
import { useI18n } from '../composables/useI18n.js';
import { useNavMenus } from '../composables/useNavMenus.js';

const route = useRoute();
const router = useRouter();
const auth = useAuthStore();
const ui = useUiStore();
const toast = useToast();
const { locale, setLocale, t } = useI18n();
const {
  navMenus,
  mobileSheet,
  activeDropdown,
  toggleDesktopDropdown,
  openDesktopDropdown,
  handleDesktopMouseLeave,
  closeDesktopDropdown,
  toggleMobileSheet,
  closeMobileSheet,
  closeAllMenus
} = useNavMenus(t);

const navRef = ref(null);
const profileMenuRef = ref(null);
const searchModalOpen = ref(false);
const profileMenuOpen = ref(false);

const dashboardRoute = computed(() => (auth.isAdmin ? '/admin' : '/'));

function handlePendingItem(menuLabel, itemLabel) {
  closeAllMenus();
  toast.info(t('nav.pendingPrefix') + itemLabel + t('nav.pendingSuffix'), menuLabel);
}

function handleDocumentClick(event) {
  if (navRef.value && !navRef.value.contains(event.target)) {
    closeDesktopDropdown();
  }
  if (profileMenuRef.value && !profileMenuRef.value.contains(event.target)) {
    profileMenuOpen.value = false;
  }
}

function handleDocumentKeydown(event) {
  if (event.key === 'Escape') {
    closeDesktopDropdown();
    closeMobileSheet();
    profileMenuOpen.value = false;
  }
}

watch(
  () => route.fullPath,
  () => {
    closeAllMenus();
    searchModalOpen.value = false;
    profileMenuOpen.value = false;
  }
);

onMounted(() => {
  document.addEventListener('click', handleDocumentClick);
  document.addEventListener('keydown', handleDocumentKeydown);
});

onUnmounted(() => {
  document.removeEventListener('click', handleDocumentClick);
  document.removeEventListener('keydown', handleDocumentKeydown);
});

function scrollToHomeTopIfAlreadyHome() {
  if (route.path === '/' && !route.hash && typeof window !== 'undefined') {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }
}

function handleNavLinkClick(menu) {
  closeDesktopDropdown();
  if (menu?.to === '/') {
    scrollToHomeTopIfAlreadyHome();
  }
}

function openSearchModal() {
  closeAllMenus();
  profileMenuOpen.value = false;
  searchModalOpen.value = true;
}

async function handleLogout() {
  profileMenuOpen.value = false;
  await auth.logout();
  closeAllMenus();
  router.push('/');
}
</script>

<template>
  <header
    ref="navRef"
    class="sticky top-0 z-40 border-b border-surface-border/80 bg-white/95 backdrop-blur-md"
  >
    <nav
      class="mx-auto flex max-w-7xl items-center justify-between gap-3 px-4 py-2.5 sm:px-6 lg:gap-2 lg:px-6 xl:gap-3 xl:px-8"
      :aria-label="t('nav.mainAria')"
    >
      <div
        data-testid="navbar-logo"
        class="flex min-w-0 shrink-0 select-none items-center gap-2.5 min-h-[44px]"
      >
        <img
          :src="ftarLogo"
          :alt="t('nav.logoAlt')"
          class="h-10 w-auto shrink-0 object-contain sm:h-11"
        />
        <span class="flex flex-col leading-tight">
          <span class="text-sm font-extrabold tracking-tight text-brand-900 sm:text-base">
            {{ t('brand.faculty') }}
          </span>
          <span class="max-w-[180px] truncate text-[11px] font-semibold text-slate-600 sm:max-w-none lg:max-w-[150px] xl:max-w-none sm:text-xs">
            {{ t('brand.institute') }}
          </span>
        </span>
      </div>

      <div class="hidden items-center gap-3 lg:flex xl:gap-6">
        <template v-for="menu in navMenus" :key="menu.id">
          <router-link
            v-if="!menu.children"
            :to="menu.to"
            class="inline-flex min-h-[44px] items-center whitespace-nowrap text-sm font-semibold text-slate-700 transition hover:text-brand-600"
            @click="handleNavLinkClick(menu)"
          >
            {{ menu.label }}
          </router-link>

          <div
            v-else
            class="relative"
            @mouseenter="openDesktopDropdown(menu.id)"
            @mouseleave="handleDesktopMouseLeave(menu.id)"
          >
            <button
              type="button"
              :aria-expanded="activeDropdown === menu.id"
              aria-haspopup="true"
              class="inline-flex min-h-[44px] items-center gap-1 whitespace-nowrap text-sm font-semibold text-slate-700 transition hover:text-brand-600"
              @click="toggleDesktopDropdown(menu.id)"
            >
              <span>{{ menu.label }}</span>
              <ChevronDown
                class="h-4 w-4 transition-transform duration-150"
                :class="{ 'rotate-180 text-brand-600': activeDropdown === menu.id }"
              />
            </button>

            <div
              v-if="activeDropdown === menu.id"
              class="absolute left-0 top-full z-50 w-max min-w-[16rem] max-w-[min(90vw,36rem)] pt-1.5"
            >
              <div class="rounded-2xl border border-surface-border bg-white p-2 shadow-float">
                <template v-for="child in menu.children" :key="child.label">
                  <a
                    v-if="child.href"
                    :href="child.href"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="flex items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
                    @click="closeDesktopDropdown"
                  >
                    <span>{{ child.label }}</span>
                    <ExternalLink class="h-3.5 w-3.5 shrink-0 text-slate-400" />
                  </a>
                  <router-link
                    v-else-if="child.to"
                    :to="child.to"
                    class="flex items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-sm font-medium text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
                    @click="closeDesktopDropdown"
                  >
                    <span>{{ child.label }}</span>
                  </router-link>
                  <button
                    v-else
                    type="button"
                    class="flex w-full items-center justify-between gap-3 whitespace-nowrap rounded-xl px-3.5 py-2.5 text-left text-sm font-medium text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
                    @click="handlePendingItem(menu.label, child.label)"
                  >
                    <span>{{ child.label }}</span>
                  </button>
                </template>
              </div>
            </div>
          </div>
        </template>
      </div>

      <div class="hidden shrink-0 items-center gap-1.5 lg:flex xl:gap-2.5">
        <LanguageDropdown />

        <button
          type="button"
          data-testid="theme-toggle"
          :aria-pressed="ui.isNight"
          :aria-label="ui.isNight ? t('theme.switchToLight') : t('theme.switchToNight')"
          :title="ui.isNight ? t('theme.switchToLight') : t('theme.switchToNight')"
          class="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-surface-border bg-white text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
          @click="ui.toggleTheme"
        >
          <Moon v-if="ui.isNight" class="h-4 w-4 text-amber-300" aria-hidden="true" />
          <Sun v-else class="h-4 w-4 text-amber-500" aria-hidden="true" />
        </button>

        <button
          type="button"
          data-testid="search-toggle"
          :aria-label="t('search.openLabel')"
          :title="t('search.openLabel')"
          class="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-surface-border bg-white text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
          @click="openSearchModal"
        >
          <Search class="h-4 w-4" />
        </button>

        <div v-if="auth.isAuthenticated" ref="profileMenuRef" class="relative">
          <button
            type="button"
            data-testid="navbar-profile-trigger"
            aria-haspopup="menu"
            :aria-expanded="profileMenuOpen"
            class="inline-flex min-h-[40px] items-center gap-2 rounded-xl border border-surface-border bg-white px-3 py-1.5 text-sm font-semibold text-brand-900 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
            @click="profileMenuOpen = !profileMenuOpen"
          >
            <span class="flex h-6 w-6 items-center justify-center rounded-full bg-brand-600 text-[11px] font-extrabold text-white">
              {{ (auth.user?.name || 'P').charAt(0).toUpperCase() }}
            </span>
            <span>{{ t('nav.profileMenu') }}</span>
            <ChevronDown
              class="h-4 w-4 text-slate-500 transition-transform duration-150"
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
            <router-link
              v-if="auth.isAdmin"
              :to="dashboardRoute"
              role="menuitem"
              data-testid="navbar-profile-dashboard"
              class="flex min-h-[40px] items-center gap-2.5 rounded-xl px-3 py-2 text-sm font-semibold text-slate-700 transition hover:bg-brand-50 hover:text-brand-700"
              @click="profileMenuOpen = false"
            >
              <LayoutDashboard class="h-4 w-4 text-brand-600" aria-hidden="true" />
              <span>{{ t('nav.dashboardLabel') }}</span>
            </router-link>
            <button
              type="button"
              role="menuitem"
              data-testid="navbar-profile-logout"
              class="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-semibold text-slate-700 transition hover:bg-rose-50 hover:text-rose-700"
              @click="handleLogout"
            >
              <LogOut class="h-4 w-4" aria-hidden="true" />
              <span>{{ t('nav.logout') }}</span>
            </button>
          </div>
        </div>
      </div>

      <div class="flex shrink-0 items-center gap-1.5 lg:hidden">
        <div
          class="inline-flex items-center rounded-xl border border-surface-border bg-surface-muted p-0.5"
          role="group"
          :aria-label="t('lang.switchLabel')"
        >
          <button
            type="button"
            data-testid="lang-switch-id-mobile"
            :aria-pressed="locale === 'id'"
            class="min-h-[34px] rounded-lg px-2 text-xs font-bold transition"
            :class="locale === 'id' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'"
            @click="setLocale('id')"
          >
            ID
          </button>
          <button
            type="button"
            data-testid="lang-switch-en-mobile"
            :aria-pressed="locale === 'en'"
            class="min-h-[34px] rounded-lg px-2 text-xs font-bold transition"
            :class="locale === 'en' ? 'bg-brand-600 text-white shadow-sm' : 'text-slate-600'"
            @click="setLocale('en')"
          >
            EN
          </button>
        </div>
        <button
          type="button"
          data-testid="theme-toggle-mobile"
          :aria-pressed="ui.isNight"
          :aria-label="ui.isNight ? t('theme.switchToLight') : t('theme.switchToNight')"
          class="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-xl border border-surface-border text-slate-700"
          @click="ui.toggleTheme"
        >
          <Moon v-if="ui.isNight" class="h-4 w-4 text-amber-300" />
          <Sun v-else class="h-4 w-4 text-amber-500" />
        </button>
      </div>
    </nav>

    <MobileBottomNav
      :nav-menus="navMenus"
      :active-sheet="mobileSheet"
      :dashboard-route="dashboardRoute"
      @toggle-sheet="toggleMobileSheet"
      @close-sheet="closeMobileSheet"
      @open-search="openSearchModal"
      @pending-item="handlePendingItem"
      @logout="handleLogout"
    />
    <SearchModal :open="searchModalOpen" @close="searchModalOpen = false" />
  </header>
</template>
