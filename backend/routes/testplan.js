const express = require('express');
const router = express.Router();
const { v4: uuidv4 } = require('uuid');
const { getDb, saveDb } = require('../db/database');
const { generateWithGroq } = require('../services/groq-provider');
const { generateWithOllama } = require('../services/ollama-provider');

const DEFAULT_TEMPLATE = `Test Plan Template
Objective
Scope
Test Environments
Defect Reporting Procedure
Test Strategy
Test Schedule
Test Deliverables
Entry and Exit Criteria
Tools
Risks and Mitigations
Approvals`;

// Generate test plan
router.post('/generate', async (req, res) => {
    const { ticketData, templateId, provider: reqProvider } = req.body;
    if (!ticketData) return res.status(400).json({ error: 'ticketData is required' });

    const db = getDb();
    const s = db.settings;
    const provider = reqProvider || s.llm_provider || 'groq';
    const temperature = parseFloat(s.llm_temperature || '0.3');

    // Get template text
    let templateText = DEFAULT_TEMPLATE;
    if (templateId) {
        const tpl = db.templates.find(t => t.id === templateId);
        if (tpl?.extractedText) templateText = tpl.extractedText;
    } else {
        const defaultTpl = db.templates.find(t => t.isDefault);
        if (defaultTpl?.extractedText) templateText = defaultTpl.extractedText;
    }

    const systemPrompt = `You are a senior QA Engineer. Generate a comprehensive, professional test plan in Markdown format based on the provided JIRA ticket details.
Follow the structure of the template below. Be specific, detailed, and practical.
Include: test objectives, scope, test scenarios, test cases mapping to acceptance criteria, environments, risk assessment, and tools.
Return ONLY clean Markdown content starting with a # heading.`;

    const userPrompt = `JIRA Ticket Details:
- Key: ${ticketData.key}
- Summary: ${ticketData.summary}
- Description: ${ticketData.description || 'Not provided'}
- Priority: ${ticketData.priority}
- Status: ${ticketData.status}
- Issue Type: ${ticketData.issueType || 'Story'}
- Labels: ${(ticketData.labels || []).join(', ') || 'None'}
- Acceptance Criteria: ${ticketData.acceptanceCriteria || 'Not explicitly specified - derive from description'}

Template Structure to Follow:
${templateText.substring(0, 3000)}

Generate a complete, detailed and professional test plan in Markdown following the template structure above. Include specific test cases with steps and expected results.`;

    try {
        let content;
        let model;

        if (provider === 'groq') {
            const apiKey = s.groq_api_key;
            model = s.groq_model || 'llama-3.3-70b-versatile';
            if (!apiKey) return res.status(400).json({ error: 'Groq API key not configured. Go to Settings.' });
            content = await generateWithGroq({ apiKey, model, systemPrompt, userPrompt, temperature });
        } else {
            const baseUrl = s.ollama_base_url || 'http://localhost:11434';
            model = s.ollama_model || 'llama3';
            content = await generateWithOllama({ baseUrl, model, systemPrompt, userPrompt, temperature });
        }

        const id = uuidv4();
        db.testPlans.unshift({
            id,
            ticketId: ticketData.key,
            ticketSummary: ticketData.summary,
            templateId: templateId || null,
            provider,
            model,
            content,
            ticketData,
            createdAt: new Date().toISOString(),
        });
        db.testPlans = db.testPlans.slice(0, 50); // Keep last 50
        saveDb(db);

        res.json({ id, content, provider, model, ticketId: ticketData.key });
    } catch (error) {
        console.error('Generation error:', error);
        res.status(500).json({ error: error.message || 'Failed to generate test plan' });
    }
});

// Get history
router.get('/history', (req, res) => {
    const plans = getDb().testPlans.map(p => ({
        id: p.id,
        ticketId: p.ticketId,
        ticketSummary: p.ticketSummary,
        provider: p.provider,
        model: p.model,
        createdAt: p.createdAt,
        preview: p.content?.substring(0, 200) || '',
    }));
    res.json(plans);
});

// Get specific plan
router.get('/:id', (req, res) => {
    const plan = getDb().testPlans.find(p => p.id === req.params.id);
    if (!plan) return res.status(404).json({ error: 'Test plan not found' });
    res.json(plan);
});

// Delete plan
router.delete('/:id', (req, res) => {
    const db = getDb();
    db.testPlans = db.testPlans.filter(p => p.id !== req.params.id);
    saveDb(db);
    res.json({ success: true });
});

module.exports = router;
