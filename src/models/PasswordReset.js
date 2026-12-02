const pool = require('../db');

/**
 * PasswordReset Model
 * Stores secure single-use password reset tokens linked to users(id).
 */
class PasswordResetModel {
  async create({ user_id, email, token, expires_at }) {
    const [result] = await pool.query(
      'INSERT INTO password_resets (user_id, email, token, expires_at) VALUES (?, ?, ?, ?)',
      [user_id, email, token, expires_at]
    );
    const [rows] = await pool.query('SELECT * FROM password_resets WHERE id = ?', [result.insertId]);
    return rows[0];
  }

  async findValidByToken(token) {
    const [rows] = await pool.query(
      'SELECT * FROM password_resets WHERE token = ? AND used = 0 AND expires_at > NOW() LIMIT 1',
      [token]
    );
    return rows.length > 0 ? rows[0] : null;
  }

  async markUsed(id) {
    await pool.query('UPDATE password_resets SET used = 1 WHERE id = ?', [id]);
  }
}

module.exports = new PasswordResetModel();
