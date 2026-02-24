const pdfParse = require('pdf-parse');
const fs = require('fs');

async function parsePdf(filePath) {
    const buffer = fs.readFileSync(filePath);
    const data = await pdfParse(buffer);
    const text = data.text;

    const lines = text.split('\n').map(l => l.trim()).filter(Boolean);
    const sectionKeywords = [
        'objective', 'scope', 'inclusion', 'exclusion', 'environment',
        'defect', 'strategy', 'schedule', 'deliverable', 'entry', 'exit',
        'tools', 'risk', 'approval', 'test', 'phase', 'criteria', 'overview'
    ];

    const sections = lines.filter(line => {
        const lower = line.toLowerCase();
        return (
            line.length > 2 &&
            line.length < 80 &&
            sectionKeywords.some(kw => lower.includes(kw))
        );
    }).slice(0, 25);

    return { text: text.substring(0, 8000), sections };
}

module.exports = { parsePdf };
