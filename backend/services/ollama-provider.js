const axios = require('axios');

async function generateWithOllama({ baseUrl, model, systemPrompt, userPrompt, temperature = 0.3 }) {
    const url = (baseUrl || 'http://localhost:11434').replace(/\/$/, '');
    let attempt = 0;
    while (attempt < 3) {
        try {
            const { data } = await axios.post(`${url}/api/chat`, {
                model,
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                stream: false,
                options: { temperature },
            }, { timeout: 120000 });
            return data?.message?.content || '';
        } catch (err) {
            attempt++;
            if (attempt >= 3) {
                if (err.code === 'ECONNREFUSED') throw new Error('Ollama is not running. Start Ollama and try again.');
                throw new Error(`Ollama error after 3 attempts: ${err.message}`);
            }
            await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt)));
        }
    }
}

async function listOllamaModels(baseUrl = 'http://localhost:11434') {
    try {
        const { data } = await axios.get(`${baseUrl.replace(/\/$/, '')}/api/tags`, { timeout: 5000 });
        return (data?.models || []).map(m => m.name);
    } catch {
        return [];
    }
}

module.exports = { generateWithOllama, listOllamaModels };
