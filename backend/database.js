import { createClient } from '@libsql/client';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export async function initDatabase() {
  const url = process.env.TURSO_DATABASE_URL || `file:${path.join(__dirname, 'database.db')}`;
  const authToken = process.env.TURSO_AUTH_TOKEN || '';

  console.log('Connecting to LibSQL/Turso DB at:', url);

  const client = createClient({
    url,
    authToken,
  });

  // Create table for storing images in code form if it doesn't exist
  // We save: id, name, size, type, code (Base64 string), created_at
  await client.execute(`
    CREATE TABLE IF NOT EXISTS images (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      size INTEGER NOT NULL,
      type TEXT NOT NULL,
      code TEXT NOT NULL,
      created_at DATETIME DEFAULT CURRENT_TIMESTAMP
    )
  `);

  console.log('LibSQL database connection established & table schema verified.');
  return client;
}
