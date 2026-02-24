const axios = require('axios');
const fs = require('fs');
const path = require('path');

/**
 * Robustly extract text from Atlassian Document Format (ADF)
 */
function extractTextFromADF(adf) {
    if (typeof adf === 'string') return adf;
    if (!adf || !adf.content || !Array.isArray(adf.content)) return '';
    let text = '';
    function traverse(node) {
        if (!node) return;
        if (node.text) text += node.text;
        if (node.content && Array.isArray(node.content)) {
            node.content.forEach(traverse);
        }
        if (['paragraph', 'heading'].includes(node.type)) text += '\n';
        if (['bulletList', 'orderedList'].includes(node.type)) text += '\n';
        if (node.type === 'listItem') text += '• ';
    }
    traverse(adf);
    return text.trim();
}

/**
 * Fetch JIRA ticket with defensive property access
 */
async function fetchJiraTicket(ticketId, { baseUrl, email, apiToken }) {
    if (!baseUrl || !email || !apiToken) {
        throw { status: 400, message: 'JIRA configuration is incomplete. Check Settings.' };
    }

    const auth = Buffer.from(`${email}:${apiToken}`).toString('base64');
    try {
        const response = await axios.get(`${baseUrl}/rest/api/3/issue/${ticketId}`, {
            headers: {
                Authorization: `Basic ${auth}`,
                Accept: 'application/json',
                'X-Atlassian-Token': 'no-check'
            },
            timeout: 30000,
        });

        const data = response.data;
        if (!data || !data.fields) {
            console.error('[JIRA ERROR] API returned no fields:', ticketId, data);
            throw { status: 500, message: `JIRA returned an empty or invalid response for ${ticketId}.` };
        }

        const fields = data.fields;
        const key = data.key || ticketId;

        // Safely extract description
        const description = fields.description ? extractTextFromADF(fields.description) : 'No description provided.';

        // Safely extract acceptance criteria from description
        let acceptanceCriteria = null;
        if (description) {
            const acMatch = description.match(/acceptance criteria[:\s]*([\s\S]*?)(?=\n\n[A-Z]|\n##|$)/i);
            if (acMatch) acceptanceCriteria = acMatch[1].trim();
        }

        return {
            key,
            summary: fields.summary || 'No Summary',
            description,
            priority: fields.priority?.name || 'Medium',
            status: fields.status?.name || 'Unknown',
            assignee: fields.assignee?.displayName || 'Unassigned',
            labels: fields.labels || [],
            acceptanceCriteria,
            attachments: (fields.attachment || []).map(a => ({
                filename: a.filename,
                url: a.content
            })),
            issueType: fields.issuetype?.name || 'Task',
            project: fields.project?.name || 'Unknown Project',
            reporter: fields.reporter?.displayName || 'Unknown Reporter',
        };
    } catch (error) {
        console.error('[JIRA FETCH ERROR]', error.message);
        if (error.response?.status === 401) {
            throw { status: 401, message: 'JIRA authentication failed. Please update your API Token in Settings.' };
        }
        if (error.response?.status === 404) {
            throw { status: 404, message: `Ticket ${ticketId} not found in JIRA.` };
        }
        if (error.code === 'ECONNREFUSED' || error.code === 'ENOTFOUND') {
            throw { status: 503, message: `Cannot reach JIRA at ${baseUrl}. Check your Base URL.` };
        }
        throw {
            status: error.status || 500,
            message: error.message || 'Failed to fetch JIRA ticket. Check backend logs.'
        };
    }
}

module.exports = { fetchJiraTicket };
