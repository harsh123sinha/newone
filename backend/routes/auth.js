// routes/auth.js - Authentication REST API
const express = require('express');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { getTenantConnection } = require('../db');

const router = express.Router();
const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey123';

/**
 * POST /api/auth/register
 * Register a new user under a specific company
 * Body: { username, email, password, company_id }
 */
router.post('/register', async (req, res) => {
  const { username, email, password, company_id } = req.body;

  if (!username || !email || !password || !company_id) {
    return res.status(400).json({ error: 'All fields required: username, email, password, company_id' });
  }

  try {
    // Get the tenant's DB
    const db = getTenantConnection(company_id);

    // Check if user already exists
    const [existing] = await db.query(
      'SELECT id FROM users WHERE email = ?', [email]
    );
    if (existing.length > 0) {
      return res.status(409).json({ error: 'Email already registered' });
    }

    // Hash password
    const hashedPassword = await bcrypt.hash(password, 10);

    // Insert into tenant DB
    const [result] = await db.query(
      'INSERT INTO users (username, email, password, company_id) VALUES (?, ?, ?, ?)',
      [username, email, hashedPassword, company_id]
    );

    res.status(201).json({
      message: 'User registered successfully',
      userId: result.insertId,
      company_id
    });
  } catch (err) {
    console.error('[Register Error]', err);
    if (err.message.includes('Unknown tenant')) {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Registration failed' });
  }
});

/**
 * POST /api/auth/login
 * Login - fetches user from THEIR company's DB
 * Body: { email, password, company_id }
 * Returns: JWT token
 */
router.post('/login', async (req, res) => {
  const { email, password, company_id } = req.body;

  if (!email || !password || !company_id) {
    return res.status(400).json({ error: 'email, password, and company_id are required' });
  }

  try {
    // Get tenant-specific DB
    const db = getTenantConnection(company_id);

    // Find user in THAT company's DB
    const [rows] = await db.query(
      'SELECT * FROM users WHERE email = ? AND company_id = ?',
      [email, company_id]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    const user = rows[0];

    // Verify password
    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) {
      return res.status(401).json({ error: 'Invalid email or password' });
    }

    // Generate JWT with userId + companyId embedded
    const token = jwt.sign(
      { userId: user.id, companyId: company_id, email: user.email },
      JWT_SECRET,
      { expiresIn: '24h' }
    );

    res.json({
      message: 'Login successful',
      token,
      user: {
        id: user.id,
        username: user.username,
        email: user.email,
        company_id
      }
    });
  } catch (err) {
    console.error('[Login Error]', err);
    if (err.message.includes('Unknown tenant')) {
      return res.status(400).json({ error: err.message });
    }
    res.status(500).json({ error: 'Login failed' });
  }
});

module.exports = router;
