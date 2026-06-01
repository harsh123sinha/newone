// db.js - Multi-tenant DB connection manager
const mysql = require('mysql2/promise');

// Tenant registry: maps company_id -> DB config
const tenantConfigs = {
  company_a: {
    host: 'localhost',
    user: 'root',
    password: '12345678',
    database: 'company_a_db',
    port: 3306
  },
  company_b: {
    host: 'localhost',
    user: 'root',
    password: '12345678',
    database: 'company_b_db',
    port: 3306
  }
};

// Connection pool cache per tenant
const connectionPools = {};

/**
 * Get a DB connection for a specific tenant/company
 * @param {string} companyId - Tenant identifier
 * @returns {Promise<mysql.Pool>}
 */
function getTenantConnection(companyId) {
  if (!tenantConfigs[companyId]) {
    throw new Error(`Unknown tenant: ${companyId}`);
  }

  // Reuse existing pool if available
  if (!connectionPools[companyId]) {
    connectionPools[companyId] = mysql.createPool({
      ...tenantConfigs[companyId],
      waitForConnections: true,
      connectionLimit: 10,
      queueLimit: 0
    });
    console.log(`[DB] Created pool for tenant: ${companyId}`);
  }

  return connectionPools[companyId];
}

module.exports = { getTenantConnection, tenantConfigs };
