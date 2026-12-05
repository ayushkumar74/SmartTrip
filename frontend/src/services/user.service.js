import api from './api';

export const userService = {
  getPreferences: async () => {
    const response = await api.get('/users/preferences');
    return response.data;
  },

  updatePreferences: async (preferences) => {
    const response = await api.patch('/users/preferences', preferences);
    return response.data;
  },

  getProfileOverview: async () => {
    const response = await api.get('/users/profile');
    return response.data;
  },

  updateProfile: async (data) => {
    const response = await api.patch('/users/profile', data);
    return response.data;
  },

  requestEmailChangeOtp: async (newEmail) => {
    const response = await api.post('/users/email/request-otp', { newEmail });
    return response.data;
  },

  verifyEmailChangeOtp: async (newEmail, otp) => {
    const response = await api.post('/users/email/verify-otp', { newEmail, otp });
    return response.data;
  },
};
