import api from './api.js';

export const sklService = {
  async searchStudents(query, { refresh = false } = {}) {
    const params = { q: String(query || '').trim() };
    if (refresh) params.refresh = '1';
    const { data } = await api.get('/skl-komprehensif/search', {
      params,
      timeout: 20000
    });
    return data;
  },

  async getPreview(rowNumber, { refresh = false, nim = '' } = {}) {
    const params = {};
    if (refresh) params.refresh = '1';
    if (nim) params.nim = String(nim).trim();
    const { data } = await api.get(`/skl-komprehensif/preview/${rowNumber}`, {
      params,
      timeout: 30000
    });
    return data;
  },

  async archivePdf({ rowNumber, nim = '', base64Pdf }) {
    const payload = { rowNumber, base64Pdf };
    if (nim) payload.nim = String(nim).trim();
    const { data } = await api.post(
      '/skl-komprehensif/archive',
      payload,
      { timeout: 35000 }
    );
    return data;
  }
};
