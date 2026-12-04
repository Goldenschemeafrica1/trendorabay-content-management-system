/**
 * Generate a unique membership number in format TRB-YY-XXXXXX
 * Where:
 * - TRB = Trendorabay
 * - YY = last 2 digits of current year
 * - XXXXXX = 6-digit zero-padded sequence number
 */

const db = require('../config/database');

async function generateMembershipNumber() {
  const currentYear = new Date().getFullYear();
  const yearSuffix = currentYear.toString().slice(-2); // Get last 2 digits

  try {
    // Get the highest sequence number for the current year
    const [rows] = await db.query(
      `SELECT membership_number
       FROM users
       WHERE membership_number LIKE ?
       ORDER BY CAST(SUBSTRING_INDEX(membership_number, '-', -1) AS UNSIGNED) DESC
       LIMIT 1`,
      [`TRB-${yearSuffix}-%`]
    );

    let nextSequence = 1;

    if (rows.length > 0) {
      // Extract the sequence number from the last membership number
      const lastMembershipNumber = rows[0].membership_number;
      const lastSequence = parseInt(lastMembershipNumber.split('-').pop(), 10);
      nextSequence = Number.isNaN(lastSequence) ? 1 : lastSequence + 1;
    }

    // Format as 6-digit zero-padded number
    const sequenceStr = nextSequence.toString().padStart(6, '0');

    return `TRB-${yearSuffix}-${sequenceStr}`;
  } catch (error) {
    console.error('Error generating membership number:', error);
    throw error;
  }
}

async function assignMembershipNumber(usersId) {
  try {
    const [users] = await db.query(
      `SELECT u.id, u.role, u.membership_number, c.role AS cms_role
       FROM users u
       LEFT JOIN cms_users c ON c.id = u.cms_user_id
       WHERE u.id = ?`,
      [usersId]
    );

    if (users.length === 0) {
      console.log(`User ${usersId} not found in users table`);
      return null;
    }

    const user = users[0];

    if (user.membership_number) {
      return user.membership_number;
    }

    if ((user.role === 'admin' || user.role === 'superadmin') ||
        (user.cms_role === 'admin' || user.cms_role === 'superadmin')) {
      console.log(`Skipping membership number assignment for admin user ${usersId}`);
      return null;
    }

    for (let attempt = 0; attempt < 5; attempt++) {
      const membershipNumber = await generateMembershipNumber();

      try {
        const [result] = await db.query(
          `UPDATE users
           SET membership_number = ?
           WHERE id = ?
             AND (membership_number IS NULL OR membership_number = '')`,
          [membershipNumber, usersId]
        );

        if (result.affectedRows === 0) {
          const [currentUser] = await db.query(
            'SELECT membership_number FROM users WHERE id = ?',
            [usersId]
          );
          return currentUser[0]?.membership_number || null;
        }

        console.log(`Assigned membership number ${membershipNumber} to user ${usersId}`);
        return membershipNumber;
      } catch (error) {
        if (error.code !== 'ER_DUP_ENTRY' || attempt === 4) {
          throw error;
        }
      }
    }

    return null;
  } catch (error) {
    console.error('Error assigning membership number:', error);
    throw error;
  }
}

// Ensure a user has a membership number (assign if missing)
async function ensureMembershipNumber(cmsUserId) {
  try {
    const [cmsUsers] = await db.query(
      `SELECT id, role FROM cms_users WHERE id = ?`,
      [cmsUserId]
    );

    let [users] = await db.query(
      `SELECT id, role, membership_number FROM users WHERE cms_user_id = ?`,
      [cmsUserId]
    );

    if (cmsUsers.length === 0 && users.length === 0) {
      [users] = await db.query(
        `SELECT id, role, membership_number FROM users WHERE id = ?`,
        [cmsUserId]
      );
    }

    if (cmsUsers.length === 0 && users.length === 0) {
      console.log(`User ${cmsUserId} not found in either table`);
      return null;
    }

    const cmsRole = cmsUsers.length > 0 ? cmsUsers[0].role : null;
    const usersRole = users.length > 0 ? users[0].role : null;
    const membershipNumber = users.length > 0 ? users[0].membership_number : null;

    if ((cmsRole === 'admin' || cmsRole === 'superadmin') ||
        (usersRole === 'admin' || usersRole === 'superadmin')) {
      console.log(`Skipping membership number for admin user ${cmsUserId}`);
      return null;
    }

    if (membershipNumber) {
      return membershipNumber;
    }

    if (users.length === 0) {
      console.log(`User ${cmsUserId} has no users table record`);
      return null;
    }

    return await assignMembershipNumber(users[0].id);
  } catch (error) {
    console.error('Error ensuring membership number:', error);
    throw error;
  }
}

module.exports = {
  generateMembershipNumber,
  assignMembershipNumber,
  ensureMembershipNumber
};
