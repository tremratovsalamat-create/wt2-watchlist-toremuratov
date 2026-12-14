const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

const HISTORY_FILE = path.join(__dirname, '..', 'data', 'history.json');
let writeQueue = Promise.resolve();

async function readHistory() {
  try {
    const text = await fs.readFile(HISTORY_FILE, 'utf8');
    const history = JSON.parse(text);
    if (!Array.isArray(history)) throw new Error('History file must contain an array');
    return history;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

function runInQueue(action) {
  const result = writeQueue.then(action);
  writeQueue = result.catch(() => {});
  return result;
}

function appendHistory(input, result) {
  return runInQueue(async () => {
    const history = await readHistory();
    history.push({
      id: randomUUID(),
      input,
      result,
      createdAt: new Date().toISOString()
    });
    await fs.mkdir(path.dirname(HISTORY_FILE), { recursive: true });
    await fs.writeFile(HISTORY_FILE, `${JSON.stringify(history, null, 2)}\n`, 'utf8');
  });
}

function clearHistory() {
  return runInQueue(async () => {
    await fs.mkdir(path.dirname(HISTORY_FILE), { recursive: true });
    await fs.writeFile(HISTORY_FILE, '[]\n', 'utf8');
  });
}

module.exports = { readHistory, appendHistory, clearHistory };
