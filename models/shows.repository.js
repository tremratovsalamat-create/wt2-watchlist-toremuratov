// The only file that touches data/shows.json. No req/res, no validation.
const fs = require('node:fs/promises');
const path = require('node:path');
const { randomUUID } = require('node:crypto');

// SHOWS_FILE lets tests use a temporary copy of the data.
const dataFile = () => process.env.SHOWS_FILE || path.join(__dirname, '..', 'data', 'shows.json');
let queue = Promise.resolve(); // writes run one after another

async function readAll() {
  try {
    const items = JSON.parse(await fs.readFile(dataFile(), 'utf8'));
    if (!Array.isArray(items)) throw new Error('shows.json must contain an array');
    return items;
  } catch (error) {
    if (error.code === 'ENOENT') return [];
    throw error;
  }
}

async function writeAll(items) {
  const file = dataFile();
  await fs.mkdir(path.dirname(file), { recursive: true });
  const temp = `${file}.tmp`;
  await fs.writeFile(temp, `${JSON.stringify(items, null, 2)}\n`, 'utf8');
  await fs.rename(temp, file); // replace the file in one step
}

function enqueue(action) {
  const result = queue.then(action);
  queue = result.catch(() => {});
  return result;
}

const findAll = () => readAll();

async function findById(id) {
  return (await readAll()).find(item => item.id === id) ?? null;
}

function create(data) {
  return enqueue(async () => {
    const items = await readAll();
    const now = new Date().toISOString();
    const item = { id: randomUUID(), ...data, createdAt: now, updatedAt: now };
    items.push(item);
    await writeAll(items);
    return item;
  });
}

function update(id, data) {
  return enqueue(async () => {
    const items = await readAll();
    const index = items.findIndex(item => item.id === id);
    if (index === -1) return null;
    const item = { ...items[index], ...data, id, createdAt: items[index].createdAt, updatedAt: new Date().toISOString() };
    items[index] = item;
    await writeAll(items);
    return item;
  });
}

function remove(id) {
  return enqueue(async () => {
    const items = await readAll();
    const kept = items.filter(item => item.id !== id);
    if (kept.length === items.length) return false;
    await writeAll(kept);
    return true;
  });
}

module.exports = { findAll, findById, create, update, remove };
