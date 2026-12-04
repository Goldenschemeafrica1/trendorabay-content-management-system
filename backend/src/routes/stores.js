const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { isAdmin } = require('../middleware/authorize');

const MODERATABLE_STATUSES = ['pending', 'active', 'suspended'];
const SELLER_TYPES = ['creator', 'business'];

// List stores (admin+) — filterable by seller type, status, search
router.get('/', authenticate, isAdmin, async (req, res) => {
  try {
    const { status, seller_type, search } = req.query;

    let query = `
      SELECT s.*,
             u.username, u.email AS user_email, u.first_name, u.last_name,
             (SELECT COUNT(*) FROM listings l WHERE l.user_id = s.user_id) AS listings_count,
             (SELECT COUNT(*) FROM listings l WHERE l.user_id = s.user_id AND l.status = 'published') AS published_listings
      FROM stores s
      LEFT JOIN users u ON u.id = s.user_id
      WHERE 1=1
    `;
    const params = [];

    if (seller_type && seller_type !== 'all') {
      query += ' AND s.seller_type = ?';
      params.push(seller_type);
    }
    if (status && status !== 'all') {
      query += ' AND s.status = ?';
      params.push(status);
    }
    if (search) {
      query += ' AND (s.name LIKE ? OR s.category LIKE ? OR s.location LIKE ? OR u.username LIKE ? OR u.email LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term, term, term);
    }

    query += ' ORDER BY FIELD(s.status, "pending", "suspended", "active"), s.created_at DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// List users registered with a business profile (admin+)
// Business registration data lives in users.capabilities.business (JSON)
router.get('/businesses', authenticate, isAdmin, async (req, res) => {
  try {
    const { search, active } = req.query;

    let query = `
      SELECT u.id AS user_id, u.username, u.email, u.first_name, u.last_name,
             u.phone AS user_phone, u.country AS user_country, u.verified AS user_verified,
             u.created_at AS user_created_at,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.name')) AS business_name,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.category')) AS business_category,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.description')) AS business_description,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.email')) AS business_email,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.phone')) AS business_phone,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.whatsapp')) AS business_whatsapp,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.website')) AS business_website,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.instagram')) AS business_instagram,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.linkedin')) AS business_linkedin,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.location')) AS business_location,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.logo')) AS business_logo,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.cover')) AS business_cover,
             COALESCE(CAST(JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.active')) AS UNSIGNED), 1) AS business_active,
             s.id AS store_id, s.name AS store_name, s.status AS store_status, s.seller_type
      FROM users u
      LEFT JOIN stores s ON s.user_id = u.id
      WHERE JSON_CONTAINS_PATH(u.capabilities, 'one', '$.business') = 1
    `;
    const params = [];

    if (active === 'true' || active === 'false') {
      query += ` AND COALESCE(CAST(JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.active')) AS UNSIGNED), 1) = ?`;
      params.push(active === 'true' ? 1 : 0);
    }
    if (search) {
      query += ` AND (
        u.username LIKE ? OR u.email LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ?
        OR JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.name')) LIKE ?
        OR JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.category')) LIKE ?
        OR JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.business.location')) LIKE ?
      )`;
      const term = `%${search}%`;
      params.push(term, term, term, term, term, term, term);
    }

    query += ' ORDER BY u.created_at DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle a registered business profile's active flag (admin+)
router.put('/businesses/:userId/status', authenticate, isAdmin, async (req, res) => {
  try {
    const { active } = req.body;
    if (typeof active !== 'boolean') {
      return res.status(400).json({ error: 'active must be a boolean' });
    }

    const [result] = await db.query(
      `UPDATE users
       SET capabilities = JSON_SET(capabilities, '$.business.active', ?)
       WHERE id = ? AND JSON_CONTAINS_PATH(capabilities, 'one', '$.business') = 1`,
      [active ? 1 : 0, req.params.userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Business profile not found' });
    }

    res.json({ message: `Business profile ${active ? 'activated' : 'deactivated'}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// List users registered with a creator profile (admin+)
// Creator registration data lives in users.capabilities.creator (JSON)
router.get('/creators', authenticate, isAdmin, async (req, res) => {
  try {
    const { search, active } = req.query;

    let query = `
      SELECT u.id AS user_id, u.username, u.email, u.first_name, u.last_name,
             u.phone AS user_phone, u.country AS user_country, u.verified AS user_verified,
             u.created_at AS user_created_at,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.displayName')) AS creator_name,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.title')) AS creator_title,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.bio')) AS creator_bio,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.expertise')) AS creator_expertise,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.skills')) AS creator_skills,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.location')) AS creator_location,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.website')) AS creator_website,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.instagram')) AS creator_instagram,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.linkedin')) AS creator_linkedin,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.photo')) AS creator_photo,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.cover')) AS creator_cover,
             JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.portfolio')) AS creator_portfolio,
             COALESCE(CAST(JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.active')) AS UNSIGNED), 1) AS creator_active,
             s.id AS store_id, s.name AS store_name, s.status AS store_status, s.seller_type
      FROM users u
      LEFT JOIN stores s ON s.user_id = u.id
      WHERE JSON_CONTAINS_PATH(u.capabilities, 'one', '$.creator') = 1
    `;
    const params = [];

    if (active === 'true' || active === 'false') {
      query += ` AND COALESCE(CAST(JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.active')) AS UNSIGNED), 1) = ?`;
      params.push(active === 'true' ? 1 : 0);
    }
    if (search) {
      query += ` AND (
        u.username LIKE ? OR u.email LIKE ? OR u.first_name LIKE ? OR u.last_name LIKE ?
        OR JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.displayName')) LIKE ?
        OR JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.title')) LIKE ?
        OR JSON_UNQUOTE(JSON_EXTRACT(u.capabilities, '$.creator.location')) LIKE ?
      )`;
      const term = `%${search}%`;
      params.push(term, term, term, term, term, term, term);
    }

    query += ' ORDER BY u.created_at DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Toggle a registered creator profile's active flag (admin+)
router.put('/creators/:userId/status', authenticate, isAdmin, async (req, res) => {
  try {
    const { active } = req.body;
    if (typeof active !== 'boolean') {
      return res.status(400).json({ error: 'active must be a boolean' });
    }

    const [result] = await db.query(
      `UPDATE users
       SET capabilities = JSON_SET(capabilities, '$.creator.active', ?)
       WHERE id = ? AND JSON_CONTAINS_PATH(capabilities, 'one', '$.creator') = 1`,
      [active ? 1 : 0, req.params.userId]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Creator profile not found' });
    }

    res.json({ message: `Creator profile ${active ? 'activated' : 'deactivated'}` });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single store with owner info and listing stats (admin+)
router.get('/:id', authenticate, isAdmin, async (req, res) => {
  try {
    const [stores] = await db.query(`
      SELECT s.*, u.username, u.email AS user_email, u.first_name, u.last_name,
             u.phone AS user_phone, u.country AS user_country, u.verified AS user_verified,
             u.bio AS user_bio, u.website AS user_website,
             u.instagram AS user_instagram, u.twitter AS user_twitter,
             u.linkedin AS user_linkedin, u.facebook AS user_facebook
      FROM stores s
      LEFT JOIN users u ON u.id = s.user_id
      WHERE s.id = ?
    `, [req.params.id]);

    if (stores.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    const store = stores[0];

    const [listings] = await db.query(`
      SELECT id, title, listing_type, category, price, sale_price, currency,
             status, showcase, views, created_at
      FROM listings WHERE user_id = ? ORDER BY created_at DESC
    `, [store.user_id]);

    const [orderStats] = await db.query(`
      SELECT status, COUNT(*) AS count, COALESCE(SUM(amount), 0) AS total
      FROM listing_orders WHERE seller_id = ? GROUP BY status
    `, [store.user_id]);

    const [inquiryStats] = await db.query(`
      SELECT status, COUNT(*) AS count
      FROM listing_inquiries WHERE owner_id = ? GROUP BY status
    `, [store.user_id]);

    res.json({ ...store, listings, orderStats, inquiryStats });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update store details (admin+)
router.put('/:id', authenticate, isAdmin, async (req, res) => {
  try {
    const {
      name, slug, seller_type, category, description, email, phone, whatsapp,
      website, social_media, logo_url, cover_url, location, status
    } = req.body;

    if (seller_type && !SELLER_TYPES.includes(seller_type)) {
      return res.status(400).json({ error: `seller_type must be one of: ${SELLER_TYPES.join(', ')}` });
    }
    if (status && !MODERATABLE_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${MODERATABLE_STATUSES.join(', ')}` });
    }

    const [result] = await db.query(
      `UPDATE stores SET
         name = ?, slug = ?, seller_type = ?, category = ?, description = ?,
         email = ?, phone = ?, whatsapp = ?, website = ?, social_media = ?,
         logo_url = ?, cover_url = ?, location = ?, status = ?
       WHERE id = ?`,
      [name, slug, seller_type, category, description, email, phone, whatsapp,
       website, social_media, logo_url, cover_url, location, status, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    const [rows] = await db.query('SELECT * FROM stores WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update store status only (admin+)
router.put('/:id/status', authenticate, isAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!MODERATABLE_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${MODERATABLE_STATUSES.join(', ')}` });
    }

    const [result] = await db.query(
      'UPDATE stores SET status = ? WHERE id = ?',
      [status, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    const [rows] = await db.query('SELECT * FROM stores WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete store (admin+)
router.delete('/:id', authenticate, isAdmin, async (req, res) => {
  try {
    // Unpublish the owner's listings rather than deleting them
    const [store] = await db.query('SELECT user_id FROM stores WHERE id = ?', [req.params.id]);
    if (store.length === 0) {
      return res.status(404).json({ error: 'Store not found' });
    }

    await db.query(
      "UPDATE listings SET status = 'archived' WHERE user_id = ? AND status IN ('published', 'promoted', 'pending', 'draft')",
      [store[0].user_id]
    );
    await db.query('DELETE FROM stores WHERE id = ?', [req.params.id]);
    res.json({ message: 'Store deleted and listings archived' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
