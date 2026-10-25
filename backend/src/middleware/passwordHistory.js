const db = require('../config/database');

// Initialize password history table
const initializePasswordHistoryTable = async () => {
  try {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS password_history (
        id INT AUTO_INCREMENT PRIMARY KEY,
        user_id INT NOT NULL,
        password_hash VARCHAR(255) NOT NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        INDEX idx_user_id (user_id),
        INDEX idx_created_at (created_at)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    await db.query(createTableQuery);
    console.log('✅ Password history table initialized');
  } catch (error) {
    console.error('⚠️ Failed to initialize password history table:', error.message);
  }
};

initializePasswordHistoryTable();

// Check if password has been used before
const isPasswordReused = async (userId, passwordHash) => {
  try {
    const [rows] = await db.query(
      'SELECT COUNT(*) as count FROM password_history WHERE user_id = ? AND password_hash = ? ORDER BY created_at DESC LIMIT 5',
      [userId, passwordHash]
    );
    return rows[0].count > 0;
  } catch (error) {
    console.error('Error checking password history:', error);
    return false;
  }
};

// Add password to history
const addToPasswordHistory = async (userId, passwordHash) => {
  try {
    await db.query(
      'INSERT INTO password_history (user_id, password_hash) VALUES (?, ?)',
      [userId, passwordHash]
    );
  } catch (error) {
    console.error('Error adding to password history:', error);
  }
};

// Clean old password history (keep only last 5)
const cleanOldPasswordHistory = async (userId) => {
  try {
    await db.query(
      `DELETE FROM password_history 
       WHERE user_id = ? 
       AND id NOT IN (
         SELECT id FROM password_history 
         WHERE user_id = ? 
         ORDER BY created_at DESC 
         LIMIT 5
       )`,
      [userId, userId]
    );
  } catch (error) {
    console.error('Error cleaning old password history:', error);
  }
};

module.exports = {
  isPasswordReused,
  addToPasswordHistory,
  cleanOldPasswordHistory
};
