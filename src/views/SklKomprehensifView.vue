<script setup>
import { computed, nextTick, onMounted, onUnmounted, ref } from 'vue';
import {
  ArrowLeft,
  ChevronRight,
  Download,
  ExternalLink,
  FileCheck2,
  Home,
  Loader2,
  Search,
  ShieldCheck,
  WifiOff,
  ZoomIn,
  ZoomOut
} from 'lucide-vue-next';
import FooterSection from '../components/FooterSection.vue';
import ModalDialog from '../components/ModalDialog.vue';
import { useI18n } from '../composables/useI18n.js';
import { usePortalContent } from '../composables/usePortalContent.js';
import { useToast } from '../composables/useToast.js';
import { extractApiError } from '../services/api.js';
import { sklService } from '../services/skl.service.js';
import { useLandingStore } from '../stores/landing.store.js';
import { generateProtectedSklPdf, renderSklCertificateToCanvas } from '../utils/sklCertificateRenderer.js';

const { t } = useI18n();
const { contacts } = usePortalContent();
const landingStore = useLandingStore();
const toast = useToast();

const settings = computed(() => landingStore.data?.settings || {});

const searchQuery = ref('');
const hasSearched = ref(false);
const searching = ref(false);
const searchError = ref('');
const results = ref([]);
const needsAppsScriptDeploy = ref(false);
const fallbackUrl = ref('');
const offline = ref(typeof navigator !== 'undefined' && !navigator.onLine);

const previewModalOpen = ref(false);
const previewLoading = ref(false);
const previewError = ref('');
const downloadingPdf = ref(false);
const activePreview = ref(null);
const canvasRef = ref(null);
const previewScrollRef = ref(null);
const zoomLevel = ref(1);

function isStudentEligible(item) {
  return String(item?.keterangan || '').trim().toUpperCase() === 'LULUS';
}

function setPreviewZoom(nextScale) {
  const clamped = Math.max(0.75, Math.min(2.5, Math.round(nextScale * 100) / 100));
  zoomLevel.value = clamped;
}

function toggleDoubleClickZoom() {
  setPreviewZoom(zoomLevel.value > 1 ? 1 : 1.75);
}

const resolvedFallbackUrl = computed(() => fallbackUrl.value || contacts.value.sklKomprehensifUrl);

function syncOnlineState() {
  offline.value = typeof navigator !== 'undefined' ? !navigator.onLine : false;
}

onMounted(() => {
  syncOnlineState();
  window.addEventListener('online', syncOnlineState);
  window.addEventListener('offline', syncOnlineState);
});

onUnmounted(() => {
  window.removeEventListener('online', syncOnlineState);
  window.removeEventListener('offline', syncOnlineState);
});

async function handleSearch() {
  searchError.value = '';
  const trimmed = searchQuery.value.trim();
  if (trimmed.length < 2) {
    searchError.value = t('sklPortal.minCharsError');
    return;
  }
  if (offline.value) {
    searchError.value = t('sklPortal.offlineDesc');
    return;
  }

  searching.value = true;
  hasSearched.value = true;
  try {
    const res = await sklService.searchStudents(trimmed);
    if (res?.needsAppsScriptDeploy) {
      needsAppsScriptDeploy.value = true;
      fallbackUrl.value = res.fallbackUrl || contacts.value.sklKomprehensifUrl || '';
      results.value = [];
      return;
    }
    needsAppsScriptDeploy.value = false;
    results.value = Array.isArray(res?.data?.items) ? res.data.items : [];
  } catch (err) {
    results.value = [];
    searchError.value = extractApiError(err);
  } finally {
    searching.value = false;
  }
}

async function openPreview(item) {
  if (!isStudentEligible(item)) return;
  previewError.value = '';
  activePreview.value = null;
  setPreviewZoom(1);
  previewLoading.value = true;
  previewModalOpen.value = true;

  try {
    const res = await sklService.getPreview(item.rowNumber, { nim: item.nim });
    if (res?.needsAppsScriptDeploy) {
      previewModalOpen.value = false;
      needsAppsScriptDeploy.value = true;
      fallbackUrl.value = res.fallbackUrl || contacts.value.sklKomprehensifUrl || '';
      return;
    }
    activePreview.value = res?.data || null;
    await nextTick();
    await renderSklCertificateToCanvas(canvasRef.value, activePreview.value);
    if (previewScrollRef.value) {
      previewScrollRef.value.scrollTop = 0;
      previewScrollRef.value.scrollLeft = 0;
    }
  } catch (err) {
    previewError.value = extractApiError(err);
  } finally {
    previewLoading.value = false;
  }
}

function closePreviewModal() {
  previewModalOpen.value = false;
  previewLoading.value = false;
  previewError.value = '';
  activePreview.value = null;
  setPreviewZoom(1);
}

async function handleDownloadPdf() {
  if (!activePreview.value || !canvasRef.value || downloadingPdf.value) return;
  previewError.value = '';
  downloadingPdf.value = true;

  try {
    const { fileName, base64Pdf } = await generateProtectedSklPdf(canvasRef.value, activePreview.value);
    const rowNumber = activePreview.value?.certificate?.rowNumber;
    const nim = activePreview.value?.certificate?.nim || '';
    if (rowNumber && base64Pdf) {
      try {
        await sklService.archivePdf({ rowNumber, nim, base64Pdf });
        toast.success(`${fileName} ${t('sklPortal.downloadAndArchiveSuccess')}`);
      } catch (archiveErr) {
        toast.info(`${fileName} ${t('sklPortal.downloadOnlyArchiveWarn')} (${extractApiError(archiveErr)})`);
      }
    } else {
      toast.success(fileName);
    }
  } catch (err) {
    previewError.value = extractApiError(err) || t('sklPortal.pdfFailedError');
  } finally {
    downloadingPdf.value = false;
  }
}
</script>

<template>
  <div class="min-h-screen bg-surface-page">
    <section class="relative overflow-hidden border-b border-surface-border bg-white pt-10 pb-12 sm:pt-12 sm:pb-14">
      <div class="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8 space-y-5">
        <nav aria-label="Breadcrumb" class="flex flex-wrap items-center gap-2 text-xs font-semibold text-slate-500">
          <router-link to="/" class="inline-flex items-center gap-1 hover:text-brand-700 transition">
            <Home class="h-3.5 w-3.5" aria-hidden="true" />
            <span>{{ t('nav.home') }}</span>
          </router-link>
          <ChevronRight class="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <router-link to="/akademik/ujian-komprehensif" class="hover:text-brand-700 transition">
            {{ t('nav.items.academic.comprehensive') }}
          </router-link>
          <ChevronRight class="h-3.5 w-3.5 text-slate-400" aria-hidden="true" />
          <span class="font-bold text-brand-700">{{ t('sklPortal.breadcrumbLabel') }}</span>
        </nav>

        <div class="space-y-3">
          <span class="inline-flex items-center gap-1.5 rounded-full bg-brand-100 px-3.5 py-1 text-xs font-bold text-brand-700">
            <ShieldCheck class="h-3.5 w-3.5" aria-hidden="true" />
            {{ t('sklPortal.badge') }}
          </span>
          <h1 class="text-2xl font-extrabold tracking-tight text-brand-900 sm:text-4xl">
            {{ t('sklPortal.heading') }}
          </h1>
          <p class="max-w-3xl text-sm leading-relaxed text-slate-600 sm:text-base">
            {{ t('sklPortal.subtitle') }}
          </p>
        </div>
      </div>
    </section>

    <div class="mx-auto max-w-5xl px-4 py-8 sm:px-6 sm:py-10 lg:px-8 space-y-6">
      <div
        v-if="offline"
        role="status"
        aria-live="polite"
        class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs font-semibold text-amber-800"
      >
        <div class="flex items-center gap-2.5">
          <WifiOff class="h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{{ t('sklPortal.offlineDesc') }}</span>
        </div>
        <button
          type="button"
          class="min-h-[38px] rounded-xl bg-amber-600 px-4 font-bold text-white hover:bg-amber-700 transition"
          @click="syncOnlineState"
        >
          {{ t('feedback.retryBtn') }}
        </button>
      </div>

      <section
        v-if="needsAppsScriptDeploy && resolvedFallbackUrl"
        class="rounded-3xl border border-surface-border bg-white p-5 sm:p-6 shadow-card space-y-4"
      >
        <div class="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-brand-200 bg-brand-50/70 px-4 py-3 text-xs text-slate-700">
          <span>{{ t('sklPortal.fallbackNotice') }}</span>
          <a
            :href="resolvedFallbackUrl"
            target="_blank"
            rel="noopener noreferrer"
            class="inline-flex min-h-[38px] shrink-0 items-center gap-1.5 rounded-xl bg-brand-600 px-3.5 font-bold text-white hover:bg-brand-700 transition"
          >
            <span>{{ t('portalPages.common.openInNewTabBtn') }}</span>
            <ExternalLink class="h-3.5 w-3.5" aria-hidden="true" />
          </a>
        </div>
        <iframe
          :src="resolvedFallbackUrl"
          :title="t('sklPortal.heading')"
          class="h-[72vh] min-h-[520px] w-full rounded-2xl border border-surface-border bg-white"
        />
      </section>

      <section v-else class="rounded-3xl border border-surface-border bg-white p-6 sm:p-8 shadow-card space-y-6">
        <form class="flex flex-col gap-3 sm:flex-row" novalidate @submit.prevent="handleSearch">
          <div class="relative flex-1">
            <label for="skl-search-input" class="sr-only">{{ t('sklPortal.searchPlaceholder') }}</label>
            <Search
              class="pointer-events-none absolute top-1/2 left-4 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="skl-search-input"
              v-model="searchQuery"
              type="search"
              autocomplete="off"
              :placeholder="t('sklPortal.searchPlaceholder')"
              class="min-h-[48px] w-full rounded-xl border border-surface-border bg-surface-page pr-4 pl-11 text-sm text-brand-900 placeholder:text-slate-400 focus:border-brand-600 focus:bg-white focus:outline-none"
            />
          </div>
          <button
            type="submit"
            :disabled="searching"
            class="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-600 px-6 text-sm font-bold text-white shadow-sm hover:bg-brand-700 disabled:opacity-60 transition"
          >
            <Loader2 v-if="searching" class="h-4 w-4 animate-spin" aria-hidden="true" />
            <Search v-else class="h-4 w-4" aria-hidden="true" />
            <span>{{ searching ? t('sklPortal.searchingBtn') : t('sklPortal.searchBtn') }}</span>
          </button>
        </form>

        <p class="text-xs leading-relaxed text-slate-500">
          {{ t('sklPortal.searchHint') }}
        </p>

        <div
          v-if="searchError"
          role="alert"
          class="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700"
        >
          {{ searchError }}
        </div>

        <div
          v-if="searching"
          aria-busy="true"
          class="flex flex-col items-center justify-center rounded-2xl border border-surface-border bg-surface-page px-6 py-12 text-center"
        >
          <Loader2 class="h-8 w-8 animate-spin text-brand-600" aria-hidden="true" />
          <p class="mt-3 text-sm font-bold text-brand-900">{{ t('sklPortal.loadingTitle') }}</p>
          <p class="mt-1 text-xs text-slate-500">{{ t('sklPortal.loadingDesc') }}</p>
        </div>

        <div
          v-else-if="!hasSearched"
          class="rounded-2xl border border-dashed border-surface-border bg-surface-page px-6 py-12 text-center"
        >
          <FileCheck2 class="mx-auto h-9 w-9 text-brand-600" aria-hidden="true" />
          <p class="mt-3 text-base font-bold text-brand-900">{{ t('sklPortal.initialTitle') }}</p>
          <p class="mt-1 text-xs text-slate-500 sm:text-sm">{{ t('sklPortal.initialDesc') }}</p>
        </div>

        <div
          v-else-if="results.length === 0 && !searchError"
          class="rounded-2xl border border-surface-border bg-surface-page px-6 py-12 text-center"
        >
          <p class="text-base font-bold text-brand-900">{{ t('sklPortal.emptyTitle') }}</p>
          <p class="mt-1 text-xs text-slate-500 sm:text-sm">{{ t('sklPortal.emptyDesc') }}</p>
        </div>

        <div v-else-if="results.length > 0" class="space-y-4">
          <div class="flex items-center justify-between text-xs font-bold uppercase tracking-wider text-slate-500">
            <span>{{ results.length }} {{ t('sklPortal.resultsCountSuffix') }}</span>
          </div>

          <div class="grid grid-cols-1 gap-3.5">
            <article
              v-for="item in results"
              :key="`${item.rowNumber}-${item.nim}`"
              class="flex flex-col justify-between gap-4 rounded-2xl border border-surface-border bg-surface-page p-4 sm:flex-row sm:items-center sm:p-5"
            >
              <div class="space-y-2 min-w-0">
                <h2 class="text-base font-extrabold text-brand-900 truncate">{{ item.nama }}</h2>
                <div class="flex flex-wrap items-center gap-2 text-xs">
                  <span class="rounded-lg border border-surface-border bg-white px-2.5 py-1 font-semibold text-slate-700">
                    NIM: {{ item.nim }}
                  </span>
                  <span
                    v-if="item.programStudi"
                    class="rounded-lg bg-brand-50 px-2.5 py-1 font-semibold text-brand-700"
                  >
                    {{ item.programStudi }}
                  </span>
                  <span
                    v-if="item.tanggalUjian"
                    class="rounded-lg bg-slate-100 px-2.5 py-1 font-medium text-slate-600"
                  >
                    {{ item.tanggalUjian }}
                  </span>
                  <span
                    class="rounded-full px-3 py-1 font-bold"
                    :class="
                      isStudentEligible(item)
                        ? 'bg-emerald-100 text-emerald-800'
                        : 'bg-rose-100 text-rose-800'
                    "
                  >
                    {{ item.keterangan || '-' }}
                  </span>
                </div>
                <p
                  v-if="!isStudentEligible(item)"
                  class="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs font-medium text-amber-900"
                >
                  {{ t('sklPortal.notKrsNoticePrefix') }}
                  <a
                    href="https://iimsurakarta.siakadcloud.com"
                    target="_blank"
                    rel="noopener noreferrer"
                    class="font-bold underline hover:text-amber-700"
                  >
                    {{ t('sklPortal.notKrsLinkLabel') }}
                  </a>
                  {{ t('sklPortal.notKrsNoticeSuffix') }}
                </p>
              </div>

              <button
                v-if="isStudentEligible(item)"
                type="button"
                class="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700 transition"
                @click="openPreview(item)"
              >
                <FileCheck2 class="h-4 w-4" aria-hidden="true" />
                <span>{{ t('sklPortal.viewBtn') }}</span>
              </button>
              <button
                v-else
                type="button"
                disabled
                aria-disabled="true"
                class="inline-flex min-h-[44px] shrink-0 cursor-not-allowed items-center justify-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-5 text-sm font-bold text-rose-700 opacity-85"
              >
                <span>{{ t('sklPortal.notKrsBtn') }}</span>
              </button>
            </article>
          </div>
        </div>
      </section>

      <div class="flex flex-wrap items-center gap-3 pt-1">
        <router-link
          to="/akademik/ujian-komprehensif"
          class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-surface-border bg-white px-5 text-sm font-semibold text-slate-700 shadow-card hover:bg-brand-50 transition"
        >
          <ArrowLeft class="h-4 w-4" aria-hidden="true" />
          <span>{{ t('sklPortal.backToExamBtn') }}</span>
        </router-link>
        <router-link
          to="/"
          class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-surface-border bg-white px-5 text-sm font-semibold text-slate-700 shadow-card hover:bg-brand-50 transition"
        >
          <Home class="h-4 w-4" aria-hidden="true" />
          <span>{{ t('portalPages.common.backHomeBtn') }}</span>
        </router-link>
      </div>
    </div>

    <FooterSection :settings="settings" />

    <ModalDialog
      :open="previewModalOpen"
      :title="t('sklPortal.previewModalTitle')"
      header-variant="macos"
      max-width-class="max-w-4xl"
      @close="closePreviewModal"
    >
      <div class="space-y-4">
        <div
          v-if="previewError"
          role="alert"
          class="rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-sm font-medium text-rose-700"
        >
          {{ previewError }}
        </div>

        <div
          v-if="previewLoading"
          aria-busy="true"
          class="flex flex-col items-center justify-center rounded-2xl border border-surface-border bg-surface-page px-6 py-16 text-center"
        >
          <Loader2 class="h-8 w-8 animate-spin text-brand-600" aria-hidden="true" />
          <p class="mt-3 text-sm font-bold text-brand-900">{{ t('sklPortal.previewLoadingTitle') }}</p>
          <p class="mt-1 text-xs text-slate-500">{{ t('sklPortal.previewLoadingDesc') }}</p>
        </div>

        <div v-show="!previewLoading && activePreview" class="space-y-4">
          <div class="space-y-2.5 rounded-2xl border border-surface-border bg-slate-100 p-3 sm:p-4">
            <div class="flex flex-wrap items-center justify-between gap-2">
              <span class="text-xs font-medium text-slate-600">{{ t('sklPortal.zoomHint') }}</span>
              <div class="inline-flex items-center gap-1.5">
                <button
                  type="button"
                  :disabled="zoomLevel <= 0.75"
                  :aria-label="t('sklPortal.zoomOutAria')"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-border bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-45 transition"
                  @click="setPreviewZoom(zoomLevel - 0.25)"
                >
                  <ZoomOut class="h-4 w-4" aria-hidden="true" />
                </button>
                <button
                  type="button"
                  :aria-label="t('sklPortal.zoomResetAria')"
                  class="inline-flex h-8 min-w-[54px] items-center justify-center rounded-lg border border-surface-border bg-white px-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50 transition"
                  @click="setPreviewZoom(1)"
                >
                  {{ Math.round(zoomLevel * 100) }}%
                </button>
                <button
                  type="button"
                  :disabled="zoomLevel >= 2.5"
                  :aria-label="t('sklPortal.zoomInAria')"
                  class="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-surface-border bg-white text-slate-700 hover:bg-slate-50 disabled:opacity-45 transition"
                  @click="setPreviewZoom(zoomLevel + 0.25)"
                >
                  <ZoomIn class="h-4 w-4" aria-hidden="true" />
                </button>
              </div>
            </div>
            <div ref="previewScrollRef" class="max-h-[62vh] overflow-auto rounded-xl bg-slate-200/70 p-2">
              <canvas
                ref="canvasRef"
                width="2480"
                height="3508"
                :aria-label="t('sklPortal.canvasAria')"
                :style="{ width: `${Math.round(zoomLevel * 100)}%` }"
                class="mx-auto block h-auto rounded-lg bg-white shadow-sm"
                :class="zoomLevel > 1 ? 'cursor-zoom-out' : 'cursor-zoom-in'"
                @dblclick="toggleDoubleClickZoom"
              />
            </div>
          </div>

          <p class="text-xs leading-relaxed text-slate-500">
            {{ t('sklPortal.protectionNote') }}
          </p>

          <div class="flex flex-wrap items-center justify-end gap-3 border-t border-surface-border pt-4">
            <button
              type="button"
              class="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-surface-border bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-surface-muted transition"
              @click="closePreviewModal"
            >
              {{ t('sklPortal.closeBtn') }}
            </button>
            <button
              type="button"
              :disabled="downloadingPdf"
              class="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-xl bg-brand-600 px-5 text-sm font-bold text-white hover:bg-brand-700 disabled:opacity-60 transition"
              @click="handleDownloadPdf"
            >
              <Loader2 v-if="downloadingPdf" class="h-4 w-4 animate-spin" aria-hidden="true" />
              <Download v-else class="h-4 w-4" aria-hidden="true" />
              <span>{{ downloadingPdf ? t('sklPortal.downloadingBtn') : t('sklPortal.downloadBtn') }}</span>
            </button>
          </div>
        </div>
      </div>
    </ModalDialog>
  </div>
</template>
