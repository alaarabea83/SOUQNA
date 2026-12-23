import { Router } from 'express';
import { db } from '../db/connection.js';
import { ok, fail, asyncHandler } from '../utils/http.js';

const router = Router();

router.get('/areas', asyncHandler(async (_req, res) => {
  const rows = db.prepare(`
    SELECT id, name, sort_order
    FROM areas
    WHERE active = 1
    ORDER BY sort_order ASC, id ASC
  `).all();
  return ok(res, rows);
}));

router.get('/categories', asyncHandler(async (_req, res) => {
  const rows = db.prepare(`
    SELECT c.id, c.name, c.slug, c.icon, c.sort_order,
      (SELECT COUNT(*) FROM shops s WHERE s.category_id = c.id AND s.is_open = 1) AS shops_count
    FROM categories c
    WHERE c.active = 1
    ORDER BY c.sort_order ASC, c.id ASC
  `).all();
  return ok(res, rows);
}));

router.get('/banners', asyncHandler(async (_req, res) => {
  const rows = db.prepare(`
    SELECT id, title, subtitle, image_url, cta_label, cta_link, sort_order
    FROM banners
    WHERE active = 1
    ORDER BY sort_order ASC, id ASC
  `).all();
  return ok(res, rows);
}));

router.get('/shops', asyncHandler(async (req, res) => {
  const areaId = Number(req.query.areaId || 0);
  const categoryId = Number(req.query.categoryId || 0);
  const featured = req.query.featured === '1' || req.query.featured === 'true';
  const q = String(req.query.q || '').trim();
  const limit = Math.min(Math.max(Number(req.query.limit || 20), 1), 50);
  const offset = Math.max(Number(req.query.offset || 0), 0);

  const where = ['s.is_open = 1'];
  const params = [];

  if (areaId > 0) {
    where.push('EXISTS (SELECT 1 FROM shop_areas sa WHERE sa.shop_id = s.id AND sa.area_id = ?)');
    params.push(areaId);
  }
  if (categoryId > 0) {
    where.push('s.category_id = ?');
    params.push(categoryId);
  }
  if (featured) {
    where.push('s.is_featured = 1');
  }
  if (q) {
    where.push(`(
      s.name LIKE ? OR s.description LIKE ? OR EXISTS (
        SELECT 1 FROM products p
        WHERE p.shop_id = s.id AND p.is_available = 1 AND (p.name LIKE ? OR p.description LIKE ?)
      )
    )`);
    const like = `%${q}%`;
    params.push(like, like, like, like);
  }

  const whereSql = where.length ? `WHERE ${where.join(' AND ')}` : '';
  const sql = `
    SELECT
      s.id, s.name, s.description, s.logo_url, s.cover_url, s.category_id,
      c.name AS category_name, c.icon AS category_icon,
      s.rating_avg, s.rating_count, s.is_featured, s.is_open,
      s.opens_at, s.closes_at, s.delivery_time_min, s.delivery_fee, s.min_order,
      CASE WHEN ? > 0 THEN (
        SELECT sa.delivery_fee FROM shop_areas sa WHERE sa.shop_id = s.id AND sa.area_id = ? LIMIT 1
      ) ELSE s.delivery_fee END AS effective_delivery_fee,
      CASE WHEN ? > 0 THEN (
        SELECT sa.delivery_time_min FROM shop_areas sa WHERE sa.shop_id = s.id AND sa.area_id = ? LIMIT 1
      ) ELSE s.delivery_time_min END AS effective_delivery_time_min
    FROM shops s
    LEFT JOIN categories c ON c.id = s.category_id
    ${whereSql}
    ORDER BY s.is_featured DESC, s.rating_avg DESC, s.id DESC
    LIMIT ? OFFSET ?
  `;

  const rows = db.prepare(sql).all(areaId, areaId, areaId, areaId, ...params, limit, offset);
  return ok(res, rows, { meta: { limit, offset, count: rows.length, areaId, categoryId, q } });
}));

router.get('/shops/:id', asyncHandler(async (req, res) => {
  const id = Number(req.params.id);
  if (!id) return fail(res, 400, 'معرّف المحل غير صالح.', 'VALIDATION');
  const areaId = Number(req.query.areaId || 0);
  const shop = db.prepare(`
    SELECT
      s.id, s.name, s.description, s.logo_url, s.cover_url, s.category_id,
      c.name AS category_name, c.icon AS category_icon,
      s.rating_avg, s.rating_count, s.is_featured, s.is_open,
      s.opens_at, s.closes_at, s.delivery_time_min, s.delivery_fee, s.min_order,
      CASE WHEN ? > 0 THEN (
        SELECT sa.delivery_fee FROM shop_areas sa WHERE sa.shop_id = s.id AND sa.area_id = ? LIMIT 1
      ) ELSE s.delivery_fee END AS effective_delivery_fee,
      CASE WHEN ? > 0 THEN (
        SELECT sa.delivery_time_min FROM shop_areas sa WHERE sa.shop_id = s.id AND sa.area_id = ? LIMIT 1
      ) ELSE s.delivery_time_min END AS effective_delivery_time_min
    FROM shops s
    LEFT JOIN categories c ON c.id = s.category_id
    WHERE s.id = ?
  `).get(areaId, areaId, areaId, areaId, id);

  if (!shop) return fail(res, 404, 'المحل غير موجود.', 'NOT_FOUND');

  const products = db.prepare(`
    SELECT id, shop_id, name, description, price, image_url, image_thumb_url,
           is_available, is_offer, offer_price, sort_order
    FROM products
    WHERE shop_id = ?
    ORDER BY is_available DESC, sort_order ASC, id ASC
  `).all(id);

  const deliversTo = db.prepare(`
    SELECT a.id, a.name
    FROM shop_areas sa
    JOIN areas a ON a.id = sa.area_id
    WHERE sa.shop_id = ? AND a.active = 1
    ORDER BY a.sort_order ASC
  `).all(id);

  const deliversToSelected = areaId > 0 ? deliversTo.some(a => a.id === areaId) : true;

  return ok(res, { shop, products, deliversTo, deliversToSelected });
}));

router.get('/offers', asyncHandler(async (req, res) => {
  const areaId = Number(req.query.areaId || 0);
  const limit = Math.min(Math.max(Number(req.query.limit || 12), 1), 30);
  const where = ['p.is_available = 1', 'p.is_offer = 1', 'p.offer_price IS NOT NULL', 's.is_open = 1'];
  const params = [];
  if (areaId > 0) {
    where.push('EXISTS (SELECT 1 FROM shop_areas sa WHERE sa.shop_id = s.id AND sa.area_id = ?)');
    params.push(areaId);
  }
  const rows = db.prepare(`
    SELECT p.id, p.name, p.price, p.offer_price, p.image_url, p.image_thumb_url, p.shop_id,
           s.name AS shop_name
    FROM products p
    JOIN shops s ON s.id = p.shop_id
    WHERE ${where.join(' AND ')}
    ORDER BY p.id DESC
    LIMIT ?
  `).all(...params, limit);
  return ok(res, rows);
}));

export default router;
