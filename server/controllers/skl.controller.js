import crypto from 'node:crypto';
import { clearCacheByPrefix, getCache, setCache } from '../config/cache.js';
import { env } from '../config/env.js';
import { recordAdminAction } from '../models/audit.model.js';
import {
  buildUpstreamSignal,
  createRelayAbortTracker,
  resolveContactsScriptTarget,
  tryParseJson
} from '../utils/appsScriptRelay.js';
import { coalesceRelayRead, readBoundedResponseText, withRelaySlot } from '../utils/security.js';

const SKL_CACHE_PREFIX = 'skl_';
const CACHE_TTL_MS = 30000;
const MAX_SEARCH_RESPONSE_BYTES = 512 * 1024;
const MAX_PREVIEW_RESPONSE_BYTES = 16 * 1024 * 1024;
const MAX_WRITE_RESPONSE_BYTES = 2 * 1024 * 1024;

function hashKey(value) {
  return crypto.createHash('sha256').update(String(value || '')).digest('hex').slice(0, 20);
}

async function resolveSklScriptTarget() {
  return resolveContactsScriptTarget({
    contactField: 'sklKomprehensifUrl',
    defaultUrl: env.sklScriptUrl,
    hasPrivateEnvUrl: env.hasPrivateSklUrl
  });
}

export async function invalidateSklCache() {
  await clearCacheByPrefix(SKL_CACHE_PREFIX);
}

function attachRelaySecret(payload, isPrivateEnvUrl) {
  if (env.appsScriptRelaySecret && (isPrivateEnvUrl || payload.action === 'adminAssets' || payload.action === 'adminUploadAsset')) {
    return { ...payload, relaySecret: env.appsScriptRelaySecret };
  }
  return payload;
}

async function callSklUpstream({ scriptUrl, isPrivateEnvUrl, api, getParams, postPayload, maxBytes, timeoutMs, signal, coalesceKey }) {
  const usePost = Boolean(postPayload) || Boolean(env.appsScriptRelaySecret && isPrivateEnvUrl);
  const execute = () =>
    withRelaySlot(
      async () => {
        if (usePost) {
          const outbound = attachRelaySecret(postPayload || { action: api, ...(getParams || {}) }, isPrivateEnvUrl);
          const response = await fetch(scriptUrl, {
            method: 'POST',
            headers: { 'Content-Type': 'text/plain;charset=utf-8' },
            body: JSON.stringify(outbound),
            redirect: 'follow',
            signal: buildUpstreamSignal(timeoutMs, signal)
          });
          if (!response.ok) throw new Error('UPSTREAM_HTTP_ERROR');
          return readBoundedResponseText(response, maxBytes);
        }

        const qs = new URLSearchParams({ api, ...(getParams || {}) }).toString();
        const sep = scriptUrl.includes('?') ? '&' : '?';
        const response = await fetch(`${scriptUrl}${sep}${qs}`, {
          method: 'GET',
          redirect: 'follow',
          signal: buildUpstreamSignal(timeoutMs, signal)
        });
        if (!response.ok) throw new Error('UPSTREAM_HTTP_ERROR');
        return readBoundedResponseText(response, maxBytes);
      },
      { signal }
    );

  const rawText = coalesceKey ? await coalesceRelayRead(coalesceKey, execute, { signal }) : await execute();
  return tryParseJson(rawText);
}

function sanitizeStudentItems(items) {
  if (!Array.isArray(items)) return [];
  return items.slice(0, 50).map((item) => ({
    rowNumber: Number(item?.rowNumber) || 0,
    nama: String(item?.nama || '').slice(0, 160),
    nim: String(item?.nim || '').slice(0, 40),
    programStudi: String(item?.programStudi || '').slice(0, 120),
    tanggalUjian: String(item?.tanggalUjian || '').slice(0, 80),
    keterangan: String(item?.keterangan || '').slice(0, 60)
  }));
}

function sanitizePreviewPayload(parsed) {
  const cert = parsed?.certificate && typeof parsed.certificate === 'object' ? parsed.certificate : {};
  const assets = parsed?.assets && typeof parsed.assets === 'object' ? parsed.assets : {};
  const cleanDataUri = (val) =>
    typeof val === 'string' && /^data:image\/(?:png|jpeg);base64,[A-Za-z0-9+/=]+$/.test(val) ? val : '';

  return {
    certificate: {
      rowNumber: Number(cert.rowNumber) || 0,
      nama: String(cert.nama || '').slice(0, 160),
      nim: String(cert.nim || '').slice(0, 40),
      programStudi: String(cert.programStudi || '').slice(0, 120),
      tanggalUjian: String(cert.tanggalUjian || '').slice(0, 80),
      keterangan: String(cert.keterangan || '').slice(0, 60),
      namaWadek: String(cert.namaWadek || '').slice(0, 160),
      nidn: String(cert.nidn || '').slice(0, 40)
    },
    assets: {
      kopDataUri: cleanDataUri(assets.kopDataUri),
      kopError: typeof assets.kopError === 'string' ? assets.kopError.slice(0, 300) : '',
      bgDataUri: cleanDataUri(assets.bgDataUri),
      bgError: typeof assets.bgError === 'string' ? assets.bgError.slice(0, 300) : '',
      stampDataUri: cleanDataUri(assets.stampDataUri),
      signatureDataUri: cleanDataUri(assets.signatureDataUri),
      hasKop: Boolean(assets.hasKop),
      hasBg: Boolean(assets.hasBg),
      hasStamp: Boolean(assets.hasStamp),
      hasSignature: Boolean(assets.hasSignature)
    },
    tanggalSurat: typeof parsed.tanggalSurat === 'string' ? parsed.tanggalSurat.slice(0, 80) : '',
    pdfOwnerSecret: typeof parsed.pdfOwnerSecret === 'string' ? parsed.pdfOwnerSecret.slice(0, 120) : ''
  };
}

function handleRelayFailure(err, res, defaultMsg) {
  if (err?.code === 'RELAY_ABORTED' || res.writableEnded) {
    return undefined;
  }
  if (err?.code === 'RELAY_OVERLOADED') {
    return res.status(503).json({
      ok: false,
      code: 'RELAY_OVERLOADED',
      error: { message: 'Antrean layanan SKL sedang sibuk. Silakan coba lagi sebentar.' }
    });
  }
  return res.status(502).json({
    ok: false,
    code: 'RELAY_TIMEOUT',
    error: { message: defaultMsg }
  });
}

export async function searchSklStudents(req, res) {
  const query = String(req.query?.q || '').trim();
  if (query.length < 2 || query.length > 100) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      error: { message: 'Kata kunci pencarian nama atau NIM minimal 2 karakter.' }
    });
  }

  const { scriptUrl, isPrivateEnvUrl } = await resolveSklScriptTarget();
  const forceRefresh = req.query?.refresh === '1' || req.query?.refresh === 'true';
  const cacheKey = `${SKL_CACHE_PREFIX}search_${hashKey(`${scriptUrl}:${query.toLowerCase()}`)}`;
  if (!forceRefresh) {
    const cached = await getCache(cacheKey);
    if (cached) return res.json(cached);
  }

  const abortTracker = createRelayAbortTracker(res);
  try {
    const parsed = await callSklUpstream({
      scriptUrl,
      isPrivateEnvUrl,
      api: 'search',
      getParams: { q: query },
      maxBytes: MAX_SEARCH_RESPONSE_BYTES,
      timeoutMs: 15000,
      signal: abortTracker.signal,
      coalesceKey: cacheKey
    });

    if (!parsed || typeof parsed !== 'object' || typeof parsed.success !== 'boolean') {
      return res.json({
        ok: false,
        needsAppsScriptDeploy: true,
        ...(isPrivateEnvUrl ? {} : { fallbackUrl: scriptUrl }),
        data: null
      });
    }

    if (!parsed.success) {
      return res.status(502).json({
        ok: false,
        code: 'APPS_SCRIPT_ERROR',
        error: { message: parsed.message || 'Gagal mencari data SKL mahasiswa.' }
      });
    }

    const items = sanitizeStudentItems(parsed.items);
    const payload = {
      ok: true,
      needsAppsScriptDeploy: false,
      data: {
        items,
        total: items.length
      }
    };
    await setCache(cacheKey, payload, CACHE_TTL_MS);
    return res.json(payload);
  } catch (err) {
    return handleRelayFailure(err, res, 'Gagal terhubung ke layanan Google Sheets SKL Ujian Lisan.');
  } finally {
    abortTracker.cleanup();
  }
}

export async function getSklPreview(req, res) {
  const rowNumber = Number(req.params.rowNumber);
  const nim = typeof req.query?.nim === 'string' ? req.query.nim.trim().slice(0, 40) : '';
  if (!Number.isInteger(rowNumber) || rowNumber < 2 || rowNumber > 100000) {
    return res.status(400).json({
      ok: false,
      code: 'VALIDATION_ERROR',
      error: { message: 'Nomor baris data SKL tidak valid.' }
    });
  }

  const { scriptUrl, isPrivateEnvUrl } = await resolveSklScriptTarget();
  const forceRefresh = req.query?.refresh === '1' || req.query?.refresh === 'true';
  const cacheKey = `${SKL_CACHE_PREFIX}preview_${hashKey(`${scriptUrl}:${rowNumber}:${nim.toLowerCase()}`)}`;
  if (!forceRefresh) {
    const cached = await getCache(cacheKey);
    if (cached) return res.json(cached);
  }

  const abortTracker = createRelayAbortTracker(res);
  try {
    const getParams = { row: String(rowNumber) };
    if (nim) getParams.nim = nim;
    const parsed = await callSklUpstream({
      scriptUrl,
      isPrivateEnvUrl,
      api: 'preview',
      getParams,
      maxBytes: MAX_PREVIEW_RESPONSE_BYTES,
      timeoutMs: 25000,
      signal: abortTracker.signal,
      coalesceKey: cacheKey
    });

    if (!parsed || typeof parsed !== 'object' || typeof parsed.success !== 'boolean') {
      return res.json({
        ok: false,
        needsAppsScriptDeploy: true,
        ...(isPrivateEnvUrl ? {} : { fallbackUrl: scriptUrl }),
        data: null
      });
    }

    if (!parsed.success) {
      const msg = String(parsed.message || 'Data mahasiswa untuk SKL tidak ditemukan.');
      const isBelumKrs = msg.toLowerCase().includes('belum krs') || msg.toLowerCase().includes('belum berstatus lulus');
      return res.status(isBelumKrs ? 403 : 404).json({
        ok: false,
        code: isBelumKrs ? 'BELUM_KRS' : 'SKL_NOT_FOUND',
        error: { message: msg }
      });
    }

    const sanitized = sanitizePreviewPayload(parsed);
    if (String(sanitized.certificate.keterangan || '').trim().toUpperCase() !== 'LULUS') {
      return res.status(403).json({
        ok: false,
        code: 'BELUM_KRS',
        error: {
          message:
            'Mahasiswa belum berstatus LULUS (Belum KRS). Silakan lakukan KRS terlebih dahulu melalui SIAKAD (iimsurakarta.siakadcloud.com).'
        }
      });
    }

    const payload = {
      ok: true,
      needsAppsScriptDeploy: false,
      data: sanitized
    };
    await setCache(cacheKey, payload, CACHE_TTL_MS);
    return res.json(payload);
  } catch (err) {
    return handleRelayFailure(err, res, 'Gagal memuat preview dokumen SKL dari Google Drive.');
  } finally {
    abortTracker.cleanup();
  }
}

export async function archiveSklPdf(req, res) {
  const { scriptUrl, isPrivateEnvUrl } = await resolveSklScriptTarget();
  const abortTracker = createRelayAbortTracker(res);

  try {
    const parsed = await callSklUpstream({
      scriptUrl,
      isPrivateEnvUrl,
      postPayload: {
        action: 'archivePdf',
        rowNumber: req.body.rowNumber,
        ...(req.body.nim ? { nim: req.body.nim } : {}),
        base64Pdf: req.body.base64Pdf
      },
      maxBytes: MAX_WRITE_RESPONSE_BYTES,
      timeoutMs: 30000,
      signal: abortTracker.signal
    });

    if (!parsed || typeof parsed !== 'object' || typeof parsed.success !== 'boolean') {
      return res.status(503).json({
        ok: false,
        code: 'APPS_SCRIPT_NOT_DEPLOYED',
        error: { message: 'Endpoint JSON Apps Script SKL belum aktif. Silakan deploy versi terbaru Code.gs.' }
      });
    }

    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        code: 'ARCHIVE_FAILED',
        error: { message: parsed.message || 'Gagal mengarsipkan PDF SKL ke Google Drive.' }
      });
    }

    return res.json({
      ok: true,
      fileName: typeof parsed.fileName === 'string' ? parsed.fileName.slice(0, 120) : '',
      fileId: typeof parsed.fileId === 'string' ? parsed.fileId.slice(0, 120) : ''
    });
  } catch (err) {
    return handleRelayFailure(err, res, 'Koneksi ke Google Drive terputus saat mengarsipkan PDF SKL.');
  } finally {
    abortTracker.cleanup();
  }
}

export async function getAdminSklAssets(_req, res) {
  const { scriptUrl, isPrivateEnvUrl } = await resolveSklScriptTarget();
  const abortTracker = createRelayAbortTracker(res);

  try {
    const parsed = await callSklUpstream({
      scriptUrl,
      isPrivateEnvUrl,
      postPayload: { action: 'adminAssets' },
      maxBytes: MAX_PREVIEW_RESPONSE_BYTES,
      timeoutMs: 25000,
      signal: abortTracker.signal
    });

    if (!parsed || typeof parsed !== 'object' || typeof parsed.success !== 'boolean') {
      return res.status(503).json({
        ok: false,
        code: 'APPS_SCRIPT_NOT_DEPLOYED',
        needsAppsScriptDeploy: true,
        error: { message: 'Endpoint JSON Apps Script SKL belum aktif. Silakan deploy versi terbaru Code.gs.' }
      });
    }

    if (!parsed.success) {
      return res.status(502).json({
        ok: false,
        code: 'APPS_SCRIPT_ERROR',
        error: { message: parsed.message || 'Gagal memuat aset SKL dari Google Drive.' }
      });
    }

    return res.json({
      ok: true,
      relaySecretConfigured: Boolean(env.appsScriptRelaySecret),
      assets: sanitizePreviewPayload({ assets: parsed.assets }).assets
    });
  } catch (err) {
    return handleRelayFailure(err, res, 'Gagal terhubung ke Apps Script SKL saat memuat aset.');
  } finally {
    abortTracker.cleanup();
  }
}

export async function uploadAdminSklAsset(req, res) {
  const { scriptUrl, isPrivateEnvUrl } = await resolveSklScriptTarget();
  const abortTracker = createRelayAbortTracker(res);

  try {
    const parsed = await callSklUpstream({
      scriptUrl,
      isPrivateEnvUrl,
      postPayload: {
        action: 'adminUploadAsset',
        assetType: req.body.assetType,
        dataUrl: req.body.dataUrl
      },
      maxBytes: MAX_WRITE_RESPONSE_BYTES,
      timeoutMs: 30000,
      signal: abortTracker.signal
    });

    if (!parsed || typeof parsed !== 'object' || typeof parsed.success !== 'boolean') {
      return res.status(503).json({
        ok: false,
        code: 'APPS_SCRIPT_NOT_DEPLOYED',
        error: { message: 'Endpoint JSON Apps Script SKL belum aktif. Silakan deploy versi terbaru Code.gs.' }
      });
    }

    if (!parsed.success) {
      return res.status(400).json({
        ok: false,
        code: 'ASSET_UPLOAD_FAILED',
        error: { message: parsed.message || 'Gagal menyimpan aset gambar SKL.' }
      });
    }

    await invalidateSklCache();
    await recordAdminAction(req, {
      action: 'update',
      entity: 'skl_asset',
      entityId: req.body.assetType,
      detail: { assetType: req.body.assetType }
    });

    const sanitized = sanitizePreviewPayload({
      assets: {
        stampDataUri: req.body.assetType === 'stamp' ? parsed.dataUri : '',
        signatureDataUri: req.body.assetType === 'signature' ? parsed.dataUri : ''
      }
    }).assets;

    return res.json({
      ok: true,
      assetType: req.body.assetType,
      dataUri: req.body.assetType === 'stamp' ? sanitized.stampDataUri : sanitized.signatureDataUri,
      message: 'Aset SKL berhasil disimpan dan disinkronkan ke Google Drive.'
    });
  } catch (err) {
    return handleRelayFailure(err, res, 'Koneksi terputus saat mengunggah aset SKL ke Google Drive.');
  } finally {
    abortTracker.cleanup();
  }
}
