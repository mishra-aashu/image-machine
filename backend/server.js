import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import { initDatabase } from './database.js';

dotenv.config();

const app = express();
const PORT = process.env.PORT || 5001;

// Middlewares - Increase json parser limit to support large base64 image strings
app.use(cors());
app.use(express.json({ limit: '50mb' }));
app.use(express.urlencoded({ limit: '50mb', extended: true }));

let db;

// Initialize db and start server
async function startServer() {
  try {
    db = await initDatabase();
    
    app.listen(PORT, () => {
      console.log(`Server running on port ${PORT}`);
    });
  } catch (error) {
    console.error('Failed to start server:', error);
    process.exit(1);
  }
}

// Endpoints

// 1. Get all images
app.get('/api/images', async (req, res) => {
  try {
    const resSet = await db.execute('SELECT * FROM images ORDER BY created_at DESC');
    res.json(resSet.rows);
  } catch (error) {
    console.error('Error fetching images:', error);
    res.status(500).json({ error: 'Failed to fetch images' });
  }
});

// 1.5. View raw image (converts base64 code to actual binary image file)
app.get('/api/images/:id/view', async (req, res) => {
  const { id } = req.params;
  try {
    const resSet = await db.execute({
      sql: 'SELECT * FROM images WHERE id = ?',
      args: [id]
    });

    if (resSet.rows.length === 0) {
      return res.status(404).json({ error: 'Image not found' });
    }

    const image = resSet.rows[0];
    const parts = image.code.split(',');
    if (parts.length < 2) {
      return res.status(500).json({ error: 'Invalid stored image format' });
    }
    
    const base64Data = parts[1];
    const imgBuffer = Buffer.from(base64Data, 'base64');
    
    res.setHeader('Content-Type', image.type);
    res.setHeader('Content-Length', imgBuffer.length);
    res.send(imgBuffer);
  } catch (error) {
    console.error('Error serving image:', error);
    res.status(500).json({ error: 'Failed to serve image' });
  }
});

// 2. Add a new image (expects base64 code string in body)
app.post('/api/images', async (req, res) => {
  const { name, size, type, code } = req.body;

  if (!name || !size || !type || !code) {
    return res.status(400).json({ error: 'Missing required fields: name, size, type, code' });
  }

  try {
    const result = await db.execute({
      sql: 'INSERT INTO images (name, size, type, code) VALUES (?, ?, ?, ?)',
      args: [name, size, type, code]
    });
    
    const newImage = {
      id: result.lastInsertRowid ? Number(result.lastInsertRowid) : null,
      name,
      size,
      type,
      code,
      created_at: new Date().toISOString()
    };

    res.status(201).json(newImage);
  } catch (error) {
    console.error('Error saving image:', error);
    res.status(500).json({ error: 'Failed to save image' });
  }
});

// 3. Delete an image by ID
app.delete('/api/images/:id', async (req, res) => {
  const { id } = req.params;

  try {
    const result = await db.execute({
      sql: 'DELETE FROM images WHERE id = ?',
      args: [id]
    });
    
    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Image not found' });
    }

    res.json({ message: 'Image deleted successfully', id });
  } catch (error) {
    console.error('Error deleting image:', error);
    res.status(500).json({ error: 'Failed to delete image' });
  }
});

// 4. Update image name
app.put('/api/images/:id', async (req, res) => {
  const { id } = req.params;
  const { name } = req.body;

  if (!name) {
    return res.status(400).json({ error: 'Missing name' });
  }

  try {
    const result = await db.execute({
      sql: 'UPDATE images SET name = ? WHERE id = ?',
      args: [name, id]
    });

    if (result.rowsAffected === 0) {
      return res.status(404).json({ error: 'Image not found' });
    }

    res.json({ message: 'Image updated successfully', id, name });
  } catch (error) {
    console.error('Error updating image:', error);
    res.status(500).json({ error: 'Failed to update image' });
  }
});

startServer();
