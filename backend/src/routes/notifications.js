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

// Get recent notification feed (signups, pitches, listings, ad enquiries)
router.get('/feed', authenticate, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT * FROM (
        SELECT id, name, email, role, created_at, 'new_user' AS type,
               CONCAT('New user registered: ', COALESCE(name, email, 'Unknown')) AS message,
               '/dashboard/users' AS link, 'user' AS icon
        FROM (
          SELECT id, name, email, role, created_at FROM cms_users
          UNION ALL
          SELECT id,
                 COALESCE(
                   NULLIF(TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, ''))), ''),
                   username,
                   email
                 ) AS name,
                 email, role, created_at
          FROM users
          WHERE cms_user_id IS NULL
        ) all_users
        UNION ALL
        SELECT id, submitter_name AS name, submitter_email AS email, status AS role, created_at,
               'pitch_submission' AS type,
               CONCAT('New pitch submission: ', COALESCE(pitch_title, topic, submitter_name, 'Untitled')) AS message,
               '/dashboard/pitch-submissions' AS link, 'pitch' AS icon
        FROM pitch_submissions
        UNION ALL
        SELECT id, full_name AS name, email, status AS role, created_at,
               'write_application' AS type,
               CONCAT('New writer application: ', COALESCE(full_name, email, 'Unknown')) AS message,
               '/dashboard/pitch-applications' AS link, 'pitch' AS icon
        FROM write_applications
        UNION ALL
        SELECT id, title AS name, NULL AS email, listing_type AS role, created_at,
               'new_listing' AS type,
               CONCAT('New marketplace listing: ', COALESCE(title, 'Untitled')) AS message,
               '/dashboard/listings' AS link, 'listing' AS icon
        FROM listings
        UNION ALL
        SELECT id, contact_name AS name, contact_email AS email, company_name AS role, created_at,
               'ad_enquiry' AS type,
               CONCAT('New ad enquiry: ', COALESCE(company_name, contact_name, 'Unknown')) AS message,
               '/dashboard/advertisement-inquiries' AS link, 'ad' AS icon
        FROM advertisement_inquiries
      ) feed
      ORDER BY created_at DESC
      LIMIT 20
    `);

    res.json(rows.map(r => ({
      id: `${r.type}-${r.id}`,
      name: r.name || 'Unknown',
      email: r.email,
      role: r.role,
      created_at: r.created_at,
      type: r.type,
      message: r.message,
      link: r.link,
      icon: r.icon
    })));
  } catch (error) {
    console.error('Error fetching notification feed:', error);
    res.status(500).json({ error: 'Failed to fetch notifications' });
  }
});

// Get recent member registrations (CMS + public site signups)
router.get('/recent-registrations', authenticate, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT * FROM (
        SELECT id, name, email, role, created_at, 'cms' AS source
        FROM cms_users
        UNION ALL
        SELECT id,
               COALESCE(
                 NULLIF(TRIM(CONCAT(COALESCE(first_name, ''), ' ', COALESCE(last_name, ''))), ''),
                 username,
                 email
               ) AS name,
               email,
               role,
               created_at,
               'site' AS source
        FROM users
        WHERE cms_user_id IS NULL
      ) registrations
      ORDER BY created_at DESC
      LIMIT 8
    `);
    res.json(rows);
  } catch (error) {
    console.error('Error fetching recent registrations:', error);
    res.status(500).json({ error: 'Failed to fetch recent registrations' });
  }
});

module.exports = router;
