// One-off repair: re-upload files referenced as /uploads/... in the DB to
// Cloudinary and rewrite the DB values to the permanent URLs.
// Run from cms/backend: node scripts/recoverUploadsToCloudinary.js
require('dotenv').config();
const fs = require('fs');
const path = require('path');
const cloudinary = require('cloudinary').v2;
const mysql = require('mysql2/promise');

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
  secure: true
});

const UPLOADS_ROOT = path.join(__dirname, '../../../trendorabay/backend/uploads');

const REFS = [
  { table: 'podcasts', column: 'cover_art_url', id: 8 },
  { table: 'podcasts', column: 'audio_file_url', id: 8 },
  { table: 'podcasts', column: 'video_file_url', id: 9 },
  { table: 'pitch_submissions', column: 'article_attachment', id: 180002 },
  { table: 'community_posts', column: 'image_url', id: 240001 },
  { table: 'community_posts', column: 'image_url', id: 270001 },
  { table: 'community_posts', column: 'image_url', id: 270004 },
  { table: 'community_posts', column: 'image_url', id: 270006 },
  { table: 'listings', column: 'image_url', id: 30002 },
  { table: 'listings', column: 'image_url', id: 60001 },
  { table: 'stores', column: 'logo_url', id: 2 },
  { table: 'stores', column: 'cover_url', id: 2 },
];

(async () => {
  const conn = await mysql.createConnection({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME,
    ssl: { rejectUnauthorized: false },
  });

  const urlCache = new Map();

  for (const ref of REFS) {
    const [rows] = await conn.query(
      `SELECT \`${ref.column}\` AS v FROM \`${ref.table}\` WHERE id = ?`, [ref.id]
    );
    const current = rows[0]?.v;
    if (!current || !current.startsWith('/uploads/')) {
      console.log(`SKIP ${ref.table}.${ref.column}[${ref.id}] = ${current}`);
      continue;
    }

    const rel = current.replace(/^\/uploads\//, ''); // listings/...
    const filePath = path.join(UPLOADS_ROOT, rel);
    if (!fs.existsSync(filePath)) {
      console.log(`MISSING FILE ${rel} (${ref.table}.${ref.column}[${ref.id}])`);
      continue;
    }
    if (fs.statSync(filePath).size > 95 * 1024 * 1024) {
      console.log(`TOO LARGE ${rel} (${ref.table}.${ref.column}[${ref.id}]) — exceeds Cloudinary 100MB plan limit`);
      continue;
    }

    let url = urlCache.get(rel);
    if (!url) {
      const folder = rel.split('/')[0] || 'media'; // listings|stores|...
      const stat = fs.statSync(filePath);
      const opts = {
        folder: `trendorabay/${folder}`,
        resource_type: 'auto',
        use_filename: true,
        unique_filename: true,
        overwrite: false
      };
      // Cloudinary rejects >~100MB single-shot uploads; fall back to
      // chunked upload_large for those.
      let result;
      const isVideo = /\.(mp4|mov|webm|mkv)$/i.test(filePath);
      try {
        result = await cloudinary.uploader.upload(filePath, opts);
      } catch (e) {
        if (stat.size > 90 * 1024 * 1024) {
          console.log(`  single-shot failed (${e.message}), retrying chunked...`);
          result = await new Promise((resolve, reject) => {
            cloudinary.uploader.upload_chunked(filePath, {
              ...opts,
              resource_type: isVideo ? 'video' : 'image'
            }, (err, res) => (err ? reject(err) : resolve(res)));
          });
        } else {
          throw e;
        }
      }
      url = result.secure_url;
      urlCache.set(rel, url);
      console.log(`UPLOADED ${rel} -> ${url}`);
    }

    await conn.query(
      `UPDATE \`${ref.table}\` SET \`${ref.column}\` = ? WHERE id = ?`, [url, ref.id]
    );
    console.log(`UPDATED ${ref.table}.${ref.column}[${ref.id}]`);
  }

  await conn.end();
})().catch((e) => { console.error(e); process.exit(1); });
