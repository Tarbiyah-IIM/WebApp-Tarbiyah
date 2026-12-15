<script setup>
import { computed, onMounted, ref } from 'vue';
import { onBeforeRouteLeave, useRouter } from 'vue-router';
import {
  Award,
  BarChart3,
  BookOpenCheck,
  Building2,
  CalendarDays,
  FileText,
  Globe,
  GraduationCap,
  Handshake,
  HelpCircle,
  Home,
  LayoutDashboard,
  Library,
  Link2,
  Newspaper,
  Settings,
  Users,
  WandSparkles
} from 'lucide-vue-next';
import { useAuthStore } from '../stores/auth.store.js';
import { useAdminPortal } from '../composables/useAdminPortal.js';
import { useI18n } from '../composables/useI18n.js';
import { useToast } from '../composables/useToast.js';
import StateFeedback from '../components/StateFeedback.vue';
import AdminShell from '../components/dashboard/AdminShell.vue';
import AdminAccountModal from '../components/dashboard/AdminAccountModal.vue';
import AdminOverviewPanel from '../components/dashboard/AdminOverviewPanel.vue';
import AdminCmsSettingsForm from '../components/dashboard/AdminCmsSettingsForm.vue';
import AdminNewsPanel from '../components/dashboard/AdminNewsPanel.vue';
import AdminAgendaPanel from '../components/dashboard/AdminAgendaPanel.vue';
import AdminFaqPanel from '../components/dashboard/AdminFaqPanel.vue';
import AdminStatsPanel from '../components/dashboard/AdminStatsPanel.vue';
import AdminPartnersPanel from '../components/dashboard/AdminPartnersPanel.vue';
import AdminFeaturesPanel from '../components/dashboard/AdminFeaturesPanel.vue';
import AdminPortalMenuPanel from '../components/dashboard/AdminPortalMenuPanel.vue';
import AdminPortalPagesPanel from '../components/dashboard/AdminPortalPagesPanel.vue';
import AdminLecturersPanel from '../components/dashboard/AdminLecturersPanel.vue';
import AdminSklAssetsPanel from '../components/dashboard/AdminSklAssetsPanel.vue';
import AdminUsersPanel from '../components/dashboard/AdminUsersPanel.vue';
import AdminConfirmModal from '../components/dashboard/AdminConfirmModal.vue';

const router = useRouter();
const auth = useAuthStore();
const { t } = useI18n();
const toast = useToast();
const portal = useAdminPortal();
const activeSelection = ref({
  navKey: 'overview',
  tab: 'overview',
  pageKey: 'program:pai',
  menuSection: 'all',
  focusField: ''
});
const activeTab = computed(() => activeSelection.value.tab);
const pendingSelection = ref(null);
const pendingRoute = ref(null);
const pendingLogout = ref(false);
const unsavedConfirmOpen = ref(false);
const accountModalOpen = ref(false);
const dirtyTabs = ref(new Set());

function resolveTargetSelection(nodeOrId) {
  if (nodeOrId && typeof nodeOrId === 'object' && nodeOrId.navKey) {
    return {
      navKey: nodeOrId.navKey,
      tab: nodeOrId.tab,
      pageKey: nodeOrId.pageKey || 'program:pai',
      menuSection: nodeOrId.menuSection || 'all',
      focusField: nodeOrId.focusField || ''
    };
  }
  const key = String(nodeOrId || 'overview');
  const aliasMap = {
    pages: 'program-pai',
    menus: 'menus-global'
  };
  const lookupKey = aliasMap[key] || key;
  for (const group of navGroups.value) {
    const match = group.items.find((item) => item.navKey === lookupKey || item.tab === key);
    if (match) {
      return {
        navKey: match.navKey,
        tab: match.tab,
        pageKey: match.pageKey || 'program:pai',
        menuSection: match.menuSection || 'all',
        focusField: match.focusField || ''
      };
    }
  }
  return {
    navKey: 'overview',
    tab: 'overview',
    pageKey: 'program:pai',
    menuSection: 'all',
    focusField: ''
  };
}

function setTabDirty(tabId, isDirty) {
  const next = new Set(dirtyTabs.value);
  if (isDirty) next.add(tabId);
  else next.delete(tabId);
  dirtyTabs.value = next;
}

function selectNode(nodeOrId) {
  const nextSelection = resolveTargetSelection(nodeOrId);
  if (
    nextSelection.navKey === activeSelection.value.navKey &&
    nextSelection.pageKey === activeSelection.value.pageKey &&
    nextSelection.menuSection === activeSelection.value.menuSection &&
    nextSelection.focusField === activeSelection.value.focusField
  ) {
    return;
  }
  if (dirtyTabs.value.has(activeTab.value)) {
    pendingSelection.value = nextSelection;
    unsavedConfirmOpen.value = true;
    return;
  }
  activeSelection.value = nextSelection;
}

function discardAndContinue() {
  const target = pendingSelection.value;
  const route = pendingRoute.value;
  const logout = pendingLogout.value;
  dirtyTabs.value = new Set();
  pendingSelection.value = null;
  pendingRoute.value = null;
  pendingLogout.value = false;
  unsavedConfirmOpen.value = false;
  if (target) activeSelection.value = target;
  if (route) router.push(route);
  if (logout) void performLogout();
}

function cancelUnsavedNavigation() {
  pendingSelection.value = null;
  pendingRoute.value = null;
  pendingLogout.value = false;
  unsavedConfirmOpen.value = false;
}

onBeforeRouteLeave((to) => {
  if (dirtyTabs.value.size === 0 || pendingRoute.value === to.fullPath) return true;
  pendingRoute.value = to.fullPath;
  unsavedConfirmOpen.value = true;
  return false;
});

const navGroups = computed(() => [
  {
    id: 'site',
    label: t('adminDashboard.tree.groups.site.label'),
    description: t('adminDashboard.tree.groups.site.desc'),
    icon: Globe,
    items: [
      { navKey: 'overview', tab: 'overview', label: t('adminDashboard.nav.overview'), icon: LayoutDashboard },
      { navKey: 'menus-global', tab: 'menus', menuSection: 'all', label: t('adminDashboard.nav.menus'), icon: Link2 },
      { navKey: 'users', tab: 'users', label: t('adminDashboard.nav.users'), icon: Users, count: portal.badgeCounts.value.users }
    ]
  },
  {
    id: 'home',
    label: t('adminDashboard.tree.groups.home.label'),
    description: t('adminDashboard.tree.groups.home.desc'),
    icon: Home,
    items: [
      { navKey: 'settings', tab: 'settings', label: t('adminDashboard.nav.settings'), icon: Settings },
      { navKey: 'profile-main', tab: 'pages', pageKey: 'profile:main', label: t('adminDashboard.tree.profileSection'), icon: Building2 },
      { navKey: 'stats', tab: 'stats', label: t('adminDashboard.nav.stats'), icon: BarChart3, count: portal.badgeCounts.value.stats },
      { navKey: 'features', tab: 'features', label: t('adminDashboard.nav.features'), icon: WandSparkles, count: portal.badgeCounts.value.features },
      { navKey: 'partners', tab: 'partners', label: t('adminDashboard.nav.partners'), icon: Handshake, count: portal.badgeCounts.value.partners },
      { navKey: 'news', tab: 'news', label: t('adminDashboard.nav.news'), icon: Newspaper, count: portal.badgeCounts.value.news },
      { navKey: 'agendas', tab: 'agendas', label: t('adminDashboard.nav.agendas'), icon: CalendarDays, count: portal.badgeCounts.value.agendas },
      { navKey: 'faqs', tab: 'faqs', label: t('adminDashboard.nav.faqs'), icon: HelpCircle, count: portal.badgeCounts.value.faqs }
    ]
  },
  {
    id: 'programs',
    label: t('adminDashboard.tree.groups.programs.label'),
    description: t('adminDashboard.tree.groups.programs.desc'),
    icon: GraduationCap,
    items: [
      { navKey: 'program-pai', tab: 'pages', pageKey: 'program:pai', label: t('nav.items.programs.pai'), icon: FileText },
      { navKey: 'program-pgmi', tab: 'pages', pageKey: 'program:pgmi', label: t('nav.items.programs.pgmi'), icon: FileText },
      { navKey: 'program-piaud', tab: 'pages', pageKey: 'program:piaud', label: t('nav.items.programs.piaud'), icon: FileText },
      { navKey: 'lecturers', tab: 'lecturers', label: t('adminDashboard.nav.lecturers'), icon: GraduationCap, count: portal.badgeCounts.value.lecturers }
    ]
  },
  {
    id: 'academic',
    label: t('adminDashboard.tree.groups.academic.label'),
    description: t('adminDashboard.tree.groups.academic.desc'),
    icon: BookOpenCheck,
    items: [
      { navKey: 'page-persuratan', tab: 'pages', pageKey: 'page:administrasi-persuratan', label: t('nav.items.academic.correspondence'), icon: FileText },
      { navKey: 'page-komprehensif', tab: 'pages', pageKey: 'page:ujian-komprehensif', label: t('nav.items.academic.comprehensive'), icon: FileText },
      { navKey: 'skl-assets', tab: 'skl-assets', label: t('adminDashboard.tree.sklAssets'), icon: Award },
      { navKey: 'menus-academic', tab: 'menus', menuSection: 'academic', label: t('adminDashboard.tree.academicLinks'), icon: Link2 }
    ]
  },
  {
    id: 'publications',
    label: t('adminDashboard.tree.groups.publications.label'),
    description: t('adminDashboard.tree.groups.publications.desc'),
    icon: Library,
    items: [
      { navKey: 'page-ppl', tab: 'pages', pageKey: 'page:ppl', label: t('nav.items.publications.ppl'), icon: FileText },
      { navKey: 'page-pkn', tab: 'pages', pageKey: 'page:pkn', label: t('nav.items.publications.kkn'), icon: FileText },
      { navKey: 'page-jurnal', tab: 'pages', pageKey: 'page:jurnal', label: t('nav.items.publications.journal'), icon: FileText },
      { navKey: 'menus-publication', tab: 'menus', menuSection: 'publication', label: t('nav.items.publications.research'), icon: Link2 }
    ]
  },
  {
    id: 'rpl',
    label: t('adminDashboard.tree.groups.rpl.label'),
    description: t('adminDashboard.tree.groups.rpl.desc'),
    icon: Award,
    items: [
      { navKey: 'rpl-guide', tab: 'menus', menuSection: 'rpl', focusField: 'rplGuide', label: t('nav.items.rpl.guide'), icon: Link2 },
      { navKey: 'rpl-regulations', tab: 'menus', menuSection: 'rpl', focusField: 'rplRegulations', label: t('nav.items.rpl.regulations'), icon: Link2 },
      { navKey: 'rpl-decree', tab: 'menus', menuSection: 'rpl', focusField: 'rplDecree', label: t('nav.items.rpl.decree'), icon: Link2 }
    ]
  }
]);

async function runSafeAction(action) {
  try {
    const data = await action();
    return { ok: true, data };
  } catch {
    return { ok: false, data: undefined };
  }
}

async function handleSaveSettings(patch, customMessage) {
  await runSafeAction(() =>
    portal.saveSettingsPatch(patch, customMessage || t('adminDashboard.cmsPanel.toasts.settingsSaved'))
  );
}

async function handleSaveNews(payload, onDone) {
  const res = await runSafeAction(() => portal.saveNews(payload, t('adminDashboard.cmsPanel.toasts.newsSaved')));
  if (res.ok && onDone) onDone();
}

async function handleSaveAgenda(payload, onDone) {
  const res = await runSafeAction(() => portal.saveAgenda(payload, t('adminDashboard.cmsPanel.toasts.agendaSaved')));
  if (res.ok && onDone) onDone();
}

async function handleSaveLecturer(payload, onDone) {
  const res = await runSafeAction(() => portal.saveLecturer(payload, t('adminDashboard.cmsPanel.toasts.lecturerSaved')));
  if (res.ok && onDone) onDone();
}

async function handleDeleteLecturer(id, onDone) {
  const res = await runSafeAction(() => portal.removeLecturer(id, t('adminDashboard.cmsPanel.toasts.lecturerDeleted')));
  if (onDone) onDone(res.ok);
}

async function handleDeleteNews(id, onDone) {
  const res = await runSafeAction(() => portal.removeNews(id, t('adminDashboard.cmsPanel.toasts.newsDeleted')));
  if (onDone) onDone(res.ok);
}

async function handleDeleteNewsCategory(id, onDone) {
  const res = await runSafeAction(() => portal.removeCategory(id, t('adminDashboard.cmsPanel.toasts.categoryDeleted')));
  if (onDone) onDone(res.ok);
}

async function handleDeleteAgenda(id, onDone) {
  const res = await runSafeAction(() => portal.removeAgenda(id, t('adminDashboard.cmsPanel.toasts.agendaDeleted')));
  if (onDone) onDone(res.ok);
}

async function handleAddCategory(name, onDone) {
  const res = await runSafeAction(() => portal.addCategory(name, t('adminDashboard.cmsPanel.toasts.categorySaved')));
  if (res.ok && res.data && onDone) onDone(res.data);
}

async function handleSaveFaq(payload, onDone) {
  const res = await runSafeAction(() => portal.saveFaq(payload, t('adminDashboard.cmsPanel.toasts.faqSaved')));
  if (res.ok && onDone) onDone();
}

async function handleSaveStat(payload, onDone) {
  const res = await runSafeAction(() => portal.saveStat(payload, t('adminDashboard.cmsPanel.toasts.statSaved')));
  if (res.ok && onDone) onDone();
}

async function handleSavePartner(payload, onDone) {
  const res = await runSafeAction(() => portal.savePartner(payload, t('adminDashboard.cmsPanel.toasts.partnerSaved')));
  if (res.ok && onDone) onDone();
}

async function handleSaveFeature(payload, onDone) {
  const res = await runSafeAction(() => portal.saveFeature(payload, t('adminDashboard.cmsPanel.toasts.featureSaved')));
  if (res.ok && onDone) onDone();
}

async function handleUpdateUserRole(user, role, onError) {
  const res = await runSafeAction(() =>
    portal.updateUser(
      user.id,
      { role, isActive: Boolean(user.is_active) },
      user.name + t('adminDashboard.toasts.roleUpdatedSuffix') + role + '.'
    )
  );
  if (!res.ok && onError) {
    onError();
  }
}

async function handleToggleUserActive(user) {
  await runSafeAction(() =>
    portal.updateUser(
      user.id,
      { role: user.role, isActive: !user.is_active },
      t('adminDashboard.toasts.userStatusUpdated')
    )
  );
}

function handleAccountSaved(updatedUser) {
  if (updatedUser?.id && Array.isArray(portal.users.value)) {
    portal.users.value = portal.users.value.map((item) =>
      item.id === updatedUser.id ? { ...item, ...updatedUser } : item
    );
  }
  toast.success(t('adminDashboard.accountModal.savedToast'));
}

async function performLogout() {
  dirtyTabs.value = new Set();
  await auth.logout();
  router.push('/');
}

function handleLogout() {
  if (dirtyTabs.value.size > 0) {
    pendingLogout.value = true;
    unsavedConfirmOpen.value = true;
    return;
  }
  void performLogout();
}

onMounted(() => {
  portal.loadAll().catch(() => {});
});
</script>

<template>
  <AdminShell
    :nav-groups="navGroups"
    :active-nav-key="activeSelection.navKey"
    :syncing="portal.syncing.value"
    @select-node="selectNode"
    @logout="handleLogout"
    @open-account="accountModalOpen = true"
  >
    <StateFeedback
      :loading="portal.loading.value"
      :error="portal.error.value"
      :offline="portal.isOffline.value"
      @retry="() => portal.loadAll().catch(() => {})"
    >
      <AdminOverviewPanel
        v-if="activeTab === 'overview'"
        :stats="portal.overviewStats.value"
        :settings="portal.settings.value"
        :syncing="portal.syncing.value"
        @navigate="selectNode"
        @save-settings="handleSaveSettings"
      />

      <AdminCmsSettingsForm
        v-else-if="activeTab === 'settings'"
        :settings="portal.settings.value"
        :syncing="portal.syncing.value"
        @submit="handleSaveSettings"
      />

      <AdminNewsPanel
        v-else-if="activeTab === 'news'"
        :news="portal.news.value"
        :categories="portal.categories.value"
        :syncing="portal.syncing.value"
        :upload-handler="portal.uploadImage"
        @save-news="handleSaveNews"
        @delete-news="handleDeleteNews"
        @add-category="handleAddCategory"
        @delete-category="handleDeleteNewsCategory"
        @dirty-change="setTabDirty('news', $event)"
      />

      <AdminAgendaPanel
        v-else-if="activeTab === 'agendas'"
        :agendas="portal.agendas.value"
        :syncing="portal.syncing.value"
        :upload-handler="portal.uploadImage"
        @save-agenda="handleSaveAgenda"
        @delete-agenda="handleDeleteAgenda"
        @dirty-change="setTabDirty('agendas', $event)"
      />

      <AdminFaqPanel
        v-else-if="activeTab === 'faqs'"
        :faqs="portal.faqs.value"
        :syncing="portal.syncing.value"
        @save="handleSaveFaq"
        @delete="runSafeAction(() => portal.removeFaq($event, t('adminDashboard.cmsPanel.toasts.faqDeleted')))"
      />

      <AdminStatsPanel
        v-else-if="activeTab === 'stats'"
        :stats="portal.stats.value"
        :syncing="portal.syncing.value"
        @save="handleSaveStat"
        @delete="runSafeAction(() => portal.removeStat($event, t('adminDashboard.cmsPanel.toasts.statDeleted')))"
      />

      <AdminPartnersPanel
        v-else-if="activeTab === 'partners'"
        :partners="portal.partners.value"
        :syncing="portal.syncing.value"
        @save="handleSavePartner"
        @delete="runSafeAction(() => portal.removePartner($event, t('adminDashboard.cmsPanel.toasts.partnerDeleted')))"
      />

      <AdminFeaturesPanel
        v-else-if="activeTab === 'features'"
        :features="portal.features.value"
        :syncing="portal.syncing.value"
        @save="handleSaveFeature"
        @delete="runSafeAction(() => portal.removeFeature($event, t('adminDashboard.cmsPanel.toasts.featureDeleted')))"
      />

      <AdminPortalMenuPanel
        v-else-if="activeTab === 'menus'"
        :settings="portal.settings.value"
        :syncing="portal.syncing.value"
        :section-focus="activeSelection.menuSection"
        :focus-field="activeSelection.focusField"
        @save-settings="handleSaveSettings"
        @show-all="selectNode('menus-global')"
      />

      <AdminPortalPagesPanel
        v-else-if="activeTab === 'pages'"
        :settings="portal.settings.value"
        :syncing="portal.syncing.value"
        :upload-handler="portal.uploadImage"
        :initial-key="activeSelection.pageKey"
        :hide-selector="true"
        @save-settings="handleSaveSettings"
      />

      <AdminLecturersPanel
        v-else-if="activeTab === 'lecturers'"
        :lecturers="portal.lecturers.value"
        :syncing="portal.syncing.value"
        :upload-handler="portal.uploadImage"
        @save-lecturer="handleSaveLecturer"
        @delete-lecturer="handleDeleteLecturer"
        @dirty-change="setTabDirty('lecturers', $event)"
      />

      <AdminSklAssetsPanel v-else-if="activeTab === 'skl-assets'" />

      <AdminUsersPanel
        v-else-if="activeTab === 'users'"
        :users="portal.users.value"
        :syncing="portal.syncing.value"
        @update-role="handleUpdateUserRole"
        @toggle-active="handleToggleUserActive"
        @open-account="accountModalOpen = true"
      />
    </StateFeedback>

    <AdminAccountModal
      :open="accountModalOpen"
      @close="accountModalOpen = false"
      @saved="handleAccountSaved"
    />

    <AdminConfirmModal
      :open="unsavedConfirmOpen"
      title="Ada perubahan belum disimpan"
      description="Perubahan yang belum disimpan akan hilang. Lanjutkan?"
      confirm-label="Ya, Buang Perubahan"
      :cancel-label="t('adminDashboard.cancelBtn')"
      @confirm="discardAndContinue"
      @cancel="cancelUnsavedNavigation"
    />
  </AdminShell>
</template>
