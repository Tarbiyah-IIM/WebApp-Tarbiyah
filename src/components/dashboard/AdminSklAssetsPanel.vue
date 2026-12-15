<script setup>
import { onMounted, reactive, ref } from 'vue';
import { ExternalLink, Loader2, RefreshCw, ShieldCheck, Upload } from 'lucide-vue-next';
import { useI18n } from '../../composables/useI18n.js';
import { useToast } from '../../composables/useToast.js';
import { adminService } from '../../services/admin.service.js';
import { extractApiError } from '../../services/api.js';

const { t } = useI18n();
const toast = useToast();

const MAX_ASSET_SIZE_BYTES = 2 * 1024 * 1024;

const loading = ref(true);
const errorMessage = ref('');
const relaySecretConfigured = ref(false);
const assets = reactive({
  kopDataUri: '',
  kopError: '',
  stampDataUri: '',
  signatureDataUri: ''
});
const pendingFiles = reactive({
  stamp: '',
  signature: ''
});
const uploadingType = ref('');

async function loadAssets() {
  loading.value = true;
  errorMessage.value = '';
  try {
    const res = await adminService.getSklAssets();
    const src = res?.assets || {};
    assets.kopDataUri = src.kopDataUri || '';
    assets.kopError = src.kopError || '';
    assets.stampDataUri = src.stampDataUri || '';
    assets.signatureDataUri = src.signatureDataUri || '';
    relaySecretConfigured.value = Boolean(res?.relaySecretConfigured);
  } catch (err) {
    errorMessage.value = extractApiError(err);
  } finally {
    loading.value = false;
  }
}

function handleFileSelect(event, assetType) {
  const file = event?.target?.files?.[0];
  pendingFiles[assetType] = '';
  if (!file) return;
  if (file.type !== 'image/png' && file.type !== 'image/jpeg') {
    toast.error(t('adminDashboard.sklPanel.invalidType'));
    event.target.value = '';
    return;
  }
  if (file.size > MAX_ASSET_SIZE_BYTES) {
    toast.error(t('adminDashboard.sklPanel.maxSizeError'));
    event.target.value = '';
    return;
  }
  const reader = new FileReader();
  reader.onload = () => {
    const result = typeof reader.result === 'string' ? reader.result : '';
    pendingFiles[assetType] = result;
  };
  reader.readAsDataURL(file);
}

async function handleUpload(assetType) {
  const dataUrl = pendingFiles[assetType];
  if (!dataUrl || uploadingType.value) return;
  uploadingType.value = assetType;
  try {
    const res = await adminService.uploadSklAsset({ assetType, dataUrl });
    if (assetType === 'stamp') {
      assets.stampDataUri = res?.dataUri || dataUrl;
    } else {
      assets.signatureDataUri = res?.dataUri || dataUrl;
    }
    pendingFiles[assetType] = '';
    toast.success(t('adminDashboard.sklPanel.uploadSuccess'));
  } catch (err) {
    toast.error(extractApiError(err));
  } finally {
    uploadingType.value = '';
  }
}

onMounted(() => {
  loadAssets().catch(() => {});
});
</script>

<template>
  <section class="rounded-2xl border border-surface-border bg-white p-6 shadow-card space-y-6">
    <div class="flex flex-wrap items-start justify-between gap-4 border-b border-surface-border pb-4">
      <div class="space-y-1">
        <div class="flex flex-wrap items-center gap-2">
          <h2 class="text-lg font-extrabold text-brand-900">{{ t('adminDashboard.sklPanel.heading') }}</h2>
          <span
            class="inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold"
            :class="relaySecretConfigured ? 'bg-emerald-100 text-emerald-800' : 'bg-amber-100 text-amber-800'"
          >
            <ShieldCheck class="h-3.5 w-3.5" aria-hidden="true" />
            <span>
              {{
                relaySecretConfigured
                  ? t('adminDashboard.sklPanel.secretSyncedBadge')
                  : t('adminDashboard.sklPanel.secretMissingBadge')
              }}
            </span>
          </span>
        </div>
        <p class="text-xs text-slate-500">{{ t('adminDashboard.sklPanel.subtitle') }}</p>
      </div>

      <div class="flex flex-wrap items-center gap-2">
        <button
          type="button"
          :disabled="loading"
          class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-surface-border bg-surface-page px-3.5 text-xs font-bold text-slate-700 hover:bg-brand-50 disabled:opacity-50"
          @click="loadAssets"
        >
          <RefreshCw class="h-3.5 w-3.5" :class="loading ? 'animate-spin' : ''" aria-hidden="true" />
          <span>{{ t('feedback.retryBtn') }}</span>
        </button>
        <a
          href="/SKL-Komprehensif"
          target="_blank"
          rel="noopener noreferrer"
          class="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-brand-600 px-4 text-xs font-bold text-white hover:bg-brand-700 transition"
        >
          <span>{{ t('adminDashboard.sklPanel.openPublicBtn') }}</span>
          <ExternalLink class="h-3.5 w-3.5" aria-hidden="true" />
        </a>
      </div>
    </div>

    <div
      v-if="errorMessage"
      role="alert"
      class="rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs font-medium text-rose-700"
    >
      {{ errorMessage }}
    </div>

    <div v-if="loading" class="flex items-center justify-center py-12 text-xs font-semibold text-slate-500">
      <Loader2 class="mr-2 h-5 w-5 animate-spin text-brand-600" aria-hidden="true" />
      <span>{{ t('adminDashboard.cmsPanel.loading') }}</span>
    </div>

    <div v-else class="grid grid-cols-1 gap-5 lg:grid-cols-3">
      <div class="rounded-2xl border border-surface-border bg-surface-page p-4 space-y-3">
        <h3 class="text-xs font-extrabold uppercase tracking-wider text-brand-900">
          {{ t('adminDashboard.sklPanel.kopTitle') }}
        </h3>
        <div class="flex h-40 items-center justify-center overflow-hidden rounded-xl border border-surface-border bg-white p-2">
          <img
            v-if="assets.kopDataUri"
            :src="assets.kopDataUri"
            :alt="t('adminDashboard.sklPanel.kopTitle')"
            class="max-h-full w-auto object-contain"
          />
          <span v-else class="px-3 text-center text-xs text-slate-400">
            {{ assets.kopError || t('adminDashboard.sklPanel.kopEmpty') }}
          </span>
        </div>
        <p class="text-[11px] leading-relaxed text-slate-500">
          {{ t('adminDashboard.sklPanel.kopHint') }}
        </p>
      </div>

      <div class="rounded-2xl border border-surface-border bg-surface-page p-4 space-y-3">
        <label for="admin-skl-stamp-input" class="block text-xs font-extrabold uppercase tracking-wider text-brand-900">
          {{ t('adminDashboard.sklPanel.stampTitle') }}
        </label>
        <div class="flex h-40 items-center justify-center overflow-hidden rounded-xl border border-surface-border bg-white p-2">
          <img
            v-if="pendingFiles.stamp || assets.stampDataUri"
            :src="pendingFiles.stamp || assets.stampDataUri"
            :alt="t('adminDashboard.sklPanel.stampTitle')"
            class="max-h-full w-auto object-contain"
          />
          <span v-else class="px-3 text-center text-xs text-slate-400">
            {{ t('adminDashboard.sklPanel.stampEmpty') }}
          </span>
        </div>
        <input
          id="admin-skl-stamp-input"
          type="file"
          accept="image/png,image/jpeg"
          class="block w-full text-xs text-slate-600 file:mr-2.5 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-brand-700 hover:file:bg-brand-100"
          @change="handleFileSelect($event, 'stamp')"
        />
        <button
          type="button"
          :disabled="!pendingFiles.stamp || Boolean(uploadingType)"
          class="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50 transition"
          @click="handleUpload('stamp')"
        >
          <Loader2 v-if="uploadingType === 'stamp'" class="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <Upload v-else class="h-3.5 w-3.5" aria-hidden="true" />
          <span>{{ t('adminDashboard.sklPanel.saveStampBtn') }}</span>
        </button>
      </div>

      <div class="rounded-2xl border border-surface-border bg-surface-page p-4 space-y-3">
        <label for="admin-skl-sig-input" class="block text-xs font-extrabold uppercase tracking-wider text-brand-900">
          {{ t('adminDashboard.sklPanel.signatureTitle') }}
        </label>
        <div class="flex h-40 items-center justify-center overflow-hidden rounded-xl border border-surface-border bg-white p-2">
          <img
            v-if="pendingFiles.signature || assets.signatureDataUri"
            :src="pendingFiles.signature || assets.signatureDataUri"
            :alt="t('adminDashboard.sklPanel.signatureTitle')"
            class="max-h-full w-auto object-contain"
          />
          <span v-else class="px-3 text-center text-xs text-slate-400">
            {{ t('adminDashboard.sklPanel.signatureEmpty') }}
          </span>
        </div>
        <input
          id="admin-skl-sig-input"
          type="file"
          accept="image/png,image/jpeg"
          class="block w-full text-xs text-slate-600 file:mr-2.5 file:rounded-lg file:border-0 file:bg-brand-50 file:px-3 file:py-1.5 file:text-xs file:font-bold file:text-brand-700 hover:file:bg-brand-100"
          @change="handleFileSelect($event, 'signature')"
        />
        <button
          type="button"
          :disabled="!pendingFiles.signature || Boolean(uploadingType)"
          class="inline-flex min-h-[40px] w-full items-center justify-center gap-1.5 rounded-xl bg-brand-600 px-4 text-xs font-bold text-white hover:bg-brand-700 disabled:opacity-50 transition"
          @click="handleUpload('signature')"
        >
          <Loader2 v-if="uploadingType === 'signature'" class="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <Upload v-else class="h-3.5 w-3.5" aria-hidden="true" />
          <span>{{ t('adminDashboard.sklPanel.saveSignatureBtn') }}</span>
        </button>
      </div>
    </div>
  </section>
</template>
