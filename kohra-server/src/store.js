const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'data', 'hazards.json');

/**
 * Lightweight persistent hazard store (maps cleanly to DynamoDB `kohra-hazards` table).
 * NO fake users — users[] contains strictly real connected/registered app users.
 */
function ensureDataDir() {
  const dir = path.dirname(DATA_FILE);
  if (!fs.existsSync(dir)) {
    fs.mkdirSync(dir, { recursive: true });
  }
}

function loadHazards() {
  try {
    ensureDataDir();
    if (!fs.existsSync(DATA_FILE)) return [];
    const raw = fs.readFileSync(DATA_FILE, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveHazards(hazards) {
  try {
    ensureDataDir();
    fs.writeFileSync(DATA_FILE, JSON.stringify(hazards.slice(0, 100), null, 2));
  } catch {
    // non-fatal
  }
}

module.exports = { loadHazards, saveHazards };
