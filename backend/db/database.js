const fs = require('fs');
const path = require('path');

const DB_PATH = path.join(__dirname, '../data/db.json');

const DEFAULT_DB = {
    settings: {},
    templates: [],
    testPlans: [],
    recentTickets: []
};

function initializeDatabase() {
    if (!fs.existsSync(DB_PATH)) {
        fs.writeFileSync(DB_PATH, JSON.stringify(DEFAULT_DB, null, 2));
        console.log('✅ Database initialized at', DB_PATH);
    }
}

function getDb() {
    if (!fs.existsSync(DB_PATH)) initializeDatabase();
    return JSON.parse(fs.readFileSync(DB_PATH, 'utf8'));
}

function saveDb(data) {
    fs.writeFileSync(DB_PATH, JSON.stringify(data, null, 2));
}

module.exports = { initializeDatabase, getDb, saveDb };
