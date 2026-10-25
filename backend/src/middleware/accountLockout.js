const db = require('../config/database');
const { logSecurityEvent, SecurityEventTypes, getClientIp } = require('./securityLogger');

// Initialize failed login attempts table
const initializeLockoutTable = async () => {
  try {
    const createTableQuery = `
      CREATE TABLE IF NOT EXISTS failed_login_attempts (
        id INT AUTO_INCREMENT PRIMARY KEY,
        email VARCHAR(255) NOT NULL,
        ip_address VARCHAR(45) NOT NULL,
        attempt_count INT DEFAULT 1,
        locked_until TIMESTAMP NULL,
        created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
        updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
        UNIQUE KEY idx_email_ip (email, ip_address),
        INDEX idx_email (email),
        INDEX idx_ip_address (ip_address),
        INDEX idx_locked_until (locked_until)
      ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
    `;
    await db.query(createTableQuery);
    console.log('✅ Failed login attempts table initialized');
  } catch (error) {
    console.error('⚠️ Failed to initialize failed login attempts table:', error.message);
  }
};

initializeLockoutTable();

// Check if account is locked
const isAccountLocked = async (email, ipAddress) => {
  try {
    const [rows] = await db.query(
      'SELECT locked_until FROM failed_login_attempts WHERE email = ? AND ip_address = ?',
      [email, ipAddress]
    );

    if (rows.length === 0) return false;

    const lockedUntil = rows[0].locked_until;
    if (!lockedUntil) return false;

    // Check if lock has expired
    if (new Date(lockedUntil) < new Date()) {
      // Reset attempts if lock has expired
      await db.query(
        'UPDATE failed_login_attempts SET attempt_count = 0, locked_until = NULL WHERE email = ? AND ip_address = ?',
        [email, ipAddress]
      );
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error checking account lock status:', error);
    return false;
  }
};

// Record failed login attempt
const recordFailedAttempt = async (email, ipAddress) => {
  try {
    const [rows] = await db.query(
      'SELECT attempt_count FROM failed_login_attempts WHERE email = ? AND ip_address = ?',
      [email, ipAddress]
    );

    if (rows.length === 0) {
      // First failed attempt
      await db.query(
        'INSERT INTO failed_login_attempts (email, ip_address, attempt_count) VALUES (?, ?, 1)',
        [email, ipAddress]
      );
    } else {
      // Increment attempt count
      const newCount = rows[0].attempt_count + 1;
      
      // Lock account after 5 failed attempts
      if (newCount >= 5) {
        const lockedUntil = new Date(Date.now() + 15 * 60 * 1000); // Lock for 15 minutes
        await db.query(
          'UPDATE failed_login_attempts SET attempt_count = ?, locked_until = ? WHERE email = ? AND ip_address = ?',
          [newCount, lockedUntil, email, ipAddress]
        );

        await logSecurityEvent(SecurityEventTypes.ACCOUNT_LOCKED, {
          userEmail: email,
          ipAddress: ipAddress,
          severity: 'high',
          additionalData: { lockedUntil: lockedUntil.toISOString() }
        });
      } else {
        await db.query(
          'UPDATE failed_login_attempts SET attempt_count = ? WHERE email = ? AND ip_address = ?',
          [newCount, email, ipAddress]
        );
      }
    }
  } catch (error) {
    console.error('Error recording failed attempt:', error);
  }
};

// Reset failed attempts on successful login
const resetFailedAttempts = async (email, ipAddress) => {
  try {
    await db.query(
      'DELETE FROM failed_login_attempts WHERE email = ? AND ip_address = ?',
      [email, ipAddress]
    );
  } catch (error) {
    console.error('Error resetting failed attempts:', error);
  }
};

// Account lockout middleware
const accountLockoutMiddleware = async (req, res, next) => {
  const { email } = req.body;
  const ipAddress = getClientIp(req);

  if (!email) {
    return next();
  }

  const locked = await isAccountLocked(email, ipAddress);
  if (locked) {
    await logSecurityEvent(SecurityEventTypes.AUTH_FAILED, {
      userEmail: email,
      ipAddress: ipAddress,
      endpoint: req.path,
      severity: 'medium',
      additionalData: { reason: 'Account locked due to too many failed attempts' }
    });
    return res.status(423).json({ 
      error: 'Account locked due to too many failed login attempts. Please try again in 15 minutes.' 
    });
  }

  next();
};

module.exports = {
  isAccountLocked,
  recordFailedAttempt,
  resetFailedAttempts,
  accountLockoutMiddleware
};
