import api from './api';

export const packageService = {
  async listPackages(search = '', config = {}) {
    const params = new URLSearchParams();
    if (search.trim()) params.set('search', search.trim());
    const response = await api.get(`/packages?${params.toString()}`, config);
    return response.data;
  },
  async getPackage(id, config = {}) {
    const response = await api.get(`/packages/${encodeURIComponent(id)}`, config);
    return response.data;
  },
};