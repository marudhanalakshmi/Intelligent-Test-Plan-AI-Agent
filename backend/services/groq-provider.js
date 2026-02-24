const Groq = require('groq-sdk');

async function generateWithGroq({ apiKey, model, systemPrompt, userPrompt, temperature = 0.3 }) {
    const groq = new Groq({ apiKey });
    let attempt = 0;
    while (attempt < 3) {
        try {
            const completion = await groq.chat.completions.create({
                messages: [
                    { role: 'system', content: systemPrompt },
                    { role: 'user', content: userPrompt },
                ],
                model,
                temperature,
                max_tokens: 4096,
            });
            return completion.choices[0]?.message?.content || '';
        } catch (err) {
            attempt++;
            if (attempt >= 3) throw new Error(`Groq API failed after 3 attempts: ${err.message}`);
            await new Promise(r => setTimeout(r, 1000 * Math.pow(2, attempt)));
        }
    }
}

async function listGroqModels(apiKey) {
    try {
        const groq = new Groq({ apiKey });
        const result = await groq.models.list();
        return (result.data || []).map(m => m.id).filter(id => id.includes('llama') || id.includes('mixtral') || id.includes('gemma'));
    } catch {
        return ['llama-3.3-70b-versatile', 'llama-3.1-8b-instant', 'mixtral-8x7b-32768'];
    }
}

module.exports = { generateWithGroq, listGroqModels };
