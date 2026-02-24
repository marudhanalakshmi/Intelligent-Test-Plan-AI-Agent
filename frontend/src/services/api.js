import axios from 'axios';

const api = axios.create({ baseURL: '/api', timeout: 180000 });

api.interceptors.response.use(
    res => res.data,
    err => Promise.reject(err.response?.data || err)
);

export const settingsApi = {
    getAll: () => api.get('/settings'),
    saveJira: data => api.post('/settings/jira', data),
    getJira: () => api.get('/settings/jira'),
    testJira: () => api.post('/settings/jira/test'),
    saveLlm: data => api.post('/settings/llm', data),
    getLlm: () => api.get('/settings/llm'),
    getOllamaModels: () => api.get('/settings/llm/ollama-models'),
};

export const jiraApi = {
    fetchTicket: ticketId => api.post('/jira/fetch', { ticketId }),
    getRecent: () => api.get('/jira/recent'),
};

export const templatesApi = {
    list: () => api.get('/templates'),
    upload: formData => api.post('/templates/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
    }),
    setDefault: id => api.put(`/templates/${id}/default`),
    delete: id => api.delete(`/templates/${id}`),
};

export const testplanApi = {
    generate: data => api.post('/testplan/generate', data),
    getHistory: () => api.get('/testplan/history'),
    getById: id => api.get(`/testplan/${id}`),
    delete: id => api.delete(`/testplan/${id}`),
};

export default api;
