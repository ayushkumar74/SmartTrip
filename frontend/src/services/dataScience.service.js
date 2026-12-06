import api from './api';

export const dataScienceService = {
  async getRecommendationHealth() {
    const response = await api.get('/data-science/recommend/health');
    return response.data?.data || response.data;
  },

  async getRecommendations(payload) {
    const response = await api.post('/data-science/recommend', payload);
    return response.data?.data || response.data;
  },
};
