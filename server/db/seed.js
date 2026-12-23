import { db, tx } from './connection.js';
import { migrate } from './schema.js';
import bcrypt from 'bcryptjs';

migrate();

function count(table) {
  return db.prepare(`SELECT COUNT(*) as c FROM ${table}`).get().c;
}

if (count('users') > 0) {
  console.log('Seed skipped: data already exists.');
  process.exit(0);
}

const now = new Date();
const trialEnd = new Date(now.getTime() + 30 * 24 * 60 * 60 * 1000).toISOString();

tx(() => {
  const hash = (p) => bcrypt.hashSync(p, 10);
  const insUser = db.prepare(`INSERT INTO users (name, phone, password_hash, role) VALUES (?,?,?,?)`);
  const adminId = insUser.run('إدارة سوقنا', '01000000000', hash('123456'), 'admin').lastInsertRowid;
  const seller1User = insUser.run('محل زايد ستايل', '01000000001', hash('123456'), 'seller').lastInsertRowid;
  const seller2User = insUser.run('سوبر ماركت الخير', '01000000002', hash('123456'), 'seller').lastInsertRowid;
  const seller3User = insUser.run('صيدلية الشفاء', '01000000003', hash('123456'), 'seller').lastInsertRowid;
  const seller4User = insUser.run('مطعم بيت الشام', '01000000004', hash('123456'), 'seller').lastInsertRowid;
  const customerId = insUser.run('عميل تجريبي', '01000000005', hash('123456'), 'customer').lastInsertRowid;

  const areas = [
    'الحي الأول','الحي الثاني','الحي الثالث','الحي الرابع','الحي الخامس','الحي السادس',
    'الحي السابع','الحي الثامن','الحي التاسع','الحي العاشر','الحي الحادي عشر','الحي الثاني عشر',
    'الحي الثالث عشر','الحي الرابع عشر','الحي الخامس عشر','الحي السادس عشر',
    'بيفرلي هيلز','الياسمين','الخمائل','الروضة','الندى','جرينز','زد بارك'
  ];
  const insArea = db.prepare(`INSERT INTO areas (name, sort_order) VALUES (?,?)`);
  areas.forEach((name, i) => insArea.run(name, i + 1));

  const categories = [
    { name: 'مطاعم', slug: 'restaurants', icon: '🍽️' },
    { name: 'سوبر ماركت', slug: 'supermarket', icon: '🛒' },
    { name: 'صيدليات', slug: 'pharmacy', icon: '💊' },
    { name: 'ملابس', slug: 'fashion', icon: '👕' },
    { name: 'موبايلات', slug: 'mobiles', icon: '📱' },
    { name: 'خدمات منزلية', slug: 'home-services', icon: '🛠️' },
    { name: 'قهوة وحلويات', slug: 'coffee-sweets', icon: '☕' },
    { name: 'إلكترونيات', slug: 'electronics', icon: '💻' }
  ];
  const insCat = db.prepare(`INSERT INTO categories (name, slug, icon, sort_order) VALUES (?,?,?,?)`);
  categories.forEach((c, i) => insCat.run(c.name, c.slug, c.icon, i + 1));

  const insSeller = db.prepare(`INSERT INTO sellers (user_id, shop_name, status, trial_ends_at, subscription_plan) VALUES (?,?,?,?,?)`);
  const s1 = insSeller.run(seller1User, 'زايد ستايل', 'trial', trialEnd, 'trial').lastInsertRowid;
  const s2 = insSeller.run(seller2User, 'سوبر ماركت الخير', 'active', trialEnd, 'basic').lastInsertRowid;
  const s3 = insSeller.run(seller3User, 'صيدلية الشفاء', 'active', trialEnd, 'basic').lastInsertRowid;
  const s4 = insSeller.run(seller4User, 'بيت الشام', 'active', trialEnd, 'pro').lastInsertRowid;

  const insSub = db.prepare(`INSERT INTO subscriptions (seller_id, plan, amount, status, starts_at, ends_at) VALUES (?,?,?,?,?,?)`);
  insSub.run(s1, 'trial', 0, 'trial', now.toISOString(), trialEnd);
  insSub.run(s2, 'basic', 300, 'active', now.toISOString(), trialEnd);
  insSub.run(s3, 'basic', 300, 'active', now.toISOString(), trialEnd);
  insSub.run(s4, 'pro', 500, 'active', now.toISOString(), trialEnd);

  const insShop = db.prepare(`INSERT INTO shops (seller_id, name, description, logo_url, cover_url, category_id, rating_avg, rating_count, is_featured, is_open, opens_at, closes_at, delivery_time_min, delivery_fee, min_order)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)`);
  const shop1 = insShop.run(s1, 'زايد ستايل', 'أحدث صيحات الموضة للرجال والسيدات في الشيخ زايد.', '/seed/zayed-style-logo.webp', '/seed/zayed-style-cover.webp', 4, 4.7, 128, 1, 1, '10:00', '23:00', 45, 20, 150).lastInsertRowid;
  const shop2 = insShop.run(s2, 'سوبر ماركت الخير', 'كل احتياجات بيتك اليومية تصلك بسرعة وجودة عالية.', '/seed/khair-logo.webp', '/seed/khair-cover.webp', 2, 4.8, 342, 1, 1, '08:00', '01:00', 25, 10, 50).lastInsertRowid;
  const shop3 = insShop.run(s3, 'صيدلية الشفاء', 'أدوية ومستحضرات عناية أصلية مع خدمة توصيل موثوقة.', '/seed/shefa-logo.webp', '/seed/shefa-cover.webp', 3, 4.9, 210, 1, 1, '00:00', '23:59', 20, 10, 0).lastInsertRowid;
  const shop4 = insShop.run(s4, 'بيت الشام', 'مأكولات شامية أصيلة تُحضَّر يومياً بعناية.', '/seed/sham-logo.webp', '/seed/sham-cover.webp', 1, 4.6, 89, 1, 1, '11:00', '01:00', 35, 15, 80).lastInsertRowid;

  // shop areas: all shops deliver to a common set (first 10 areas + beverly hills)
  const insShopArea = db.prepare(`INSERT INTO shop_areas (shop_id, area_id, delivery_fee, delivery_time_min) VALUES (?,?,?,?)`);
  const deliverTo = [1,2,3,4,5,6,7,8,9,10,17,18,19];
  for (const sid of [shop1, shop2, shop3, shop4]) {
    for (const aid of deliverTo) {
      const fee = sid === shop2 ? 10 : sid === shop3 ? 10 : sid === shop4 ? 15 : 20;
      const time = sid === shop2 ? 25 : sid === shop3 ? 20 : sid === shop4 ? 35 : 45;
      insShopArea.run(sid, aid, fee, time);
    }
  }
  // shop4 also delivers to more areas
  for (const aid of [11,12,13,14,15,16,20,21,22,23]) insShopArea.run(shop4, aid, 20, 40);

  const insProduct = db.prepare(`INSERT INTO products (shop_id, name, description, price, image_url, image_thumb_url, is_available, is_offer, offer_price, sort_order)
    VALUES (?,?,?,?,?,?,?,?,?,?)`);

  // Zayed Style products
  const p = (shopId, name, desc, price, img, avail, offer, offerPrice, order) =>
    insProduct.run(shopId, name, desc, price, img, img, avail ? 1 : 0, offer ? 1 : 0, offerPrice, order);
  p(shop1,'قميص قطني كلاسيك','قميص قطني مريح مناسب للإطلالات اليومية.',399,'/seed/p-shirt.webp',1,1,329,1);
  p(shop1,'بنطال جينز عصري','جينز بقصة عصرية وخامة متينة.',549,'/seed/p-jeans.webp',1,0,null,2);
  p(shop1,'فستان صيفي أنيق','فستان خفيف بتصميم أنيق للمناسبات النهارية.',699,'/seed/p-dress.webp',1,1,599,3);
  p(shop1,'حذاء كاجوال','حذاء عملي مريح للاستخدام اليومي.',799,'/seed/p-shoes.webp',1,0,null,4);

  // Supermarket
  p(shop2,'لبن كامل الدسم 1 لتر','لبن طازج غني بالعناصر الغذائية.',32,'/seed/p-milk.webp',1,0,null,1);
  p(shop2,'أرز فاخر 1 كجم','أرز مصري فاخر حبة طويلة.',45,'/seed/p-rice.webp',1,1,39,2);
  p(shop2,'زيت عباد الشمس 1 لتر','زيت نقي مناسب للطهي اليومي.',78,'/seed/p-oil.webp',1,0,null,3);
  p(shop2,'سكر أبيض 1 كجم','سكر ناعم عالي الجودة.',38,'/seed/p-sugar.webp',1,0,null,4);
  p(shop2,'جبنة بيضاء 500 جم','جبنة طبيعية بطعم غني.',65,'/seed/p-cheese.webp',1,1,55,5);

  // Pharmacy
  p(shop3,'فيتامين سي 1000','مكمل غذائي لدعم المناعة - 20 قرص.',120,'/seed/p-vitc.webp',1,0,null,1);
  p(shop3,'واقي شمس SPF 50','حماية عالية للبشرة من أشعة الشمس.',280,'/seed/p-sunscreen.webp',1,1,240,2);
  p(shop3,'شامبو للعناية بالشعر','تنظيف لطيف وترطيب عميق للشعر.',145,'/seed/p-shampoo.webp',1,0,null,3);
  p(shop3,'كمامات طبية 50 قطعة','كمامات عالية الجودة للاستخدام اليومي.',85,'/seed/p-masks.webp',1,0,null,4);

  // Restaurant
  p(shop4,'شاورما دجاج سوري','شاورما دجاج متبلة تُقدَّم مع الثومية والمخلل.',95,'/seed/p-shawarma.webp',1,1,79,1);
  p(shop4,'فتة شاورما','فتة بالأرز والخبز المحمص مع قطع الشاورما.',135,'/seed/p-fatteh.webp',1,0,null,2);
  p(shop4,'مشاوي مشكلة','تشكيلة مشاوي فاخرة تكفي فردين.',320,'/seed/p-grill.webp',1,0,null,3);
  p(shop4,'كبة مقلية (6 قطع)','كبة شامية مقرمشة بحشوة لذيذة.',110,'/seed/p-kibbeh.webp',1,1,95,4);
  p(shop4,'عصير برتقال طازج','عصير طبيعي 100% بدون إضافات.',45,'/seed/p-juice.webp',1,0,null,5);

  const insBanner = db.prepare(`INSERT INTO banners (title, subtitle, image_url, cta_label, cta_link, sort_order, active) VALUES (?,?,?,?,?,?,?)`);
  insBanner.run('تسوّق من أفضل محلات الشيخ زايد', 'كل ما تحتاجه يصل إلى باب منزلك بسهولة وأمان.', '/seed/banner-1.webp', 'تصفّح المحلات', '#shops', 1, 1);
  insBanner.run('عروض مميزة من سوقنا', 'اكتشف عروض اليوم من محلاتك المفضلة في زايد.', '/seed/banner-2.webp', 'اكتشف العروض', '#offers', 2, 1);
  insBanner.run('خدمات ومنتجات في مكان واحد', 'من الطعام إلى الأدوية والموضة — كل شيء أقرب إليك.', '/seed/banner-3.webp', 'استكشف الأقسام', '#categories', 3, 1);
});

console.log('Seed completed successfully.');
