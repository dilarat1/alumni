const fs = require('fs');
const path = require('path');
const pool = require('./db');

/**
 * Runs all pending SQL migrations in /migrations sequentially.
 * Compatible with both local MySQL 8.0 (Docker) and TiDB Cloud Serverless.
 */
async function runMigrations({ exitOnFinish = true } = {}) {
  console.log('🚀 [Migration] Starting database migration process...');

  try {
    // 0. Ensure target database exists (for fresh cloud clusters like TiDB Cloud)
    if (typeof pool.ensureDatabaseExists === 'function') {
      await pool.ensureDatabaseExists();
    }

    // 1. Create migrations tracking table if not exists
    await pool.query(`
      CREATE TABLE IF NOT EXISTS migrations (
        id INT AUTO_INCREMENT PRIMARY KEY,
        name VARCHAR(255) NOT NULL UNIQUE,
        executed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
      )
    `);

    // 2. Fetch already executed migrations
    const [executedRows] = await pool.query('SELECT name FROM migrations');
    const executedNames = new Set(executedRows.map(r => r.name));

    // 3. Read migration files in /migrations folder
    const migrationsDir = path.join(__dirname, '..', 'migrations');
    if (!fs.existsSync(migrationsDir)) {
      console.log('ℹ️ [Migration] No migrations folder found.');
      return { appliedCount: 0 };
    }

    const files = fs
      .readdirSync(migrationsDir)
      .filter(f => f.endsWith('.sql'))
      .sort();

    let appliedCount = 0;

    for (const file of files) {
      if (executedNames.has(file)) {
        console.log(`⏩ [Migration] Already applied: ${file}`);
        continue;
      }

      console.log(`⏳ [Migration] Applying: ${file}...`);
      const filePath = path.join(migrationsDir, file);
      const sql = fs.readFileSync(filePath, 'utf-8');

      // Remove comment-only lines and split multiple statements safely
      const cleanedSql = sql
        .split(/\r?\n/)
        .filter(line => !line.trim().startsWith('--'))
        .join('\n');

      const statements = cleanedSql
        .split(';')
        .map(s => s.trim())
        .filter(s => s.length > 0);

      for (const statement of statements) {
        try {
          await pool.query(statement);
        } catch (stmtErr) {
          // Handle TiDB Serverless DDL nuances gracefully (e.g. shrinking VARCHAR length or idempotent retries)
          const msg = stmtErr.message || '';
          const isIgnorableCloudDdl =
            stmtErr.errno === 8200 || // TiDB: Unsupported modify column length shrink (enforced in validate.js)
            stmtErr.errno === 1060 || // Duplicate column name on partial retry
            stmtErr.errno === 1826 || // Duplicate foreign key constraint name
            msg.includes('Unsupported modify column');

          if (isIgnorableCloudDdl) {
            console.warn(`⚠️ [Migration] Cloud DDL note in ${file}: ${msg}`);
            continue;
          }
          throw stmtErr;
        }
      }

      // Record migration
      await pool.query('INSERT IGNORE INTO migrations (name) VALUES (?)', [file]);
      console.log(`✅ [Migration] Successfully applied: ${file}`);
      appliedCount++;
    }

    if (appliedCount === 0) {
      console.log('✨ [Migration] Database is already up to date. No new migrations.');
    } else {
      console.log(`🎉 [Migration] Finished! Applied ${appliedCount} migration(s).`);
    }

    if (exitOnFinish) process.exit(0);
    return { appliedCount };
  } catch (error) {
    console.error('❌ [Migration] Migration failed:', error.message);
    if (exitOnFinish) process.exit(1);
    throw error;
  }
}

if (require.main === module) {
  runMigrations({ exitOnFinish: true });
}

module.exports = { runMigrations };
