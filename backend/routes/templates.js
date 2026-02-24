const express = require('express');
const router = express.Router();
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { parsePdf } = require('../services/pdf-parser');
const { getDb, saveDb } = require('../db/database');

const uploadDir = path.join(__dirname, '../uploads/templates');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
    destination: uploadDir,
    filename: (req, file, cb) => cb(null, `${uuidv4()}-${file.originalname}`),
});

const upload = multer({
    storage,
    limits: { fileSize: 5 * 1024 * 1024 },
    fileFilter: (req, file, cb) => {
        if (file.mimetype !== 'application/pdf') return cb(new Error('Only PDF files are allowed'));
        cb(null, true);
    },
});

// Upload template
router.post('/upload', upload.single('template'), async (req, res) => {
    if (!req.file) return res.status(400).json({ error: 'No file uploaded' });
    try {
        const { text, sections } = await parsePdf(req.file.path);
        const db = getDb();
        const id = uuidv4();
        db.templates.push({
            id,
            name: req.file.originalname,
            filename: req.file.filename,
            extractedText: text,
            sections,
            isDefault: db.templates.length === 0,
            uploadedAt: new Date().toISOString(),
        });
        saveDb(db);
        res.json({ id, name: req.file.originalname, sections, success: true });
    } catch (err) {
        res.status(500).json({ error: 'Failed to parse PDF: ' + err.message });
    }
});

// List templates
router.get('/', (req, res) => {
    const db = getDb();
    res.json(db.templates.map(t => ({
        id: t.id,
        name: t.name,
        sections: t.sections || [],
        isDefault: t.isDefault,
        uploadedAt: t.uploadedAt,
    })));
});

// Set default
router.put('/:id/default', (req, res) => {
    const db = getDb();
    db.templates.forEach(t => { t.isDefault = t.id === req.params.id; });
    saveDb(db);
    res.json({ success: true });
});

// Delete template
router.delete('/:id', (req, res) => {
    const db = getDb();
    const tpl = db.templates.find(t => t.id === req.params.id);
    if (tpl) {
        const filePath = path.join(__dirname, '../uploads/templates', tpl.filename);
        if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }
    db.templates = db.templates.filter(t => t.id !== req.params.id);
    saveDb(db);
    res.json({ success: true });
});

module.exports = router;
