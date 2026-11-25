const pool = require('../db');

/**
 * User Model
 * Connected to MySQL Database (via db connection pool).
 * Implements full asynchronous CRUD operations, authentication lookup, and RBAC role management.
 */
class UserModel {
  // READ (All)
  async getAll() {
    const [rows] = await pool.query('SELECT id, username, email, phone, role, created_at FROM users ORDER BY id');
    return rows;
  }

  // READ (One by ID)
  async getById(id) {
    const [rows] = await pool.query('SELECT id, username, email, phone, role, created_at FROM users WHERE id = ?', [id]);
    return rows.length > 0 ? rows[0] : null;
  }

  // AUTH LOOKUP: Find user by username or email (includes password hash & role)
  async findByUsernameOrEmail(identifier) {
    const [rows] = await pool.query(
      'SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1',
      [identifier, identifier]
    );
    return rows.length > 0 ? rows[0] : null;
  }

  // RELATION: 1-to-Many (User hasMany JobPostings - /api/users/:id/jobs)
  async getJobs(userId) {
    const [rows] = await pool.query(
      'SELECT * FROM job_postings WHERE user_id = ? ORDER BY created_at DESC',
      [userId]
    );
    return rows;
  }

  // RELATION: User's submitted applications (matched by user email or applicant name)
  async getApplicationsByUser(user) {
    if (!user) return [];
    const [rows] = await pool.query(
      `SELECT a.*, j.title AS job_title, j.company AS job_company, j.location AS job_location, j.type AS job_type
       FROM applications a
       JOIN job_postings j ON a.job_posting_id = j.id
       WHERE a.applicant_email = ? OR a.applicant_name = ?
       ORDER BY a.created_at DESC`,
      [user.email, user.username]
    );
    return rows;
  }

  // CREATE
  async create(userData) {
    const { username, email, password, phone, role } = userData;
    const validRoles = ['admin', 'user', 'alumni', 'employer'];
    const assignedRole = validRoles.includes(role) ? role : 'user';
    const [result] = await pool.query(
      'INSERT INTO users (username, email, password, phone, role) VALUES (?, ?, ?, ?, ?)',
      [username, email, password || 'password123', phone || null, assignedRole]
    );
    return this.getById(result.insertId);
  }

  // UPDATE (Full - PUT)
  async update(id, userData) {
    const { username, email, password, phone, role } = userData;
    const existing = await this.getById(id);
    if (!existing) return null;

    if (password) {
      await pool.query(
        'UPDATE users SET username = ?, email = ?, password = ?, phone = ?, role = ? WHERE id = ?',
        [username, email, password, phone || null, role || existing.role || 'user', id]
      );
    } else {
      await pool.query(
        'UPDATE users SET username = ?, email = ?, phone = ?, role = ? WHERE id = ?',
        [username, email, phone || null, role || existing.role || 'user', id]
      );
    }
    return this.getById(id);
  }

  // PATCH (Partial update)
  async patch(id, partialData) {
    const allowed = ['username', 'email', 'password', 'phone', 'role'];
    const updates = [];
    const values = [];

    for (const field of allowed) {
      if (partialData[field] !== undefined) {
        updates.push(`${field} = ?`);
        values.push(partialData[field]);
      }
    }

    if (updates.length === 0) return this.getById(id);

    values.push(id);
    const sql = `UPDATE users SET ${updates.join(', ')} WHERE id = ?`;
    const [result] = await pool.query(sql, values);
    if (result.affectedRows === 0) return null;
    return this.getById(id);
  }

  // DELETE
  async delete(id) {
    const [result] = await pool.query('DELETE FROM users WHERE id = ?', [id]);
    return result.affectedRows > 0;
  }
}

module.exports = new UserModel();
