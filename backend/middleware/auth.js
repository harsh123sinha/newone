// middleware/auth.js - Authorization middleware
const jwt = require('jsonwebtoken');
const { getTenantConnection } = require('../db');

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretkey123';

/**
 * Authorization Middleware
 * 1. Extracts JWT from Authorization header
 * 2. Decodes company_id from token
 * 3. Validates user exists in THAT tenant's database
 * 4. Attaches user + db connection to req
 */
async function authMiddleware(req, res, next) {
  try {
    // 1. Get token from header
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'No token provided' });
    }

    const token = authHeader.split(' ')[1];

    // 2. Verify and decode token
    let decoded;
    try {
      decoded = jwt.verify(token, JWT_SECRET);
    } catch (err) {
      return res.status(401).json({ error: 'Invalid or expired token' });
    }

    const { userId, companyId } = decoded;

    // 3. Get tenant-specific DB connection
    let db;
    try {
      db = getTenantConnection(companyId);
    } catch (err) {
      return res.status(401).json({ error: `Unknown company: ${companyId}` });
    }

    // 4. Validate user exists in THAT tenant's DB
    const [rows] = await db.query(
      'SELECT id, username, email, company_id FROM users WHERE id = ? AND company_id = ?',
      [userId, companyId]
    );

    if (rows.length === 0) {
      return res.status(401).json({ error: 'User not found in tenant database' });
    }

    // 5. Attach user info and tenant DB to request
    req.user = rows[0];
    req.companyId = companyId;
    req.tenantDb = db;

    next();
  } catch (error) {
    console.error('[Auth Middleware Error]', error);
    res.status(500).json({ error: 'Authentication error' });
  }
}

module.exports = authMiddleware;
