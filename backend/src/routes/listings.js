const express = require('express');
const router = express.Router();
const db = require('../config/database');
const { authenticate } = require('../middleware/auth');
const { isAdmin } = require('../middleware/authorize');

const MODERATABLE_STATUSES = ['draft', 'pending', 'published', 'promoted', 'rejected', 'archived'];
const LISTING_TYPES = ['product', 'service'];

// List marketplace listings (admin+) — filterable by status
router.get('/', authenticate, isAdmin, async (req, res) => {
  try {
    const { status, type, search } = req.query;

    let query = `
      SELECT l.id, l.user_id, l.title, l.description, l.listing_type, l.category, l.location,
             l.price, l.sale_price, l.currency, l.image_url, l.status, l.showcase, l.views,
             l.created_at, l.updated_at,
             u.username, u.email AS user_email, u.first_name, u.last_name
      FROM listings l
      LEFT JOIN users u ON u.id = l.user_id
      WHERE 1=1
    `;
    const params = [];

    if (status && status !== 'all') {
      query += ' AND l.status = ?';
      params.push(status);
    }
    if (type && type !== 'all') {
      query += ' AND l.listing_type = ?';
      params.push(type);
    }
    if (search) {
      query += ' AND (l.title LIKE ? OR u.username LIKE ? OR u.email LIKE ?)';
      const term = `%${search}%`;
      params.push(term, term, term);
    }

    query += ' ORDER BY FIELD(l.status, "pending", "rejected", "draft", "published", "promoted", "archived"), l.created_at DESC';

    const [rows] = await db.query(query, params);
    res.json(rows);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Get single listing with owner, inquiries and orders (admin+)
router.get('/:id', authenticate, isAdmin, async (req, res) => {
  try {
    const [rows] = await db.query(`
      SELECT l.*, u.username, u.email AS user_email, u.first_name, u.last_name,
             u.phone AS user_phone, u.country AS user_country
      FROM listings l
      LEFT JOIN users u ON u.id = l.user_id
      WHERE l.id = ?
    `, [req.params.id]);

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    const listing = rows[0];

    const [inquiries] = await db.query(
      'SELECT * FROM listing_inquiries WHERE listing_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );
    const [orders] = await db.query(
      'SELECT * FROM listing_orders WHERE listing_id = ? ORDER BY created_at DESC',
      [req.params.id]
    );

    res.json({ ...listing, inquiries, orders });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update listing details (admin+)
router.put('/:id', authenticate, isAdmin, async (req, res) => {
  try {
    const {
      title, description, listing_type, category, location,
      price, sale_price, currency, image_url, status, showcase
    } = req.body;

    if (listing_type && !LISTING_TYPES.includes(listing_type)) {
      return res.status(400).json({ error: `listing_type must be one of: ${LISTING_TYPES.join(', ')}` });
    }
    if (status && !MODERATABLE_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${MODERATABLE_STATUSES.join(', ')}` });
    }

    const [result] = await db.query(
      `UPDATE listings SET
         title = ?, description = ?, listing_type = ?, category = ?, location = ?,
         price = ?, sale_price = ?, currency = ?, image_url = ?, status = ?, showcase = ?
       WHERE id = ?`,
      [title, description, listing_type, category, location,
       price, sale_price, currency, image_url, status, showcase ? 1 : 0, req.params.id]
    );

    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    const [rows] = await db.query('SELECT * FROM listings WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update inquiry status (admin+)
router.put('/:id/inquiries/:inquiryId', authenticate, isAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!['new', 'read', 'replied', 'closed'].includes(status)) {
      return res.status(400).json({ error: 'status must be one of: new, read, replied, closed' });
    }

    const [result] = await db.query(
      'UPDATE listing_inquiries SET status = ? WHERE id = ? AND listing_id = ?',
      [status, req.params.inquiryId, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Inquiry not found' });
    }

    const [rows] = await db.query('SELECT * FROM listing_inquiries WHERE id = ?', [req.params.inquiryId]);
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Update a listing's moderation status (admin+)
router.put('/:id/status', authenticate, isAdmin, async (req, res) => {
  try {
    const { status } = req.body;
    if (!MODERATABLE_STATUSES.includes(status)) {
      return res.status(400).json({ error: `status must be one of: ${MODERATABLE_STATUSES.join(', ')}` });
    }

    const [result] = await db.query(
      'UPDATE listings SET status = ? WHERE id = ?',
      [status, req.params.id]
    );
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Listing not found' });
    }

    const [rows] = await db.query('SELECT * FROM listings WHERE id = ?', [req.params.id]);
    res.json(rows[0]);
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

// Delete listing (admin+)
router.delete('/:id', authenticate, isAdmin, async (req, res) => {
  try {
    await db.query('DELETE FROM listing_inquiries WHERE listing_id = ?', [req.params.id]);
    await db.query('DELETE FROM listing_orders WHERE listing_id = ?', [req.params.id]);
    const [result] = await db.query('DELETE FROM listings WHERE id = ?', [req.params.id]);
    if (result.affectedRows === 0) {
      return res.status(404).json({ error: 'Listing not found' });
    }
    res.json({ message: 'Listing deleted successfully' });
  } catch (error) {
    res.status(500).json({ error: error.message });
  }
});

module.exports = router;
