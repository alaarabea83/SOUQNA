import { api } from './api.js';

const OVERRIDES_KEY = 'souqna_seller_overrides_v1';

const DEMO_SELLER_SHOP = {
  '01000000001': 1,
  '01000000002': 2,
  '01000000003': 3,
  '01000000004': 4,
};

export function getShopIdForUser(user) {
  if (!user) return null;
  if (user.role !== 'seller') return null;
  if (user.phone && DEMO_SELLER_SHOP[user.phone]) return DEMO_SELLER_SHOP[user.phone];
  // fallback: try stored mapping
  try {
    const map = JSON.parse(localStorage.getItem('souqna_seller_shop_map') || '{}');
    if (map[user.id]) return Number(map[user.id]);
  } catch {}
  return 1;
}

export function loadOverrides() {
  try {
    return JSON.parse(localStorage.getItem(OVERRIDES_KEY) || '{}');
  } catch {
    return {};
  }
}

export function saveOverrides(all) {
  localStorage.setItem(OVERRIDES_KEY, JSON.stringify(all));
}

export function getShopOverride(shopId) {
  const all = loadOverrides();
  return all[String(shopId)] || null;
}

export function setShopOverride(shopId, patch) {
  const all = loadOverrides();
  const key = String(shopId);
  const prev = all[key] || {};
  all[key] = { ...prev, ...patch, updatedAt: new Date().toISOString() };
  saveOverrides(all);
  return all[key];
}

export function mergeShopWithOverride(shop, override) {
  if (!shop) return shop;
  if (!override) return shop;
  const merged = { ...shop };
  if (override.name != null && override.name !== '') merged.name = override.name;
  if (override.description != null) merged.description = override.description;
  if (override.is_open != null) merged.is_open = override.is_open ? 1 : 0;
  if (override.opens_at != null) merged.opens_at = override.opens_at;
  if (override.closes_at != null) merged.closes_at = override.closes_at;
  if (override.delivery_fee != null) merged.delivery_fee = Number(override.delivery_fee);
  if (override.effective_delivery_fee != null) merged.effective_delivery_fee = Number(override.effective_delivery_fee);
  // when no area-specific fee selected, effective follows base
  if (override.delivery_fee != null && merged.effective_delivery_fee == null) {
    merged.effective_delivery_fee = Number(override.delivery_fee);
  }
  if (override.logo_url) merged.logo_url = override.logo_url;
  if (override.cover_url) merged.cover_url = override.cover_url;
  return merged;
}

export function mergeProductsWithOverride(products, override, shopId) {
  const base = Array.isArray(products) ? [...products] : [];
  if (!override) return base;
  const deleted = new Set((override.deletedProductIds || []).map(Number));
  const editedMap = override.editedProducts || {}; // id -> patch
  let list = base.filter((p) => !deleted.has(Number(p.id))).map((p) => {
    const patch = editedMap[String(p.id)];
    if (!patch) return p;
    return {
      ...p,
      ...patch,
      price: patch.price != null ? Number(patch.price) : p.price,
      offer_price: patch.offer_price != null ? Number(patch.offer_price) : p.offer_price,
      is_available: patch.is_available != null ? (patch.is_available ? 1 : 0) : p.is_available,
    };
  });
  const custom = (override.customProducts || []).filter((p) => Number(p.shop_id) === Number(shopId));
  // custom products: keep order, newest first
  list = [...custom.map((p) => ({ ...p, _custom: true })), ...list];
  return list;
}

export function getShopDeliveryAreasOverride(override) {
  if (!override || !Array.isArray(override.deliveryAreas)) return null;
  return override.deliveryAreas;
}

export function mergeDeliveryAreas(baseAreas, override) {
  // baseAreas: [{id,name}] from API (all areas shop delivers to)
  const overrideAreas = getShopDeliveryAreasOverride(override);
  if (!overrideAreas) return baseAreas || [];
  // overrideAreas: [{id,name,enabled,fee,time}]
  return overrideAreas.filter((a) => a.enabled).map((a) => ({ id: a.id, name: a.name }));
}

export async function fetchShopForSeller(user) {
  const shopId = getShopIdForUser(user);
  if (!shopId) return null;
  const res = await api.get(`/api/shops/${shopId}`);
  return { shopId, ...res.data };
}

export function buildDefaultOverrideFromShop(shop, areas) {
  return {
    name: shop.name || '',
    description: shop.description || '',
    is_open: !!shop.is_open,
    opens_at: shop.opens_at || '09:00',
    closes_at: shop.closes_at || '23:00',
    delivery_fee: Number(shop.delivery_fee ?? 0),
    logo_url: shop.logo_url || '',
    cover_url: shop.cover_url || '',
    deliveryAreas: (areas || []).map((a) => ({
      id: a.id,
      name: a.name,
      enabled: true,
      fee: Number(shop.delivery_fee ?? 0),
      time: Number(shop.delivery_time_min ?? 30),
    })),
    deletedProductIds: [],
    editedProducts: {},
    customProducts: [],
  };
}

export function ensureOverride(shopId, shop, allAreas, currentDeliversTo) {
  const existing = getShopOverride(shopId);
  if (existing && existing.deliveryAreas && existing.deliveryAreas.length) return existing;
  // build default: all areas with enabled based on deliversTo
  const deliversSet = new Set((currentDeliversTo || []).map((a) => Number(a.id)));
  const base = {
    name: shop.name || '',
    description: shop.description || '',
    is_open: !!shop.is_open,
    opens_at: shop.opens_at || '09:00',
    closes_at: shop.closes_at || '23:00',
    delivery_fee: Number(shop.delivery_fee ?? 0),
    logo_url: shop.logo_url || '',
    cover_url: shop.cover_url || '',
    deliveryAreas: (allAreas || []).map((a) => ({
      id: a.id,
      name: a.name,
      enabled: deliversSet.size ? deliversSet.has(Number(a.id)) : false,
      fee: Number(shop.delivery_fee ?? 0),
      time: Number(shop.delivery_time_min ?? 30),
    })),
    deletedProductIds: [],
    editedProducts: {},
    customProducts: [],
  };
  const all = loadOverrides();
  all[String(shopId)] = { ...(all[String(shopId)] || {}), ...base };
  saveOverrides(all);
  return all[String(shopId)];
}

export function newCustomProductId() {
  return `c-${Date.now()}-${Math.floor(Math.random() * 900 + 100)}`;
}

export function upsertCustomProduct(shopId, product) {
  const all = loadOverrides();
  const key = String(shopId);
  const ov = all[key] || { customProducts: [] };
  const list = Array.isArray(ov.customProducts) ? [...ov.customProducts] : [];
  const idx = list.findIndex((p) => String(p.id) === String(product.id));
  if (idx >= 0) list[idx] = { ...list[idx], ...product };
  else list.unshift(product);
  ov.customProducts = list;
  all[key] = ov;
  saveOverrides(all);
  return ov;
}

export function deleteCustomProduct(shopId, productId) {
  const all = loadOverrides();
  const key = String(shopId);
  const ov = all[key] || {};
  ov.customProducts = (ov.customProducts || []).filter((p) => String(p.id) !== String(productId));
  all[key] = ov;
  saveOverrides(all);
  return ov;
}

export function setEditedProduct(shopId, productId, patch) {
  const all = loadOverrides();
  const key = String(shopId);
  const ov = all[key] || {};
  ov.editedProducts = ov.editedProducts || {};
  ov.editedProducts[String(productId)] = { ...(ov.editedProducts[String(productId)] || {}), ...patch };
  all[key] = ov;
  saveOverrides(all);
  return ov;
}

export function deleteProduct(shopId, productId, isCustom) {
  if (isCustom || String(productId).startsWith('c-')) {
    return deleteCustomProduct(shopId, productId);
  }
  const all = loadOverrides();
  const key = String(shopId);
  const ov = all[key] || {};
  const set = new Set((ov.deletedProductIds || []).map(String));
  set.add(String(productId));
  ov.deletedProductIds = Array.from(set);
  all[key] = ov;
  saveOverrides(all);
  return ov;
}

export function orderStatusLabel(status) {
  const map = { new: 'جديد', preparing: 'قيد التجهيز', delivered: 'تم التوصيل', cancelled: 'ملغي' };
  return map[status] || status;
}

export function nextStatus(status) {
  if (status === 'new') return 'preparing';
  if (status === 'preparing') return 'delivered';
  return null;
}

export function sellerStatsForShop(orders, shopId) {
  const list = (orders || []).filter((o) => Number(o.shopId) === Number(shopId));
  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const todayOrders = list.filter((o) => (o.createdAt || '').slice(0, 10) === todayKey);
  const salesToday = todayOrders
    .filter((o) => o.status !== 'cancelled')
    .reduce((s, o) => s + Number(o.total || 0), 0);
  const newCount = list.filter((o) => o.status === 'new').length;
  return {
    salesToday,
    ordersToday: todayOrders.length,
    newCount,
    total: list.length,
  };
}
