// routes/products.js - Product REST API
const express = require('express');
const multer = require('multer');
const path = require('path');
const fs = require('fs');
const authMiddleware = require('../middleware/auth');

const router = express.Router();

// --- Multer Setup for Image Uploads ---
const uploadDir = path.join(__dirname, '../uploads');
if (!fs.existsSync(uploadDir)) fs.mkdirSync(uploadDir, { recursive: true });

const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadDir),
  filename: (req, file, cb) => {
    const unique = Date.now() + '-' + Math.round(Math.random() * 1e9);
    cb(null, unique + path.extname(file.originalname));
  }
});

const fileFilter = (req, file, cb) => {
  const allowed = /jpeg|jpg|png|gif|webp/;
  const ext = allowed.test(path.extname(file.originalname).toLowerCase());
  const mime = allowed.test(file.mimetype);
  if (ext && mime) cb(null, true);
  else cb(new Error('Only image files are allowed'));
};

const upload = multer({ storage, fileFilter, limits: { fileSize: 5 * 1024 * 1024 } });

// All product routes require authentication
router.use(authMiddleware);

/**
 * GET /api/products
 * Fetch all products for the logged-in user's company (from their DB)
 */
router.get('/', async (req, res) => {
  try {
    const [products] = await req.tenantDb.query(
      'SELECT * FROM products WHERE company_id = ? ORDER BY created_at DESC',
      [req.companyId]
    );
    res.json({ products, company_id: req.companyId });
  } catch (err) {
    console.error('[GET Products Error]', err);
    res.status(500).json({ error: 'Failed to fetch products' });
  }
});

/**
 * POST /api/products
 * Add a new product (name, description, image)
 * Multipart form-data: name, description, image (file)
 */
router.post('/', upload.single('image'), async (req, res) => {
  const { name, description } = req.body;

  if (!name || !description) {
    // Clean up uploaded file if validation fails
    if (req.file) fs.unlinkSync(req.file.path);
    return res.status(400).json({ error: 'name and description are required' });
  }

  const imageUrl = req.file
    ? `/uploads/${req.file.filename}`
    : null;

  try {
    const [result] = await req.tenantDb.query(
      'INSERT INTO products (name, description, image_url, company_id, created_by) VALUES (?, ?, ?, ?, ?)',
      [name, description, imageUrl, req.companyId, req.user.id]
    );

    res.status(201).json({
      message: 'Product added successfully',
      product: {
        id: result.insertId,
        name,
        description,
        image_url: imageUrl,
        company_id: req.companyId
      }
    });
  } catch (err) {
    console.error('[POST Product Error]', err);
    res.status(500).json({ error: 'Failed to add product' });
  }
});

/**
 * GET /api/products/:id
 * Get a single product by ID (must belong to the user's company)
 */
router.get('/:id', async (req, res) => {
  try {
    const [rows] = await req.tenantDb.query(
      'SELECT * FROM products WHERE id = ? AND company_id = ?',
      [req.params.id, req.companyId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Product not found' });
    res.json({ product: rows[0] });
  } catch (err) {
    res.status(500).json({ error: 'Failed to fetch product' });
  }
});

/**
 * DELETE /api/products/:id
 */
router.delete('/:id', async (req, res) => {
  try {
    const [rows] = await req.tenantDb.query(
      'SELECT * FROM products WHERE id = ? AND company_id = ?',
      [req.params.id, req.companyId]
    );
    if (rows.length === 0) return res.status(404).json({ error: 'Product not found' });

    // Delete image file if exists
    if (rows[0].image_url) {
      const filePath = path.join(__dirname, '..', rows[0].image_url);
      if (fs.existsSync(filePath)) fs.unlinkSync(filePath);
    }

    await req.tenantDb.query(
      'DELETE FROM products WHERE id = ? AND company_id = ?',
      [req.params.id, req.companyId]
    );

    res.json({ message: 'Product deleted successfully' });
  } catch (err) {
    res.status(500).json({ error: 'Failed to delete product' });
  }
});

module.exports = router;
