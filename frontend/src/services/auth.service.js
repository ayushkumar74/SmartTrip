import api from './api';

export const authService = {
  async register(userData) {
    const response = await api.post('/auth/register', userData);
    return response.data;
  },

  async login(credentials) {
    const response = await api.post('/auth/login', credentials);
    return response.data;
  },

  async googleLogin(token) {
    const response = await api.post('/auth/google', { token });
    return response.data;
  },

  async requestOtp(identifier, purpose = 'LOGIN') {
    const response = await api.post('/auth/otp/request', { identifier, purpose });
    return response.data;
  },

  async verifyOtp(identifier, otp, purpose = 'LOGIN') {
    const response = await api.post('/auth/otp/verify', { identifier, otp, purpose });
    return response.data;
  },

  async logout() {
    const response = await api.post('/auth/logout');
    return response.data;
  },

  async getCurrentUser() {
    const response = await api.get('/auth/me');
    return response.data;
  },

  async completeProfile(profileData) {
    const response = await api.post('/auth/complete-profile', profileData);
    return response.data;
  },
};
