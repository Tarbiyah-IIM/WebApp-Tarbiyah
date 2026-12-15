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

  async getPreview(rowNumber, { refresh = false } = {}) {
    const { data } = await api.get(`/skl-komprehensif/preview/${rowNumber}`, {
      params: refresh ? { refresh: '1' } : {},
      timeout: 30000
    });
    return data;
  },

  async archivePdf({ rowNumber, base64Pdf }) {
    const { data } = await api.post(
      '/skl-komprehensif/archive',
      { rowNumber, base64Pdf },
      { timeout: 35000 }
    );
    return data;
  }
};
