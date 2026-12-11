const fs = require('node:fs');
const path = require('node:path');
const { DatabaseSync } = require('node:sqlite');
const config = require('../config/config');
const { migrate } = require('./migrations');

let db;

function initDatabase() {
  if (db) return db;
  fs.mkdirSync(path.dirname(config.databasePath), { recursive: true });
  db = new DatabaseSync(config.databasePath);
  db.exec('PRAGMA journal_mode = WAL;');
  db.exec('PRAGMA foreign_keys = ON;');
  migrate(db);
  return db;
}

function getDb() {
  if (!db) initDatabase();
  return db;
}

function closeDatabase() {
  if (!db) return;
  db.close();
  db = null;
}

module.exports = {
  initDatabase,
  getDb,
  closeDatabase,
};
