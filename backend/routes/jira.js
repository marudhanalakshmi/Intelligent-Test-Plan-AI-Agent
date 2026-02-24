const express = require('express');
const router = express.Router();
const { fetchJiraTicket } = require('../services/jira-client');
const { getDb, saveDb } = require('../db/database');

// Fetch a JIRA ticket
router.post('/fetch', async (req, res) => {
    const { ticketId } = req.body;
    if (!ticketId || !/^[A-Z]+-\d+$/.test(ticketId.trim().toUpperCase())) {
        return res.status(400).json({ error: 'Invalid JIRA ID format. Use e.g. VWO-123' });
    }

    const s = getDb().settings;
    if (!s.jira_base_url || !s.jira_email || !s.jira_api_token) {
        return res.status(400).json({ error: 'JIRA credentials not configured. Please go to Settings first.' });
    }

    try {
        console.log(`[JIRA ROUTE] Fetching ticket: ${ticketId}`);
        const ticket = await fetchJiraTicket(ticketId.trim().toUpperCase(), {
            baseUrl: s.jira_base_url,
            email: s.jira_email,
            apiToken: s.jira_api_token,
        });
        console.log(`[JIRA ROUTE] Fetch success: ${ticket.key}`);

        // Save to recent tickets
        const db = getDb();
        db.recentTickets = db.recentTickets.filter(t => t.ticketId !== ticket.key);
        db.recentTickets.unshift({ ticketId: ticket.key, summary: ticket.summary, accessedAt: new Date().toISOString() });
        db.recentTickets = db.recentTickets.slice(0, 5);
        saveDb(db);

        res.json(ticket);
    } catch (error) {
        res.status(error.status || 500).json({ error: error.message });
    }
});

// Get recent tickets
router.get('/recent', (req, res) => {
    res.json(getDb().recentTickets || []);
});

module.exports = router;
