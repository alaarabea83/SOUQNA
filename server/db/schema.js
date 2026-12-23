import { db } from './connection.js';

const statements = [
  `CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    phone TEXT UNIQUE,
    password_hash TEXT NOT NULL,
    role TEXT NOT NULL CHECK(role IN ('admin','seller','customer')),
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);`,
  `CREATE INDEX IF NOT EXISTS idx_users_phone ON users(phone);`,

  `CREATE TABLE IF NOT EXISTS areas (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL UNIQUE,
    sort_order INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1
  );`,
  `CREATE INDEX IF NOT EXISTS idx_areas_active ON areas(active, sort_order);`,

  `CREATE TABLE IF NOT EXISTS categories (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT NOT NULL,
    slug TEXT NOT NULL UNIQUE,
    icon TEXT NOT NULL DEFAULT '🛍️',
    sort_order INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1
  );`,
  `CREATE INDEX IF NOT EXISTS idx_categories_active ON categories(active, sort_order);`,

  `CREATE TABLE IF NOT EXISTS sellers (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    shop_name TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('active','pending','suspended','trial')),
    trial_ends_at TEXT,
    subscription_plan TEXT DEFAULT 'trial',
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE INDEX IF NOT EXISTS idx_sellers_status ON sellers(status);`,
  `CREATE INDEX IF NOT EXISTS idx_sellers_user ON sellers(user_id);`,

  `CREATE TABLE IF NOT EXISTS shops (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER NOT NULL UNIQUE REFERENCES sellers(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    logo_url TEXT,
    cover_url TEXT,
    category_id INTEGER REFERENCES categories(id),
    rating_avg REAL NOT NULL DEFAULT 0,
    rating_count INTEGER NOT NULL DEFAULT 0,
    is_featured INTEGER NOT NULL DEFAULT 0,
    is_open INTEGER NOT NULL DEFAULT 1,
    opens_at TEXT DEFAULT '09:00',
    closes_at TEXT DEFAULT '23:00',
    delivery_time_min INTEGER DEFAULT 30,
    delivery_fee REAL DEFAULT 15,
    min_order REAL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE INDEX IF NOT EXISTS idx_shops_seller ON shops(seller_id);`,
  `CREATE INDEX IF NOT EXISTS idx_shops_category ON shops(category_id);`,
  `CREATE INDEX IF NOT EXISTS idx_shops_featured ON shops(is_featured, rating_avg DESC);`,
  `CREATE INDEX IF NOT EXISTS idx_shops_open ON shops(is_open);`,

  `CREATE TABLE IF NOT EXISTS shop_areas (
    shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    area_id INTEGER NOT NULL REFERENCES areas(id) ON DELETE CASCADE,
    delivery_fee REAL,
    delivery_time_min INTEGER,
    PRIMARY KEY (shop_id, area_id)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_shop_areas_area ON shop_areas(area_id);`,

  `CREATE TABLE IF NOT EXISTS products (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    shop_id INTEGER NOT NULL REFERENCES shops(id) ON DELETE CASCADE,
    name TEXT NOT NULL,
    description TEXT,
    price REAL NOT NULL,
    image_url TEXT,
    image_thumb_url TEXT,
    is_available INTEGER NOT NULL DEFAULT 1,
    is_offer INTEGER NOT NULL DEFAULT 0,
    offer_price REAL,
    sort_order INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE INDEX IF NOT EXISTS idx_products_shop ON products(shop_id, is_available, sort_order);`,
  `CREATE INDEX IF NOT EXISTS idx_products_offer ON products(is_offer, is_available);`,
  `CREATE INDEX IF NOT EXISTS idx_products_name ON products(name);`,

  `CREATE TABLE IF NOT EXISTS orders (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    customer_id INTEGER NOT NULL REFERENCES users(id),
    shop_id INTEGER NOT NULL REFERENCES shops(id),
    area_id INTEGER REFERENCES areas(id),
    address_text TEXT,
    status TEXT NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','preparing','on_the_way','delivered','cancelled')),
    total REAL NOT NULL DEFAULT 0,
    delivery_fee REAL NOT NULL DEFAULT 0,
    notes TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE INDEX IF NOT EXISTS idx_orders_customer ON orders(customer_id, created_at DESC);`,
  `CREATE INDEX IF NOT EXISTS idx_orders_shop ON orders(shop_id, created_at DESC);`,
  `CREATE INDEX IF NOT EXISTS idx_orders_status ON orders(status);`,

  `CREATE TABLE IF NOT EXISTS order_items (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    order_id INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
    product_id INTEGER NOT NULL REFERENCES products(id),
    name_snapshot TEXT NOT NULL,
    price_snapshot REAL NOT NULL,
    quantity INTEGER NOT NULL DEFAULT 1
  );`,
  `CREATE INDEX IF NOT EXISTS idx_order_items_order ON order_items(order_id);`,

  `CREATE TABLE IF NOT EXISTS subscriptions (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    seller_id INTEGER NOT NULL REFERENCES sellers(id) ON DELETE CASCADE,
    plan TEXT NOT NULL,
    amount REAL NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'active' CHECK(status IN ('trial','active','expired','cancelled')),
    starts_at TEXT NOT NULL DEFAULT (datetime('now')),
    ends_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE INDEX IF NOT EXISTS idx_subscriptions_seller ON subscriptions(seller_id, status);`,
  `CREATE INDEX IF NOT EXISTS idx_subscriptions_status ON subscriptions(status, ends_at);`,

  `CREATE TABLE IF NOT EXISTS complaints (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    user_id INTEGER NOT NULL REFERENCES users(id),
    order_id INTEGER REFERENCES orders(id),
    subject TEXT NOT NULL,
    message TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'open' CHECK(status IN ('open','in_review','resolved','closed')),
    admin_reply TEXT,
    created_at TEXT NOT NULL DEFAULT (datetime('now'))
  );`,
  `CREATE INDEX IF NOT EXISTS idx_complaints_user ON complaints(user_id, created_at DESC);`,
  `CREATE INDEX IF NOT EXISTS idx_complaints_status ON complaints(status);`,

  `CREATE TABLE IF NOT EXISTS favorites (
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    shop_id INTEGER REFERENCES shops(id) ON DELETE CASCADE,
    product_id INTEGER REFERENCES products(id) ON DELETE CASCADE,
    created_at TEXT NOT NULL DEFAULT (datetime('now')),
    UNIQUE(user_id, shop_id, product_id)
  );`,
  `CREATE INDEX IF NOT EXISTS idx_favorites_user ON favorites(user_id);`,

  `CREATE TABLE IF NOT EXISTS banners (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    title TEXT NOT NULL,
    subtitle TEXT,
    image_url TEXT NOT NULL,
    cta_label TEXT,
    cta_link TEXT,
    sort_order INTEGER NOT NULL DEFAULT 0,
    active INTEGER NOT NULL DEFAULT 1
  );`,
  `CREATE INDEX IF NOT EXISTS idx_banners_active ON banners(active, sort_order);`
];

export function migrate() {
  for (const sql of statements) {
    db.exec(sql);
  }
}
