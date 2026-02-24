const express = require('express');
const router = express.Router();
const { getDb, saveDb } = require('../db/database');

// GET all settings (masks secrets)
router.get('/', (req, res) => {
    const db = getDb();
    const s = db.settings;
    res.json({
        jira: {
            baseUrl: s.jira_base_url || '',
            email: s.jira_email || '',
            hasToken: !!s.jira_api_token,
        },
        llm: {
            provider: s.llm_provider || 'groq',
            groqModel: s.groq_model || 'llama-3.3-70b-versatile',
            hasGroqKey: !!s.groq_api_key,
            ollamaBaseUrl: s.ollama_base_url || 'http://localhost:11434',
            ollamaModel: s.ollama_model || 'llama3',
            temperature: parseFloat(s.llm_temperature || '0.3'),
        }
    });
});

// Save JIRA settings
router.post('/jira', (req, res) => {
    const { baseUrl, email, apiToken } = req.body;
    if (!baseUrl || !email) {
        return res.status(400).json({ error: 'baseUrl and email are required' });
    }
    const db = getDb();
    db.settings.jira_base_url = baseUrl.replace(/\/$/, '');
    db.settings.jira_email = email;
    if (apiToken && apiToken !== '***configured***') {
        db.settings.jira_api_token = apiToken;
    }
    saveDb(db);
    res.json({ success: true, message: 'JIRA settings saved' });
});

// GET JIRA settings
router.get('/jira', (req, res) => {
    const s = getDb().settings;
    res.json({
        baseUrl: s.jira_base_url || '',
        email: s.jira_email || '',
        hasToken: !!s.jira_api_token,
    });
});

// Test JIRA connection
router.post('/jira/test', async (req, res) => {
    const axios = require('axios');
    const s = getDb().settings;
    const baseUrl = s.jira_base_url;
    const email = s.jira_email;
    const apiToken = s.jira_api_token;
    if (!baseUrl || !email || !apiToken) {
        return res.status(400).json({ success: false, error: 'JIRA credentials not configured' });
    }
    try {
        const auth = Buffer.from(`${email}:${apiToken}`).toString('base64');
        const response = await axios.get(`${baseUrl}/rest/api/3/myself`, {
            headers: { Authorization: `Basic ${auth}`, Accept: 'application/json' },
            timeout: 10000,
        });
        res.json({ success: true, displayName: response.data.displayName, email: response.data.emailAddress });
    } catch (err) {
        res.json({ success: false, error: err.response?.status === 401 ? 'Invalid credentials' : err.message });
    }
});

// Save LLM settings
router.post('/llm', (req, res) => {
    const { provider, groqApiKey, groqModel, ollamaBaseUrl, ollamaModel, temperature } = req.body;
    const db = getDb();
    if (provider) db.settings.llm_provider = provider;
    if (groqApiKey && groqApiKey !== '***configured***') db.settings.groq_api_key = groqApiKey;
    if (groqModel) db.settings.groq_model = groqModel;
    if (ollamaBaseUrl) db.settings.ollama_base_url = ollamaBaseUrl;
    if (ollamaModel) db.settings.ollama_model = ollamaModel;
    if (temperature !== undefined) db.settings.llm_temperature = String(temperature);
    saveDb(db);
    res.json({ success: true, message: 'LLM settings saved' });
});

// GET LLM settings
router.get('/llm', (req, res) => {
    const s = getDb().settings;
    res.json({
        provider: s.llm_provider || 'groq',
        groqModel: s.groq_model || 'llama-3.3-70b-versatile',
        hasGroqKey: !!s.groq_api_key,
        ollamaBaseUrl: s.ollama_base_url || 'http://localhost:11434',
        ollamaModel: s.ollama_model || 'llama3',
        temperature: parseFloat(s.llm_temperature || '0.3'),
    });
});

// List Ollama models
router.get('/llm/ollama-models', async (req, res) => {
    const { listOllamaModels } = require('../services/ollama-provider');
    const s = getDb().settings;
    const models = await listOllamaModels(s.ollama_base_url);
    res.json({ models });
});

module.exports = router;
