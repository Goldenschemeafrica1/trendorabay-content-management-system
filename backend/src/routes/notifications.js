const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { isAdmin } = require('../middleware/authorize');

// Get notification counts for sidebar (optimized single query)
router.get('/counts', authenticate, isAdmin, async (req, res) => {
  try {
    // Use a single query with subqueries for better performance
    const [rows] = await db.query(`
      SELECT
        (SELECT COUNT(*) FROM stories WHERE status IN ('draft', 'pending_review', 'pending')) as stories,
        (SELECT COUNT(*) FROM magazines) as magazines,
        (SELECT COUNT(*) FROM guest_applications WHERE status IN ('pending', 'new')) as guestApplications,
        (SELECT COUNT(*) FROM pitch_submissions WHERE status IN ('pending', 'new')) as pitchSubmissions,
        (SELECT COUNT(*) FROM write_applications WHERE status IN ('pending', 'new')) as pitchApplications,
        (SELECT COUNT(*) FROM orders WHERE status IN ('pending', 'processing')) as orders,
        (SELECT COUNT(*) FROM security_events WHERE created_at >= DATE_SUB(NOW(), INTERVAL 24 HOUR)) as securityEvents,
        (SELECT COUNT(*) FROM events WHERE event_date >= NOW()) as events,
        (SELECT COUNT(*) FROM partnership_proposals WHERE status IN ('pending', 'new')) as partnersInquiry,
        (SELECT COUNT(*) FROM communities WHERE status = 'active') as communities,
        (SELECT COUNT(*) FROM (
          SELECT id, created_at FROM cms_users
          UNION ALL
          SELECT id, created_at FROM users WHERE cms_user_id IS NULL
        ) all_users WHERE created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)) as userManagement
    `);

    res.json({
      stories: rows[0]?.stories || 0,
      magazines: rows[0]?.magazines || 0,
      guestApplications: rows[0]?.guestApplications || 0,
      pitchSubmissions: rows[0]?.pitchSubmissions || 0,
      pitchApplications: rows[0]?.pitchApplications || 0,
      orders: rows[0]?.orders || 0,
      securityEvents: rows[0]?.securityEvents || 0,
      events: rows[0]?.events || 0,
      partnersInquiry: rows[0]?.partnersInquiry || 0,
      userManagement: rows[0]?.userManagement || 0,
      communities: rows[0]?.communities || 0
    });
  } catch (error) {
    console.error('Error fetching notification counts:', error);
    res.status(500).json({ error: 'Failed to fetch notification counts' });
  }
});

module.exports = router;
