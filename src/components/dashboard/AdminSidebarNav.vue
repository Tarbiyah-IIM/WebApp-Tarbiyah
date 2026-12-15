<script setup>
import { computed, ref, watch } from 'vue';
import { ArrowLeft, CheckCircle2, ChevronDown, ChevronRight, RefreshCw, X } from 'lucide-vue-next';
import { useI18n } from '../../composables/useI18n.js';

const props = defineProps({
  navGroups: { type: Array, required: true },
  activeNavKey: { type: String, required: true },
  syncing: { type: Boolean, default: false },
  isMobileDrawer: { type: Boolean, default: false }
});

const emit = defineEmits(['select-node', 'close-drawer']);

const { t } = useI18n();

const expandedGroupIds = ref(new Set(['site']));
const inspectedGroupId = ref('site');

function findGroupByNavKey(navKey) {
  for (const group of props.navGroups) {
    if (group.items.some((item) => item.navKey === navKey)) {
      return group;
    }
  }
  return props.navGroups[0] || null;
}

watch(
  () => props.activeNavKey,
  (nextKey) => {
    const owner = findGroupByNavKey(nextKey);
    if (!owner) return;
    inspectedGroupId.value = owner.id;
    expandedGroupIds.value = new Set([owner.id]);
  },
  { immediate: true }
);

const inspectedGroup = computed(
  () => props.navGroups.find((g) => g.id === inspectedGroupId.value) || props.navGroups[0] || null
);

function isGroupExpanded(groupId) {
  return expandedGroupIds.value.has(groupId);
}

function handleGroupClick(group) {
  inspectedGroupId.value = group.id;
  if (expandedGroupIds.value.has(group.id)) {
    expandedGroupIds.value = new Set();
    return;
  }
  expandedGroupIds.value = new Set([group.id]);
}

function handleItemClick(groupId, item) {
  inspectedGroupId.value = groupId;
  emit('select-node', item);
}
</script>

<template>
  <div class="flex h-full flex-col">
    <div class="flex items-center justify-between gap-2 border-b border-surface-border px-3.5 py-3">
      <div class="flex min-w-0 flex-1 items-center justify-between gap-2">
        <a
          href="/"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl border border-surface-border bg-surface-page px-2.5 text-xs font-bold text-brand-900 transition hover:border-brand-300 hover:bg-brand-50 hover:text-brand-700"
        >
          <ArrowLeft class="h-3.5 w-3.5" aria-hidden="true" />
          <span>{{ t('adminDashboard.tree.backToSite') }}</span>
        </a>
        <span
          data-testid="admin-sync-badge"
          class="inline-flex min-h-[28px] min-w-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-[11px] font-bold"
          :class="syncing ? 'bg-amber-50 text-amber-800' : 'bg-emerald-50 text-emerald-800'"
        >
          <RefreshCw v-if="syncing" class="h-3 w-3 shrink-0 animate-spin" aria-hidden="true" />
          <CheckCircle2 v-else class="h-3 w-3 shrink-0" aria-hidden="true" />
          <span class="truncate">{{ syncing ? t('adminDashboard.syncingBadge') : t('adminDashboard.syncedBadge') }}</span>
        </span>
      </div>

      <button
        v-if="isMobileDrawer"
        type="button"
        :aria-label="t('adminDashboard.closeMenuAria')"
        class="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-surface-border text-slate-600 hover:bg-surface-page"
        @click="emit('close-drawer')"
      >
        <X class="h-4 w-4" aria-hidden="true" />
      </button>
    </div>

    <div class="border-b border-surface-border px-4 pt-2.5">
      <span class="inline-flex items-center border-b-2 border-brand-600 pb-2 text-xs font-extrabold text-brand-700">
        {{ t('adminDashboard.tree.structureTab') }}
      </span>
    </div>

    <nav
      :aria-label="t('adminDashboard.navAria')"
      data-testid="admin-sidebar-tree"
      class="flex-1 space-y-1 overflow-y-auto px-2.5 py-3"
    >
      <div v-for="group in navGroups" :key="group.id" class="space-y-0.5">
        <button
          type="button"
          :data-testid="`admin-tree-group-${group.id}`"
          :aria-expanded="isGroupExpanded(group.id)"
          class="flex min-h-[36px] w-full items-center gap-2 rounded-xl px-2.5 py-1.5 text-left text-[13px] transition"
          :class="
            inspectedGroupId === group.id
              ? 'bg-brand-50 font-bold text-brand-700'
              : 'font-semibold text-slate-700 hover:bg-surface-page hover:text-brand-700'
          "
          @click="handleGroupClick(group)"
        >
          <ChevronDown v-if="isGroupExpanded(group.id)" class="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <ChevronRight v-else class="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
          <component :is="group.icon" class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span class="truncate">{{ group.label }}</span>
        </button>

        <div
          v-if="isGroupExpanded(group.id)"
          class="ml-4 space-y-0.5 border-l border-surface-border py-0.5 pl-2.5"
        >
          <button
            v-for="item in group.items"
            :key="item.navKey"
            type="button"
            :data-testid="`admin-nav-${item.navKey}`"
            :aria-current="activeNavKey === item.navKey ? 'page' : undefined"
            class="flex min-h-[34px] w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-[13px] transition"
            :class="
              activeNavKey === item.navKey
                ? 'bg-brand-50 font-semibold text-brand-700'
                : 'font-medium text-slate-600 hover:bg-surface-page hover:text-brand-700'
            "
            @click="handleItemClick(group.id, item)"
          >
            <span class="flex min-w-0 items-center gap-2.5">
              <component :is="item.icon" class="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span class="truncate">{{ item.label }}</span>
            </span>
            <span
              v-if="item.count !== undefined"
              aria-hidden="true"
              class="shrink-0 rounded-full px-1.5 py-0.5 text-[10px] font-bold"
              :class="activeNavKey === item.navKey ? 'bg-brand-600 text-white' : 'bg-surface-muted text-slate-600'"
            >
              {{ item.count }}
            </span>
          </button>
        </div>
      </div>
    </nav>

    <div
      v-if="inspectedGroup"
      data-testid="admin-group-inspector"
      class="border-t border-surface-border bg-surface-page p-3.5 space-y-2.5"
    >
      <div>
        <p class="text-xs font-extrabold text-brand-900">{{ inspectedGroup.label }}</p>
        <p class="mt-0.5 text-[11px] leading-relaxed text-slate-500">{{ inspectedGroup.description }}</p>
      </div>
      <div class="flex flex-wrap gap-1.5">
        <button
          v-for="item in inspectedGroup.items"
          :key="`shortcut-${item.navKey}`"
          type="button"
          :data-testid="`admin-shortcut-${item.navKey}`"
          class="inline-flex min-h-[30px] items-center rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition"
          :class="
            activeNavKey === item.navKey
              ? 'border-brand-300 bg-brand-50 text-brand-700'
              : 'border-surface-border bg-white text-slate-700 hover:border-brand-200 hover:bg-brand-50 hover:text-brand-700'
          "
          @click="handleItemClick(inspectedGroup.id, item)"
        >
          {{ item.label }}
        </button>
      </div>
    </div>
  </div>
</template>
