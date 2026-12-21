INSERT INTO categories (id, parent_id, slug, name_ar, name_en, image_url, sort_order, is_active, legacy_id) VALUES ('3424c31d-a989-84bb-109c-a40ca309b36f', NULL, 'lufy-tech', 'الخدمات التقنية | LUFY TECH', '', 'https://raw.githubusercontent.com/tecalwaqdi/Design-cloud/claude/lufy-store-cinematic-ad-2w7lpb/product-images/assets/tech_main.jpg', 99, 1, 'salla:c2079984017') ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, image_url=excluded.image_url, sort_order=excluded.sort_order, is_active=excluded.is_active;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, image_url, sort_order, is_active, legacy_id) VALUES ('d709440f-f92f-7a46-4cce-1719ff568ad2', NULL, 'hulk', 'اشتراكات هولك HULK', '', 'https://cdn.files.salla.network/other/596141193/8d3280a4-7854-4689-bc34-fc092f19b20d-original.jpeg', 1, 1, 'salla:c576095672') ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, image_url=excluded.image_url, sort_order=excluded.sort_order, is_active=excluded.is_active;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, image_url, sort_order, is_active, legacy_id) VALUES ('d70dd4e6-f00b-4733-2c58-130acb0bf63e', NULL, 'alqadi-4k', 'اشتراكات القاضي ALQadi 4K', '', 'https://cdn.files.salla.network/other/596141193/5f55cd1c-ee9f-4064-91b2-5e1e99740da1-original.jpeg', 2, 1, 'salla:c2083759289') ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, image_url=excluded.image_url, sort_order=excluded.sort_order, is_active=excluded.is_active;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, image_url, sort_order, is_active, legacy_id) VALUES ('39c5e257-efa9-7576-bea4-3bebc3c85037', NULL, 'snap-lufy-plus', 'سناب لوفي بلس', '', 'https://cdn.files.salla.network/other/596141193/656870cb-7190-41a6-8aa7-fd5071734f46-original.jpeg', 3, 0, 'salla:c835029062') ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, image_url=excluded.image_url, sort_order=excluded.sort_order, is_active=excluded.is_active;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, image_url, sort_order, is_active, legacy_id) VALUES ('b1579b8a-8f32-e797-5a46-49a44e69d69f', NULL, 'plus-apps', 'تطبيقات بلس', '', 'https://cdn.files.salla.network/other/596141193/2e95b9dd-23dc-4ebd-8185-b801acc11241-original.jpeg', 4, 0, 'salla:c478408057') ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, image_url=excluded.image_url, sort_order=excluded.sort_order, is_active=excluded.is_active;
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('da32cd31-d315-68db-e3e1-50f22a1a859f', 'service', 'active', 'website-store-integration-dashboard', 'تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم', 'موقع تعريفي احترافي لنشاطك التجاري من LUFY TECH، مربوط مع متجرك الإلكتروني، ومعه لوحة تحكم تدير منها محتوى موقعك بسهولة.

تشمل الخدمة:
• تصميم موقع تعريفي احترافي ومتجاوب مع الجوال والكمبيوتر.
• ربط الموقع مع المتاجر الإلكترونية.
• لوحة تحكم لإدارة محتوى الموقع.

السعر وطريقة الدفع:
• السعر الكامل للخدمة: 3000 ريال.
• أو على 3 دفعات، كل دفعة 1000 ريال (اطلب منتج «الدفعة الأولى»، ونرسل لك رابط الدفعتين الثانية والثالثة لاحقًا).

بعد الطلب نتواصل معك لمناقشة متطلبات مشروعك وتفاصيل التنفيذ.
للاستفسار: واتساب 0577118808.', 300000, NULL, 'manual', '[{"url": "https://raw.githubusercontent.com/tecalwaqdi/Design-cloud/claude/lufy-store-cinematic-ad-2w7lpb/product-images/assets/tech_main.jpg", "alt": "تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم"}]', 0, '143857752', 'salla:143857752', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('da32cd31-d315-68db-e3e1-50f22a1a859f', '3424c31d-a989-84bb-109c-a40ca309b36f');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('d6e39e91-7c16-4c30-2f4a-0ef1c5d4b137', 'service', 'hidden', 'website-payment-1', 'الدفعة الأولى — تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم', 'هذه الدفعة الأولى (1000 ريال) من خدمة تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم من LUFY TECH.

السعر الكامل للخدمة: 3000 ريال، على 3 دفعات (1000 ريال لكل دفعة).
بعد الدفع نتواصل معك لبدء العمل، ونرسل لك رابط الدفعة الثانية لاحقًا.
للاستفسار: واتساب 0577118808.', 100000, NULL, 'manual', '[{"url": "https://raw.githubusercontent.com/tecalwaqdi/Design-cloud/claude/lufy-store-cinematic-ad-2w7lpb/product-images/assets/tech_p1.jpg", "alt": "الدفعة الأولى — تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم"}]', 1, '1812372316', 'salla:1812372316', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('d6e39e91-7c16-4c30-2f4a-0ef1c5d4b137', '3424c31d-a989-84bb-109c-a40ca309b36f');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('1be1547c-12c2-4f90-1276-818b0a94a88e', 'service', 'hidden', 'website-payment-2', 'الدفعة الثانية — تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم', 'هذه الدفعة الثانية (1000 ريال) من خدمة تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم من LUFY TECH.

السعر الكامل للخدمة: 3000 ريال، على 3 دفعات (1000 ريال لكل دفعة).
خاصة بالعملاء الذين دفعوا الدفعات السابقة.
للاستفسار: واتساب 0577118808.', 100000, NULL, 'manual', '[{"url": "https://raw.githubusercontent.com/tecalwaqdi/Design-cloud/claude/lufy-store-cinematic-ad-2w7lpb/product-images/assets/tech_p2.jpg", "alt": "الدفعة الثانية — تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم"}]', 2, '197712222', 'salla:197712222', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('1be1547c-12c2-4f90-1276-818b0a94a88e', '3424c31d-a989-84bb-109c-a40ca309b36f');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('7950427f-9cd5-9965-243e-bf7c81a336f3', 'service', 'hidden', 'website-payment-3', 'الدفعة الثالثة — تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم', 'هذه الدفعة الثالثة (1000 ريال) من خدمة تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم من LUFY TECH.

السعر الكامل للخدمة: 3000 ريال، على 3 دفعات (1000 ريال لكل دفعة).
خاصة بالعملاء الذين دفعوا الدفعات السابقة.
للاستفسار: واتساب 0577118808.', 100000, NULL, 'manual', '[{"url": "https://raw.githubusercontent.com/tecalwaqdi/Design-cloud/claude/lufy-store-cinematic-ad-2w7lpb/product-images/assets/tech_p3.jpg", "alt": "الدفعة الثالثة — تصميم موقع تعريفي + ربط مع المتاجر + لوحة تحكم"}]', 3, '1429791322', 'salla:1429791322', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('7950427f-9cd5-9965-243e-bf7c81a336f3', '3424c31d-a989-84bb-109c-a40ca309b36f');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('c8ab43b1-2a3b-f3aa-0a67-7f2d4aa3a8fc', 'service', 'active', 'hulk-3-months', 'اشتراك هولك HULK – 3 أشهر', 'اشتراك هولك HULK – 3 أشهر

خيار مرن لمن يريد تجربة ترفيهية لمدة 3 أشهر مع شراء واضح ودعم مباشر من لوفي ستور.

مميزات الباقة
مدة الاشتراك: 3 أشهر.
محتوى متنوع وفق الباقة المتاحة من مزود الخدمة.
دعم مباشر عبر واتساب على 0577118808.
بعد الاشتراك

سيتم التواصل معك فور إتمام الاشتراك لتزويدك بتفاصيل الخدمة وبيانات التفعيل والتعليمات اللازمة.', 9800, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/products/596141193/46cd11ad-36ef-45ee-84d4-4e2b8f389733-original.jpeg", "alt": "اشتراك هولك HULK – 3 أشهر"}]', 4, '548302095', 'salla:548302095', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('c8ab43b1-2a3b-f3aa-0a67-7f2d4aa3a8fc', 'd709440f-f92f-7a46-4cce-1719ff568ad2');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('79c204bf-4b4f-c7f5-8828-e94f05e55c6b', 'service', 'active', 'hulk-6-months', 'اشتراك هولك HULK – 6 أشهر', 'اشتراك هولك HULK – 6 أشهر

باقة لمدة 6 أشهر مناسبة لمن يريد مدة أطول وتجربة شراء واضحة من لوفي ستور.

مميزات الباقة
مدة الاشتراك: 6 أشهر.
المحتوى المتاح يعتمد على الباقة المقدمة من مزود الخدمة.
دعم مباشر عبر واتساب على 0577118808.
بعد الاشتراك

سيتم التواصل معك فور إتمام الاشتراك لتزويدك بتفاصيل الخدمة وبيانات التفعيل والتعليمات اللازمة.', 14900, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/products/596141193/bbcb8ee1-4f4b-4b17-b11a-fb0baa7a0514-original.jpeg", "alt": "اشتراك هولك HULK – 6 أشهر"}]', 5, '347464185', 'salla:347464185', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('79c204bf-4b4f-c7f5-8828-e94f05e55c6b', 'd709440f-f92f-7a46-4cce-1719ff568ad2');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('d7307a39-b072-864d-3d0c-aa718056fb7b', 'service', 'active', 'hulk-12-months', 'اشتراك هولك HULK – 12 شهر', 'اشتراك هولك HULK – 12 شهر

الباقة السنوية لمن يريد مدة أطول وقيمة أفضل طوال العام من لوفي ستور.

مميزات الباقة
مدة الاشتراك: 12 شهرًا.
المحتوى المتاح يعتمد على الباقة المقدمة من مزود الخدمة.
دعم مباشر عبر واتساب على 0577118808.
بعد الاشتراك

سيتم التواصل معك فور إتمام الاشتراك لتزويدك بتفاصيل الخدمة وبيانات التفعيل والتعليمات اللازمة.', 19600, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/products/596141193/9bbfb529-0caa-4cd8-8d72-4d1f47215679-original.jpeg", "alt": "اشتراك هولك HULK – 12 شهر"}]', 6, '813641723', 'salla:813641723', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('d7307a39-b072-864d-3d0c-aa718056fb7b', 'd709440f-f92f-7a46-4cce-1719ff568ad2');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('bdb5793c-7727-c3f9-edbe-4fd71ae2603b', 'service', 'active', 'alqadi-4k-6-months', 'اشتراك القاضي ALQadi 4K – 6 أشهر', 'اشتراك القاضي ALQadi 4K لمدة 6 أشهر.

سيتم التواصل معك فور إتمام الاشتراك لتزويدك بتفاصيل الخدمة وبيانات التفعيل والتعليمات اللازمة.', 6900, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/products/596141193/51f86289-e75f-4faa-b24a-da94956f4576-original.jpeg", "alt": "اشتراك القاضي ALQadi 4K – 6 أشهر"}]', 7, '954770860', 'salla:954770860', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('bdb5793c-7727-c3f9-edbe-4fd71ae2603b', 'd70dd4e6-f00b-4733-2c58-130acb0bf63e');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('70508db6-fd32-1cb0-d45a-975137241395', 'service', 'active', 'alqadi-4k-15-months', 'اشتراك القاضي ALQadi 4K – سنة + 3 أشهر (15 شهرًا)', 'اشتراك القاضي ALQadi 4K لمدة 15 شهرًا مع محتوى متنوع وفق الباقة المتاحة من مزود الخدمة.

سيتم التواصل معك فور إتمام الاشتراك لتزويدك بتفاصيل الخدمة وبيانات التفعيل والتعليمات اللازمة.', 9900, NULL, 'manual', '[{"url": "https://cdn.salla.sa/ABzpQp/b939566d-fbc9-481a-b540-4d873f97aa2b-500x383.86524822695-HWi14Qjeb598abfU4AsOl8oXPIffyYLiSVHEImul.jpg", "alt": "اشتراك القاضي ALQadi 4K – سنة + 3 أشهر (15 شهرًا)"}]', 8, '1862502051', 'salla:1862502051', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('70508db6-fd32-1cb0-d45a-975137241395', 'd70dd4e6-f00b-4733-2c58-130acb0bf63e');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('cb849a42-c3a2-d37a-6ca4-a4962a93283d', 'service', 'active', 'alqadi-4k-1-year-2-devices', 'اشتراك القاضي ALQadi 4K - سنة لجهازين بجودة فائقة', 'يمنحك اشتراك القاضي ALQadi 4K محتوى متنوعًا بجودة 4K عالية.

مدة الاشتراك سنة كاملة لجهازين مختلفين.

سيتم التواصل معك فور إتمام الاشتراك لتزويدك بتفاصيل الخدمة وبيانات التفعيل والتعليمات اللازمة.', 13600, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/products/596141193/d4357acb-a2dd-40a9-833a-872ef75d0feb-original.jpeg", "alt": "اشتراك القاضي ALQadi 4K - سنة لجهازين بجودة فائقة"}]', 9, '179684525', 'salla:179684525', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('cb849a42-c3a2-d37a-6ca4-a4962a93283d', 'd70dd4e6-f00b-4733-2c58-130acb0bf63e');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('0af0df64-86f3-5932-fcf4-bed7effe392e', 'service', 'hidden', 'snap-lufy-plus-1-year', 'اشتراك سناب لوفي بلس – سنة (لأول اشتراك فقط)', 'اشتراك سناب لوفي بلس لمدة سنة — 49 ريالًا

شرط أساسي: هذا الاشتراك مخصص للحسابات التي لم يسبق لها الاشتراك في Snapchat+ أو استخدام تجربة مجانية.

قبل الدفع: تأكد أن هذا أول اشتراك سناب بلس على حسابك. إذا سبق لك الاشتراك أو لم تكن متأكدًا، لا تُكمل الطلب وتواصل مع الدعم أولًا.

إقرار العميل المطلوب: أؤكد أن هذه أول مرة أشترك فيها في Snapchat+ على هذا الحساب، ولم أستخدم تجربة مجانية من قبل.

ملاحظة: الإقرار وحده لا يثبت أهلية الحساب تقنيًا؛ يُرجى التحقق من الأهلية قبل التفعيل.', 4900, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/other/596141193/ffc289ca-b45f-4893-b85e-5ff6a3ebb581-original.jpeg", "alt": "اشتراك سناب لوفي بلس – سنة (لأول اشتراك فقط)"}]', 10, '293713253', 'salla:293713253', 1797839322730, 1797839322730) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, images=excluded.images, status=excluded.status, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('0af0df64-86f3-5932-fcf4-bed7effe392e', '39c5e257-efa9-7576-bea4-3bebc3c85037');
INSERT INTO coupons (id, code, kind, value, note, is_active, created_at) VALUES ('81eaa3b8-d8ef-f5ea-e88e-af144a62023b', 'LUFY10', 'percent', 10, 'كود خصم 10% للمتابعين', 1, 1797839322730) ON CONFLICT(code) DO NOTHING;
INSERT INTO settings (key, value, updated_at) VALUES ('theme', '{"storeName": {"ar": "لوفي ستور", "en": "LUFY STORE"}, "tagline": "اشتراكات رقمية وخدمات تقنية", "logoUrl": "https://cdn.files.salla.network/other/596141193/ffc289ca-b45f-4893-b85e-5ff6a3ebb581-original.jpeg", "whatsapp": "966577118808", "fontFamily": "IBM Plex Sans Arabic", "home": {"showTrustStrip": false}, "footerText": "لوفي ستور LUFY STORE متجر للاشتراكات والخدمات الرقمية في السعودية: اشتراكات رقمية، وخدمات LUFY TECH للمواقع والمتاجر، مع دعم مباشر عبر واتساب وتجربة شراء سهلة وآمنة.", "announcement": {"enabled": true, "text": "🎁 كود LUFY10 — خصم 10% على طلبك\n💬 دعم مباشر عبر واتساب 0577118808", "bgColor": "#7C3AED", "textColor": "#FFFFFF", "coupon": "LUFY10"}}', 1797839322730) ON CONFLICT(key) DO NOTHING;
INSERT INTO audit_log (actor_type, actor_name, action, entity_type, after, created_at) VALUES ('system', 'استيراد لوفي', 'import.lufy_products', 'product', '{"products": 11, "categories": 5}', 1797839322730);
