import { getSettingsMap } from '../models/landing.model.js';

export function tryParseJson(rawText) {
  try {
    return JSON.parse(rawText);
  } catch {
    return null;
  }
}

export function createRelayAbortTracker(res) {
  const clientAbortController = new AbortController();
  const onClose = () => {
    if (!res.writableEnded) {
      clientAbortController.abort();
    }
  };
  res.on('close', onClose);
  return {
    signal: clientAbortController.signal,
    cleanup() {
      res.off('close', onClose);
    }
  };
}

export function buildUpstreamSignal(timeoutMs, clientSignal) {
  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  return clientSignal && typeof AbortSignal.any === 'function'
    ? AbortSignal.any([timeoutSignal, clientSignal])
    : timeoutSignal;
}

export async function resolveContactsScriptTarget({ contactField, defaultUrl, hasPrivateEnvUrl }) {
  if (hasPrivateEnvUrl) {
    return { scriptUrl: defaultUrl, isPrivateEnvUrl: true };
  }
  try {
    const settings = await getSettingsMap();
    const rawContacts = settings?.cms_contacts;
    if (rawContacts && typeof rawContacts === 'string') {
      const parsed = tryParseJson(rawContacts);
      const customUrl = typeof parsed?.[contactField] === 'string' ? parsed[contactField].trim() : '';
      if (customUrl.startsWith('https://script.google.com/')) {
        return { scriptUrl: customUrl, isPrivateEnvUrl: false };
      }
    }
  } catch {
    return { scriptUrl: defaultUrl, isPrivateEnvUrl: hasPrivateEnvUrl };
  }
  return { scriptUrl: defaultUrl, isPrivateEnvUrl: hasPrivateEnvUrl };
}
