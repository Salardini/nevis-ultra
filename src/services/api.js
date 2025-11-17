import axios from 'axios';
import { auth } from '../firebase.js';
import { setupApiErrorHandling } from '../utils/errorHandling.jsx';
import monitoringService, { setupApiMonitoring } from '../utils/monitoring.js';

const apiClient = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'http://localhost:8000',
  headers: {
    'Content-Type': 'application/json'
  },
  timeout: 60000
});

apiClient.interceptors.request.use(async (config) => {
  const user = auth?.currentUser;
  if (user?.getIdToken) {
    const token = await user.getIdToken();
    config.headers.Authorization = `Bearer ${token}`;
  } else if (user?.claims) {
    config.headers.Authorization = 'Bearer mock-token';
  }
  monitoringService.trackApiCall('request', config.url || 'unknown');
  return config;
});

setupApiErrorHandling(apiClient);
setupApiMonitoring(apiClient);

const api = {
  async uploadFile(file, onUploadProgress) {
    const formData = new FormData();
    formData.append('file', file);
    const response = await apiClient.post('/api/upload/file', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress
    });
    return response.data;
  },

  async extractText(fileId) {
    const response = await apiClient.post('/api/extract-text', { file_id: fileId });
    return response.data;
  },

  async uploadAudio(file, onUploadProgress) {
    const formData = new FormData();
    formData.append('audio', file);
    const response = await apiClient.post('/api/upload/audio', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
      onUploadProgress
    });
    return response.data;
  },

  async transcribeAudio(audioId) {
    const response = await apiClient.post('/api/transcribe', { audio_id: audioId });
    return response.data;
  },

  async generateNote(payload) {
    const response = await apiClient.post('/api/generate-note', payload);
    return response.data;
  },

  async getAgentTypes() {
    const response = await apiClient.get('/api/agents/types');
    return response.data;
  },

  async getPrompts() {
    const response = await apiClient.get('/api/prompts');
    return response.data;
  },

  async savePrompts(prompts) {
    const response = await apiClient.post('/api/prompts', { prompts });
    return response.data;
  },

  async getStats() {
    const response = await apiClient.get('/api/stats');
    return response.data;
  },

  async getPatientNotes(patientId) {
    const response = await apiClient.get(`/api/patients/${patientId}/notes`);
    return response.data;
  },

  async savePatientNote(patientId, note) {
    const response = await apiClient.post(`/api/patients/${patientId}/notes`, note);
    return response.data;
  },

  async getNoteHistory(noteId) {
    const response = await apiClient.get(`/api/notes/${noteId}/history`);
    return response.data;
  },

  async cleanFinalNote(payload) {
    const response = await apiClient.post('/api/final-note/edit', payload);
    return response.data;
  },

  async exportFinalNote(payload) {
    const response = await apiClient.post('/api/final-note/export', payload);
    return response.data;
  },

  async enhanceNoteSelection(payload) {
    const response = await apiClient.post('/api/final-note/segment', payload);
    return response.data;
  },

  async runService(payload) {
    const response = await apiClient.post('/api/services/execute', payload);
    return response.data;
  },

  async designAgent(payload) {
    const response = await apiClient.post('/api/agents/design', payload);
    return response.data;
  },

  async runMessagePassing(payload) {
    const response = await apiClient.post('/api/agents/message-step', payload);
    return response.data;
  },

  async analyzeWorkflow(payload) {
    const response = await apiClient.post('/api/workflows/analyze', payload);
    return response.data;
  }
};

export default api;
