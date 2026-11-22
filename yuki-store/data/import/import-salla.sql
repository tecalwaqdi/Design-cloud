INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('2be3b3d3-2bae-586d-6e8d-9e538d986a23', NULL, 'البرمجة-والتصميم', 'البرمجة والتصميم', '', 60, 1, 'salla:البرمجة والتصميم') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('60a66e1c-fc67-a072-e5cf-6be63d9d039c', NULL, 'قسم-خاص-لـ-سوشل-ميديا', 'قسم خاص لـ سوشل ميديا', '', 50, 1, 'salla:قسم خاص لـ سوشل ميديا') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('299c3079-6b13-9eff-fb4c-cf9d1168b71d', '60a66e1c-fc67-a072-e5cf-6be63d9d039c', 'انستقرام', 'انستقرام', '', 52, 1, 'salla:قسم خاص لـ سوشل ميديا > انستقرام') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('ce7e6554-e1c6-2123-9244-863e1c87cfdf', '60a66e1c-fc67-a072-e5cf-6be63d9d039c', 'تيك-توك', 'تيك توك', '', 53, 1, 'salla:قسم خاص لـ سوشل ميديا > تيك توك') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('2805b214-0049-0a84-3ff6-f09df9136b55', '60a66e1c-fc67-a072-e5cf-6be63d9d039c', 'تويتر-x', 'تويتر x', '', 54, 1, 'salla:قسم خاص لـ سوشل ميديا > تويتر x') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('5451b42f-6367-752d-4e82-2f54a8364985', '60a66e1c-fc67-a072-e5cf-6be63d9d039c', 'سناب-شات', 'سناب شات', '', 55, 1, 'salla:قسم خاص لـ سوشل ميديا > سناب شات') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('978e045f-71ce-471a-f42f-b64dc42ec115', NULL, 'اشتراك-متجر-تطبيقات-بلس', 'اشتراك متجر تطبيقات بلس', '', 30, 1, 'salla:اشتراك متجر تطبيقات بلس') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('46f33ef6-fa25-8f64-4166-e0f0a3ae6de1', '978e045f-71ce-471a-f42f-b64dc42ec115', 'تطبيقات-بلس-للاندرويد', 'تطبيقات بلس للاندرويد', '', 37, 1, 'salla:اشتراك متجر تطبيقات بلس > تطبيقات بلس للاندرويد') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('43ef8812-7208-cd10-2fe9-71b18a7ca434', '978e045f-71ce-471a-f42f-b64dc42ec115', 'تطبيقات-بلس-للايفون', 'تطبيقات بلس للايفون', '', 38, 1, 'salla:اشتراك متجر تطبيقات بلس > تطبيقات بلس للايفون') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('2dbdd447-53d8-33c3-099d-d37e11f20b7b', '978e045f-71ce-471a-f42f-b64dc42ec115', 'تطبيقات-بلس-للايباد', 'تطبيقات بلس للايباد', '', 39, 1, 'salla:اشتراك متجر تطبيقات بلس > تطبيقات بلس للايباد') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('52581958-5766-5b02-11d9-dd20f9c454b4', NULL, 'الباقات-الترفيهيه', 'الباقات الترفيهيه', '', 0, 1, 'salla:الباقات الترفيهيه') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('89c20ed9-b7ef-62b6-c3ce-accdb0e1aa78', '52581958-5766-5b02-11d9-dd20f9c454b4', 'سمارترز', 'سمارترز', '', 1, 1, 'salla:الباقات الترفيهيه > سمارترز') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('5e068594-cce9-449c-dc99-85c1cc103a67', '52581958-5766-5b02-11d9-dd20f9c454b4', 'هولـك-hulk', 'هولـك HULK', '', 2, 1, 'salla:الباقات الترفيهيه > هولـك HULK') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('4c803045-0cbb-d83d-a1bb-5ab5d287a8ae', NULL, 'سناب-يوكي-بلس', 'سناب يوكي بلس', '', 40, 1, 'salla:سناب يوكي بلس') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('4a64de99-89de-68ee-fddb-b3c6c9e95079', NULL, 'اشتراك-فالكون-falcon', 'اشتراك فالكون FALCON', '', 10, 1, 'salla:اشتراك فالكون FALCON') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO categories (id, parent_id, slug, name_ar, name_en, sort_order, is_active, legacy_id) VALUES ('f90005a8-dfd0-4d9d-e74f-37545547d425', NULL, 'اشتراك-تايقر-tager', 'اشتراك تايقر TAGER', '', 20, 1, 'salla:اشتراك تايقر TAGER') ON CONFLICT(id) DO UPDATE SET parent_id=excluded.parent_id, name_ar=excluded.name_ar, sort_order=excluded.sort_order;
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('d2b3f289-44eb-9c58-be1f-1f6bc79c2e8a', 'service', 'hidden', 'برمجة-وتطوير-المواقع-الإلكترونية', 'برمجة وتطوير المواقع الإلكترونية', '', 25000, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/ea9dbb96-fc45-4d0c-bb94-c3e635934571-736x1000-2RJIniWV94Ya7jyop2QZUcD4ZJOMQ6Ll0bmreAQm.png", "alt": "برمجة وتطوير المواقع الإلكترونية"}]', '', '[]', '[]', 0, '863699015', 'salla:p863699015', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('d2b3f289-44eb-9c58-be1f-1f6bc79c2e8a', '2be3b3d3-2bae-586d-6e8d-9e538d986a23');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('2368b73b-84f8-3656-2438-ab735cb9437f', 'service', 'hidden', 'تصميم-المواقع-الإلكترونية', 'تصميم المواقع الإلكترونية', '', 15000, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/9d9b7ea7-d3a6-4c66-8eb5-a060b43fe702-1000x1000-wLS3DPJE9QFLHgqcD5uzFhzwqd8JggAf5ENmKb47.jpg", "alt": "تصميم المواقع الإلكترونية"}]', '', '[]', '[]', 1, '472454984', 'salla:p472454984', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('2368b73b-84f8-3656-2438-ab735cb9437f', '2be3b3d3-2bae-586d-6e8d-9e538d986a23');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('4cc9d7f6-10d1-145e-d5b8-2e81c922342e', 'service', 'active', 'زيادة-المشاهدات-في-الانستقرام', 'زيادة المشاهدات في الانستقرام', 'هل يوجد تعويض في حال نقص المتابعين؟ نعم، التعويض متاح في حال فقدان جميع المتابعين ولمرة واحدة فقط، ولا يوجد تعويض في حال فقدان جزء منهم.في مده ضمان 30 يوم
إذا كنت ترغب في تعزيز تفاعل محتواك والوصول إلى جمهور أكبر، فإن خدمة زيادة المشاهدات في الانستقرام هي خيارك الأمثل لرفع مستوى حسابك. نحن نوفر لك حلولاً فعالة تساهم في زيادة عدد المشاهدات في الانستقرام بأسلوب احترافي وآمن.
لماذا تعتبر خدمتنا الأفضل لـ زيادة المشاهدات في الانستقرام؟
عندما تبحث عن افضل موقع لزيادة مشاهدات الانستقرام، فإننا نضمن لك سرعة التنفيذ والجودة المطلوبة. تتميز خدمتنا لـ زيادة المشاهدات في الانستقرام بالآتي:
سرعة البدء: يتم التنفيذ بعد الطلب من 12 إلى 72 ساعة.
شرط أساسي: يرجى التأكد من أن حسابك في انستقرام عام.
تعد هذه الخدمة ركيزة أساسية لكل من يطمح لـ زيادة عدد المشاهدات في الانستقرام بشكل مستمر.
تفاصيل خدمة زيادة المشاهدات في الانستقرام وسياسة الضمان :
نحرص على الشفافية في تقديم خدماتنا لضمان رضاك عند زيادة عدد المشاهدات في الانستقرام:
سياسة التعويض: التعويض يكون في حال فقدك لجميع المشاهدات ولمرة واحدة فقط.
ملاحظة هامة: إذا فقدت جزءاً من المشاهدات لا يكون فيه تعويض.
نحن نلتزم بتقديم الجودة التي تجعلنا نصنف كـ افضل موقع لزيادة مشاهدات الانستقرام في السوق.
أسئلة شائعة حول زيادة المشاهدات في الانستقرام :
متى يبدأ تنفيذ طلب زيادة المشاهدات؟ يبدأ التنفيذ بعد إتمام الطلب في فترة تتراوح بين 12 إلى 72 ساعة.
ما هي الشروط الأساسية لتنفيذ الخدمة؟ يجب التأكد من أن حسابك في انستقرام عام حتى تتمكن الخدمة من الوصول.
هل يوجد تعويض في حال نقص المشاهدات؟ التعويض متاح فقط عند فقدان جميع المشاهدات ولمرة واحدة فقط.
إلى جانب خدمات الانستقرام، يمكنك استكشاف اشتراكاتنا التلفزيونية المميزة عبر yuki-store ، لا تدع محتواك يمر دون أن يراه الجميع، ارتقِ بحسابك الآن!
للمزيد من خدماتنا المشابهة :
زيادة متابعين ( اضافات ) سناب شات
زيادة مشاهدات التيك توك', 2600, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/47ef52bf-cb1f-4552-ab6c-6183a2fd9b9f-1000x1000-w79Ia8bNK5she0jtjHkeRVoXALQYaplw0Jo105gC.jpg", "alt": "زيادة المشاهدات في الانستقرام"}]', 'اختر العدد المطلوب', '[{"id": "bbab905e", "label": "10 الاف مشاهدة", "priceHalalas": 2600, "compareAtHalalas": null}, {"id": "86384bd8", "label": "20 الف مشاهدة", "priceHalalas": 3500, "compareAtHalalas": null}, {"id": "c6c659c9", "label": "30 الف مشاهدة", "priceHalalas": 4400, "compareAtHalalas": null}, {"id": "e9380409", "label": "50 الف مشاهدة", "priceHalalas": 5600, "compareAtHalalas": null}, {"id": "ad35b148", "label": "100 الف مشاهدة", "priceHalalas": 9400, "compareAtHalalas": null}]', '[{"id": "link", "label": "رابط المنشور أو المقطع", "required": true, "placeholder": "https://instagram.com/…"}]', 2, '1975803194', 'salla:p1975803194', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('4cc9d7f6-10d1-145e-d5b8-2e81c922342e', '60a66e1c-fc67-a072-e5cf-6be63d9d039c');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('4cc9d7f6-10d1-145e-d5b8-2e81c922342e', '299c3079-6b13-9eff-fb4c-cf9d1168b71d');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('1d872aff-31b5-ad4f-623c-a3b9048009cb', 'service', 'active', 'زيادة-لايكات-الانستقرام', 'زيادة لايكات الانستقرام', 'هل يوجد تعويض في حال نقص المتابعين؟ نعم، التعويض متاح في حال فقدان جميع المتابعين ولمرة واحدة فقط، ولا يوجد تعويض في حال فقدان جزء منهم.في مده ضمان 30 يوم
هل تطمح لزيادة التفاعل على منشوراتك وجعلها تتصدر واجهة الانستقرام؟ إن خدمة زيادة لايكات الانستقرام تمنحك الدفعة القوية التي يحتاجها حسابك للظهور بشكل أكبر أمام الجمهور.
تعرف على أهمية زيادة لايكات الانستقرام لتطوير حسابك :
نحن نوفر لك حلولاً احترافية تضمن نتائج ملموسة، حيث تعتبر زيادة لايكات انستقرام ركيزة أساسية لكل من يطمح لزيادة التفاعل. إذا كنت تبحث عن افضل مواقع زيادة لايكات انستقرام، فنحن وجهتك الموثوقة لتقديم خدمات ذات جودة عالية واستقرار ممتاز.
مميزات خدمة زيادة لايكات الانستقرام وضمان الجودة :
عند اختيارك للخدمة ، فإننا نضمن لك:
تنفيذ فوري للخدمة في مدة تتراوح من 12 إلى 72 ساعة.
جودة لايكات ممتازة واستقرار عالٍ بدون نقص.
الخدمة آمنة تماماً، مع تعويض لمدة 30 يوماً في حال حدوث أي نقص لا قدر الله.
سياسة التعويض في خدمة زيادة لايكات الانستقرام :
نحرص على الشفافية التامة في تقديم خدمات زيادة لايكات انستقرام :
التعويض يكون في حال فقدك لجميع اللايكات ولمرة واحدة فقط.
إذا فقدت جزءاً من اللايكات لا يكون فيه تعويض.
أسئلة شائعة حول زيادة لايكات الانستقرام :
ما هي متطلبات تنفيذ خدمة زيادة لايكات انستقرام؟ يرجى إضافة رابط الصورة أو الفيديو في وصف الخدمة مع اختيار العدد المطلوب، كما يجب إبقاء الحساب عاماً حتى اكتمال الدعم.
هل تقدمون ضماناً ضد النقص؟ نعم، الخدمة آمنة تماماً مع تعويض لمدة 30 يوماً في حال حدوث أي نقص.
هل يمكنني الاعتماد عليكم كأحد افضل مواقع زيادة لايكات انستقرام؟ نحن نسعى دائماً لتقديم أعلى معايير الجودة والاستقرار لتكون خيارك الأفضل.
لا تجعل منشوراتك تمر دون تفاعل، اجعلها محط الأنظار الآن!
انطلق نحو الشهرة وحقق أهدافك مع yuki-store ؛ اطلب خدمتك الآن وكن في قلب الحدث!
يمكنك استكشاف باقات زيادة المتابعين في تطبيقات اخري مثل زيادة متابعين ( اضافات ) سناب شات .', 1000, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/63f5a05c-27bb-4adb-ac3e-1f1446341f17-1000x1000-1NOhz1NLp4NMkLS5YMBUkLrI4ma89rJ7YMdEr1UM.jpg", "alt": "زيادة لايكات الانستقرام"}]', 'اختر العدد المطلوب', '[{"id": "fdc48b49", "label": "الف لايك انستقرام", "priceHalalas": 1000, "compareAtHalalas": null}, {"id": "95c31350", "label": "5 الاف لايك انستقرام", "priceHalalas": 3600, "compareAtHalalas": null}, {"id": "8a2e1ea2", "label": "10 الاف لايك انستقرام", "priceHalalas": 7400, "compareAtHalalas": null}, {"id": "9a0a1de3", "label": "20 الاف لايك انستقرام", "priceHalalas": 14900, "compareAtHalalas": null}]', '[{"id": "link", "label": "رابط الصورة أو الفيديو", "required": true, "placeholder": "https://instagram.com/…"}]', 3, '2146499259', 'salla:p2146499259', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('1d872aff-31b5-ad4f-623c-a3b9048009cb', '60a66e1c-fc67-a072-e5cf-6be63d9d039c');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('1d872aff-31b5-ad4f-623c-a3b9048009cb', '299c3079-6b13-9eff-fb4c-cf9d1168b71d');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('6adbc6f2-0dd0-784d-d582-437715cc81df', 'service', 'active', 'زيادة-متابعين-انستقرام', 'زيادة متابعين انستقرام', 'هل يوجد تعويض في حال نقص المتابعين؟ نعم، التعويض متاح في حال فقدان جميع المتابعين ولمرة واحدة فقط، ولا يوجد تعويض في حال فقدان جزء منهم.في مده ضمان 30 يوم
إذا كنت تسعى لتعزيز تواجدك الرقمي وبناء قاعدة جماهيرية قوية، فإن زيادة متابعين انستقرام هي خطوتك الأولى نحو النجاح. نحن نوفر لك تجربة احترافية تضمن لك زيادة عدد المتابعين في الانستقرام بشكل آمن وفعال. سواء كنت تطمح للتأثير الشخصي أو نمو عملك التجاري.
لماذا اختيارنا لـ زيادة متابعين انستقرام هو القرار الصحيح؟
نحن نتميز بتقديم خدمات سريعة وذات جودة عالية تجعلنا الوجهة الأولى لكل من يرغب في شراء فلورز انستقرام. تضمن لك خدمتنا:
سرعة التنفيذ: تبدأ مدة الطلب من بعد عملية الدفع وتستغرق حتى 72 ساعة.
أمان الحساب: نحن نتبع معايير دقيقة تضمن حماية حسابك أثناء عملية زيادة المتابعين في الانستقرام.
جودة الخدمة: نعمل على تقديم متابعين حقيقيين لتعزيز التفاعل على بروفايلك.
بفضل زيادة متابعين انستقرام، ستلاحظ فرقاً في نمو حسابك وتفاعله.
تعليمات هامة لضمان النجاح :
للحصول على أفضل النتائج، يرجى الالتزام بالتعليمات التالية:
يرجى التأكد أن الحساب عام وليس خاص.
لا تقم بتكرار الطلب لحين أن يتم الدعم.
التزامك بهذه التعليمات يضمن سير عملية زيادة متابعين انستقرام دون أي تأخير أو مشاكل فنية.
سياسة الضمان والتعويض في خدمة زيادة متابعين انستقرام :
نحن نهتم برضاكم التام عن الخدمة المقدمة، ولذلك نوضح سياسة التعامل مع النقص:
كيف يتم التعامل مع حالات نقص المتابعين؟ التعويض يكون في حال فقدك لجميع المتابعين ولمرة واحدة فقط.
هل يوجد تعويض إذا نقص جزء من المتابعين؟ إذا فقدت جزءاً من المتابعين لا يكون هناك تعويض.
لا تدع فرصتك في البروز تضيع، ابدأ الآن في تطوير حسابك بطلب الخدمة وتحويل بروفايلك إلى منصة جذب تفاعلية ومؤثرة.
انضم لآلاف الناجحين الذين اختاروا التميز، وامنح حسابك دفعة قوية نحو القمة اليوم مع yuki-store !
للمزيد من خدماتنا:
تيك توك
تويتر x', 2400, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/42163f27-5ceb-4ce6-8bcf-f64c44dd1a9c-1000x1000-OA61OJfbKF08pu6fP5CCFrWU47OE3w3mzyCjKIvw.jpg", "alt": "زيادة متابعين انستقرام"}]', 'اختر العدد المطلوب', '[{"id": "af90d134", "label": "500 متابع انستقرام", "priceHalalas": 2400, "compareAtHalalas": null}, {"id": "6dfcb92c", "label": "1 الف متابع انستقرام", "priceHalalas": 2900, "compareAtHalalas": null}, {"id": "e5e48827", "label": "5 الاف متابع انستقرام", "priceHalalas": 9700, "compareAtHalalas": null}, {"id": "7c3a80b3", "label": "10 الاف متابع انستقرام", "priceHalalas": 15400, "compareAtHalalas": null}, {"id": "dd397e6c", "label": "25 الف متابع انستقرام", "priceHalalas": 29900, "compareAtHalalas": null}]', '[{"id": "link", "label": "اسم المستخدم أو رابط الحساب", "required": true, "placeholder": "@username"}]', 4, '566573594', 'salla:p566573594', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('6adbc6f2-0dd0-784d-d582-437715cc81df', '60a66e1c-fc67-a072-e5cf-6be63d9d039c');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('6adbc6f2-0dd0-784d-d582-437715cc81df', '299c3079-6b13-9eff-fb4c-cf9d1168b71d');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('cb0885ac-d281-b5b5-5132-d87edbda2fbe', 'service', 'active', 'زيادة-لايكات-التيك-توك', 'زيادة لايكات التيك توك', 'هل يوجد تعويض في حال نقص المتابعين؟ نعم، التعويض متاح في حال فقدان جميع المتابعين ولمرة واحدة فقط، ولا يوجد تعويض في حال فقدان جزء منهم.في مده ضمان 30 يوم
إذا كنت ترغب في رفع مستوى التفاعل على مقاطع الفيديو الخاصة بك، فإن اختيار خدمة زيادة لايكات التيك توك يمنحك الدفعة القوية التي يحتاجها حسابك للظهور بشكل أكبر أمام الجمهور. نحن نوفر لك حلولاً احترافية وسريعة تضمن لك نتائج ملموسة لتعزيز حضورك الرقمي.
تعرف على أهمية زيادة لايكات التيك توك لتطوير حسابك :
ان زيادة اللايكات على تيك توك يساهم في إعطاء انطباع إيجابي للمتابعين الجدد، مما يجعل محتواك أكثر جاذبية وموثوقية في أعين المستخدمين. نحن نقدم لك خدمات متميزة تضمن لك جودة عالية ، مع ضمان الخصوصية والأمان التام.
مميزات خدمة زيادة لايكات التيك توك الاحترافية :
عند اختيارك لخدمة تزويد لايكات التيك توك، فإننا نضمن لك تجربة متكاملة:
لا نحتاج لكلمة المرور (خصوصية 100٪).
مدة التنفيذ خلال 24 ساعة من طلب الخدمة (حسب العدد المطلوب).
جميع اللايكات تأتي من حسابات حقيقية ونشطة.
نقدم أرخص لايكات تيك توك فوري بجودة عالية.
نضمن حصولك على اللايكات المطلوبة بالكامل.
خطوات بسيطة وسريعة عند شراء اللايكات من المتجر.
الخدمة تتم بطريقة آمنة (100٪).
فريق دعم محترف متاح للإجابة على استفساراتك ومساعدتك.
تسليم الخدمة من بعد الدفع إلى 72 ساعة.
سياسة التعويض والشروط عند شراء لايكات تيك توك :
نحرص على الشفافية في تقديم خدماتنا:
التعويض يكون في حال فقدك لجميع اللايكات ولمرة واحدة فقط.
إذا فقدت جزءاً من اللايكات لا يكون فيه تعويض.
يجب أن يكون الحساب عاماً وليس خاصاً لتفعيل الخدمة.
في حال عدم تنفيذ الشروط المطلوبة سيتم إيقاف الخدمة دون تعويض.
أسئلة شائعة حول زيادة لايكات التيك توك :
هل أحتاج لإعطاء كلمة المرور الخاصة بحسابي؟ لا، نحن لا نحتاج لكلمة المرور لضمان خصوصيتك وأمان حسابك.
ما هي الشروط الأساسية لتنفيذ الخدمة؟ يجب أن يكون الحساب عاماً وليس خاصاً، وإلا سيتم إيقاف الخدمة دون تعويض.
هل يتوفر تعويض في حال نقص اللايكات؟ التعويض متاح فقط في حال فقدان جميع اللايكات ولمرة واحدة فقط.
لا تجعل فيديوهاتك تمر دون تفاعل، اجعلها محط الأنظار الآن!
انطلق نحو الشهرة وحقق أهدافك مع yuki-store ؛ اطلب خدمتك الآن وكن في قلب الحدث!
للمزيد من خدماتنا:
زيادة مشاهدات الانستقرام
زيادة لايكات التيك توك', 1100, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/f4f0faf7-d53e-4a2c-a559-c5781da5fe89-1000x1000-Gl5GzGGljUDF4smDjfRs6uChrP9lX88YkLVxXyQP.jpg", "alt": "زيادة لايكات التيك توك"}]', 'اختر العدد المطلوب', '[{"id": "da85abc8", "label": "الف لايك تيك توك", "priceHalalas": 1100, "compareAtHalalas": null}, {"id": "ef03eb14", "label": "5 الالف لايك تيك توك", "priceHalalas": 3000, "compareAtHalalas": null}, {"id": "3f9cca1d", "label": "10 الالف لايك تيك توك", "priceHalalas": 5900, "compareAtHalalas": null}]', '[{"id": "link", "label": "رابط الفيديو", "required": true, "placeholder": "https://tiktok.com/@…/video/…"}]', 5, '1067347154', 'salla:p1067347154', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('cb0885ac-d281-b5b5-5132-d87edbda2fbe', '60a66e1c-fc67-a072-e5cf-6be63d9d039c');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('cb0885ac-d281-b5b5-5132-d87edbda2fbe', 'ce7e6554-e1c6-2123-9244-863e1c87cfdf');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('d92f7f1e-b4b5-ac42-ba8c-61ea09311652', 'service', 'active', 'زيادة-مشاهدات-التيك-توك', 'زيادة مشاهدات التيك توك', 'هل يوجد تعويض في حال نقص المتابعين؟ نعم، التعويض متاح في حال فقدان جميع المتابعين ولمرة واحدة فقط، ولا يوجد تعويض في حال فقدان جزء منهم.في مده ضمان 30 يوم
هل سئمت من نشر مقاطع مميزة دون الحصول على التفاعل الذي تستحقه؟ إذا كنت تبحث عن موقع زيادة مشاهدات التيك توك يمنح حسابك دفعة قوية وآمنة، فقد وصلت إلى المكان الصحيح!
مميزات خدمة زيادة مشاهدات التيك توك من يوكي ستور :
جودة عالية وآمنة: نقدم مشاهدات تيك توك حقيقية وفعالة لحسابك متوافقة مع خوارزميات المنصة.
سرعة فائقة في التنفيذ: تبدأ الخدمة خلال ساعتين إلى 72 ساعة كحد أقصى (حسب الكمية المطلوبة).
ضمان التعويض الموثوق: نلتزم بتقديم خدمة مضمونة؛ حيث يتم التعويض لمرة واحدة فقط في حال حدوث أي نقص في المشاهدات لضمان حقك كاملاً.
دعم فني متواصل: فريقنا متاح لمتابعة طلبك والإجابة على استفساراتك على مدار 24 ساعة.
شروط وملاحظات هامة :
لضمان وصول المشاهدات عبر موقع زيادة مشاهدات التيك توك الخاص بنا بشكل سليم وكامل، يرجى مراعاة التالي قبل الطلب:
حساب عام: يجب أن يكون حسابك على تيك توك "عاماً" وليس خاصاً (Private) قبل وأثناء التنفيذ.
عدم تغيير اسم المستخدم: يرجى عدم تعديل الـ Username الخاص بحسابك حتى يكتمل الطلب تماماً.
نصيحة لانتشار جبار: للحصول على تفاعل متكامل وحساب قوي، يمكنك الاستفادة أيضاً من خدمة زيادة لايكات التيك توك حقيقية 100% المتوفرة في متجر يوكي بجانب المشاهدات!
الأسئلة الشائعة حول زيادة مشاهدات التيك توك :
ما الذي يجعل يوكي ستور أفضل موقع تزويد مشاهدات التيك توك؟
نتميز بالسرعة، والأمان الكامل على الحسابات، مع تقديم ضمان تعويض في حال النقص، بالإضافة إلى خدمة عملاء تعمل على مدار الساعة لدعمك.
هل زيادة مشاهدات التيك توك آمنة ولا تسبب حظر الحساب؟
نعم، كأفضل موقع زيادة مشاهدات التيك توك، نتبع طرقاً آمنة تماماً ومطابقة لسياسات المنصة لضمان سلامة حسابك بنسبة 100%.
كم يستغرق بدء تنفيذ الطلب بعد الدفع؟
يبدأ العمل على طلبك فوراً وخلال ساعتين ويمتد إلى 72 ساعة كحد أقصى بناءً على حجم الكمية التي تختارها.
لا تجعل فيديوهاتك تمر دون تفاعل، اجعلها محط الأنظار الآن!
انطلق نحو الشهرة وحقق أهدافك مع yuki-store , اطلب خدمتك الآن وكن في قلب الحدث!
للمزيد من الخدمات المشابهة :
زيادة مشاهدات الانستقرام
زيادة اللايكات في منصة X', 1500, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/f647ac82-b428-4dfc-91cd-f9549462269c-1000x1000-WQGTNb68AhhnliXT7bPTmJQ8QcUIisZVnl0MfIYH.jpg", "alt": "زيادة مشاهدات التيك توك"}]', 'اختر العدد المطلوب', '[{"id": "83ede6ce", "label": "10 الالف مشاهدة", "priceHalalas": 1500, "compareAtHalalas": null}, {"id": "04124b3d", "label": "50 الف مشاهدة", "priceHalalas": 3900, "compareAtHalalas": null}, {"id": "dae61df2", "label": "100 الف مشاهدة", "priceHalalas": 6900, "compareAtHalalas": null}]', '[{"id": "link", "label": "رابط الفيديو", "required": true, "placeholder": "https://tiktok.com/@…/video/…"}]', 6, '1042670666', 'salla:p1042670666', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('d92f7f1e-b4b5-ac42-ba8c-61ea09311652', '60a66e1c-fc67-a072-e5cf-6be63d9d039c');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('d92f7f1e-b4b5-ac42-ba8c-61ea09311652', 'ce7e6554-e1c6-2123-9244-863e1c87cfdf');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('64beaf56-ca15-683a-bbbf-897c271a9d6f', 'service', 'active', 'زيادة-رتويت-تويتر-منصة-x', 'زيادة رتويت تويتر (منصة X)', 'هل يوجد تعويض في حال نقص المتابعين؟ نعم، التعويض متاح في حال فقدان جميع المتابعين ولمرة واحدة فقط، ولا يوجد تعويض في حال فقدان جزء منهم.في مده ضمان 30 يوم
هل تطمح لانتشار أوسع لتغريداتك وتفاعل حقيقي يعزز من حضورك الرقمي؟ مع خدمة زيادة رتويت تويتر ، نضع بين يديك الحل الأمثل للوصول إلى جمهور أكبر وجذب الانتباه نحو محتواك. نحن نضمن لك جودة عالية ونتائج ملموسة ترفع من موثوقية حسابك وتجعل تغريداتك تتصدر المشهد في منصة إكس.
لماذا تعتبر خدمة زيادة رتويت تويتر الخيار الأفضل؟
نحن نهتم بتوفير تجربة مستخدم احترافية وآمنة تضمن لك أعلى مستويات الأداء. إليك أبرز مميزات خدمة زيادة رتويت تويتر:
تسليم سريع ومضمون: نحرص على حصولك على الريتويت في وقت قياسي.
لا نحتاج كلمة المرور: خصوصيتك محمية بالكامل ولا نطلب منك أي بيانات دخول.
خصوصية 100٪: معلوماتك الشخصية تبقى آمنة ومحمية تماماً.
سرعة التنفيذ: تتراوح مدة الخدمة من ساعة واحدة وحتى 24 ساعة لتصلك النتائج بسرعة.
من خلال زيادة رتويت تويتر، يمكنك رفع التفاعل بشكل طبيعي وجذاب.
تعليمات هامة:
لضمان حصولك على الخدمة بالشكل الأمثل، يرجى اتباع الملاحظات التالية:
نرجو عدم تغيير اسم الحساب أو جعل التغريدات خاصة حتى تكتمل عملية زيادة رتويت تويتر بنجاح.
يرجى العلم أن الروابط غير المسموح بها لا يتم دعمها أبداً، وهي تشمل المحتوى الإباحي ومقاطع القتل والعنف.
سياسة الضمان والتعويض:
نحن نقدر ثقتكم ونسعى لتقديم خدمة مرضية وموثوقة. إليكم توضيح لسياسة التعويض:
كيف يتم التعامل مع حالات نقص الريتويت؟ التعويض يكون في حال فقدك لجميع الرتويت ولمرة واحدة فقط.
هل يوجد تعويض إذا نقص جزء من الريتويت؟ إذا فقدت جزءاً من الرتويت لا يكون هناك تعويض.
لا تترك تغريداتك دون تفاعل، اطلب خدمتنا الآن لتمنح محتواك الانتشار الذي يستحقه بجودة لا تضاهى.
انضم لعملائنا المميزين وابدأ رحلة التأثير الرقمي الحقيقية بضغطة زر واحدة مع yuki-store !
للمزيد من خدماتنا :
تيك توك
سناب شات', 1100, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/851595ad-515a-44d9-b327-63cc13de6819-1000x1000-9r6kfQiJ20PathoLqvOCnoiDWvn9F08z57yWla8n.jpg", "alt": "زيادة رتويت تويتر (منصة X)"}]', 'اختر العدد المطلوب', '[{"id": "66d765a7", "label": "عدد 100 رتويت", "priceHalalas": 1100, "compareAtHalalas": null}, {"id": "ef6fc51f", "label": "عدد 500 رتويت", "priceHalalas": 4900, "compareAtHalalas": null}, {"id": "e18f373b", "label": "عدد 1000 رتويت", "priceHalalas": 8900, "compareAtHalalas": null}]', '[{"id": "link", "label": "رابط التغريدة", "required": true, "placeholder": "https://x.com/…/status/…"}]', 7, '1193505499', 'salla:p1193505499', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('64beaf56-ca15-683a-bbbf-897c271a9d6f', '60a66e1c-fc67-a072-e5cf-6be63d9d039c');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('64beaf56-ca15-683a-bbbf-897c271a9d6f', '2805b214-0049-0a84-3ff6-f09df9136b55');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('06c25b1b-6ef5-a1db-acb3-1dc794b9a4cd', 'service', 'active', 'زيادة-لايكات-تويتر-x', 'زيادة لايكات تويتر X', 'هل يوجد تعويض في حال نقص المتابعين؟ نعم، التعويض متاح في حال فقدان جميع المتابعين ولمرة واحدة فقط، ولا يوجد تعويض في حال فقدان جزء منهم.في مده ضمان 30 يوم
إذا كنت تسعى لرفع التفاعل على تغريداتك، فإن اختيار خدمة زيادة لايكات تويتر يمنحك الدفعة القوية التي يحتاجها حسابك للظهور بشكل أكبر أمام الجمهور. نحن نوفر لك حلولاً احترافية وسريعة تضمن لك نتائج ملموسة .
سياسة التعويض في خدمة زيادة لايكات تويتر :
نحن نضع الشفافية أولوية في كل خدماتنا:
التعويض يكون في حال فقدك لجميع اللايكات ولمرة واحدة فقط.
إذا فقدت جزءاً من اللايكات لا يكون فيه تعويض.
نحرص على جودة الخدمة المقدمة سواء كانت زيادة اللايكات لتويتر أو خدمات التفاعل الأخرى.
مميزات إضافية وخدمة ريتويت :
بجانب زيادة لايكات تويتر، نوفر خدمة زيادة ريتويت اكس بمميزات فريدة:
تسليم سريع مضمون: احصل على الريتويت في وقت قصير.
لا نحتاج منك كلمة المرور: خصوصيتك محمية بالكامل.
خصوصية 100٪: معلوماتك تبقى آمنة.
مدة الخدمة من ساعة إلى 6 ساعات إلى 27ساعة احصل على الريتويت بسرعة.
ملاحظة مهمة: نرجو عدم تغيير اسم الحساب أو جعل التغريدات خاصة حتى تكتمل زيادة الريتويت.
الروابط غير المسموح بها لا يتم دعمها أبداً (الإباحية - مقاطع القتل والعنف).
أسئلة شائعة حول زيادة لايكات تويتر :
هل يتوفر تعويض إذا نقصت بعض اللايكات؟ التعويض متاح فقط في حال فقدان جميع اللايكات ولمرة واحدة فقط.
هل أحتاج لإعطاء كلمة المرور؟ لا، نحن لا نطلب كلمة المرور أبداً لضمان خصوصيتك وأمان حسابك.
هل يمكنني تغيير اسم الحساب أثناء تنفيذ الطلب؟ لا، يجب عدم تغيير اسم الحساب أو جعل التغريدات خاصة حتى تكتمل الخدمة.
لا تجعل تغريداتك تمر دون تفاعل، ارفع من مستوى انتشارك الآن!
انضم إلى آلاف المستخدمين الراضين واجعل حسابك يتصدر المشهد، ابدأ الآن مع yuki-store ؛ حيث الجودة والدعم الفني في انتظارك لخدمتك على مدار الساعة!
نحن نساعدك أيضاً إذا كنت تهتم بمجالات أخرى مثل : زيادة لايكات انستقرام أو زيادة اللايكات في التيك توك ، كل ذلك بجودة عالية.', 1100, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/5d098322-b3f5-4f3f-ad67-e6ffd44d716c-1000x1000-CxFtNLt6PAoLjg0voX3KgJNuwrNAzzN1Ohs5BAKV.jpg", "alt": "زيادة لايكات تويتر X"}]', 'اختر عدد اللايكات', '[{"id": "1936b527", "label": "عدد 100 لايك", "priceHalalas": 1100, "compareAtHalalas": null}, {"id": "0228d200", "label": "عدد 500 لايك", "priceHalalas": 4900, "compareAtHalalas": null}, {"id": "63e3cfd5", "label": "عدد 1000 لايك", "priceHalalas": 7900, "compareAtHalalas": null}]', '[{"id": "link", "label": "رابط التغريدة", "required": true, "placeholder": "https://x.com/…/status/…"}]', 8, '714692972', 'salla:p714692972', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('06c25b1b-6ef5-a1db-acb3-1dc794b9a4cd', '60a66e1c-fc67-a072-e5cf-6be63d9d039c');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('06c25b1b-6ef5-a1db-acb3-1dc794b9a4cd', '2805b214-0049-0a84-3ff6-f09df9136b55');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('77300f48-0456-0cfb-a5ff-e3e54e05108b', 'service', 'active', 'زيادة-متابعين-سناب-شات', 'زيادة متابعين سناب شات', 'هل يوجد تعويض في حال نقص المتابعين؟ نعم، التعويض متاح في حال فقدان جميع المتابعين ولمرة واحدة فقط، ولا يوجد تعويض في حال فقدان جزء منهم.في مده ضمان 30 يوم
هل ترغب في تعزيز تواجدك الرقمي والوصول إلى جمهور أوسع؟ إن خدمة زيادة متابعين سناب شات التي نقدمها تمنحك الفرصة المثالية لبناء قاعدة جماهيرية حقيقية وتفاعلية، مما يجعلنا الخيار الأول لكل من يبحث عن متجر زيادة متابعين سناب موثوق واحترافي.
لماذا تعد خدمتنا هي الأفضل لـ زيادة متابعين سناب شات؟
تعتبر خدمتنا هي الحل الأمثل لكل من يسعى إلى زيادة المتابعين في السناب بأسلوب آمن وفعال. إليك لماذا يعتبرنا العملاء أفضل متجر زيادة متابعين سناب:
نقدم الخدمة بحسابات حقيقية وليست بوتات لضمان جودة التفاعل.
نضمن لك زيادة عدد متابعين سناب شات بطريقة تتماشى مع سياسات المنصة.
تتميز خدمتنا بسرعة البدء التي تتراوح بين 24-72 ساعة مع سرعة تنفيذ تصل إلى 100 مشترك يومياً.
تفاصيل خدمة زيادة متابعين سناب شات والحقائق الأساسية :
لضمان حصولك على أفضل نتائج عند زيادة عدد متابعين سناب شات، يرجى الاطلاع على التفاصيل التالية:
نوع المتابعين: حسابات مختلطة عربية وأجنبية حقيقية.
وقت البدء: 24-48 ساعة.
سرعة التنفيذ: 25-100 مشترك يومياً.
الإشعار: SMS تلقائي عند تغير حالة الطلب.
ملاحظة مهمة: سناب شات يظهر "+99" إذا تجاوز العدد +100، وهذا ليس نقصاً في التنفيذ.
التعويض: يكون في حال فقدان جميع المتابعين ولمرة واحدة فقط؛ إذا فقدت جزءاً من المتابعين لا يكون فيه تعويض.
خطوات ضرورية قبل طلب خدمة زيادة متابعين سناب شات :
قبل البدء في زيادة المتابعين في السناب، يجب عليك تفعيل 5 إعدادات مهمة في حسابك:
من إعدادات سناب شات -> "من يمكنه..." فعّل "الاتصال بي" على "الجميع".
فعّل "إرسال إشعارات" على "الجميع".
فعّل "مشاهدة قصتي" على "الجميع".
فعّل "رؤيتي في إضافة سريعة".
فعّل "الملف التعريفي العام" (إظهار المتابعين).
أسئلة شائعة حول زيادة متابعين سناب شات :
هل المتابعين حقيقيون أم بوتات؟ الخدمة توفر متابعين بحسابات حقيقية مختلطة وليست بوتات.
هل يوجد تعويض في حال نقص المتابعين؟ نعم، التعويض متاح في حال فقدان جميع المتابعين ولمرة واحدة فقط، ولا يوجد تعويض في حال فقدان جزء منهم.
متى يبدأ تنفيذ الطلب؟ يبدأ التنفيذ خلال 24-72 ساعة من وقت الطلب.
لا تنتظر طويلاً لتصبح من المشاهير في عالم السناب؛ ابدأ رحلة النجاح الآن مع yuki-store ؛ حيث الجودة والدعم الفني يضمنان لك التميز الدائم، اطلب خدمتك الآن وكن في الصدارة!
لزيادة المتابعين في تطبيقات اخري:
زيادة رتويت في منصه X
زيادة مشاهدات الانستقرام', 4000, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/982098ee-8311-4aac-9037-a8de1c944916-1000x1000-jiT008xgCHqlty0gMTtVrjMOMp8zotjMEh7vBsUH.jpg", "alt": "زيادة متابعين سناب شات"}]', 'اختر العدد المطلوب', '[{"id": "6f1feabc", "label": "عدد 100 متابع سناب شات", "priceHalalas": 4000, "compareAtHalalas": null}, {"id": "cedae89a", "label": "عدد 500 متابع سناب شات", "priceHalalas": 9900, "compareAtHalalas": null}, {"id": "67a0d22e", "label": "عدد 1000 متابع سناب شات", "priceHalalas": 18900, "compareAtHalalas": null}]', '[{"id": "link", "label": "اسم المستخدم في سناب شات", "required": true, "placeholder": "username"}]', 9, '615400393', 'salla:p615400393', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('77300f48-0456-0cfb-a5ff-e3e54e05108b', '60a66e1c-fc67-a072-e5cf-6be63d9d039c');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('77300f48-0456-0cfb-a5ff-e3e54e05108b', '5451b42f-6367-752d-4e82-2f54a8364985');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('2372ea74-18b5-5116-4784-c735b77bdc88', 'service', 'hidden', 'زيادة-متابعين-تيك-توك', 'زيادة متابعين تيك توك', 'ضمان لمدة 30 يوم تعويض فوري على عدد النقص
جودة عالية: متابعين تيك توك عررب حقيقية وفعّالة.
مدة التنفيذ: من ساعتين إلى 72 ساعة حسب الكمية المطلوبة.
ملاحظات هامة حول الخدمة:
يجب أن يكون الحساب عام لضمان وصول اضافات تيك توك إلى حسابك لا تقم بتغيير اسم المستخدم أثناء التنفيذ.
للحصول على انتشار أوسع، يمكنك الاستفادة أيضًا من خدمة مشاركة تيك توك من متجر ي وكـي بجانب المشاهدات.
هل تبحث عن خدمة لايكات تيك توك حقيقية 100%؟ ، متجر يوكـي يوفر لك ايضا خدمة زيادة متابعين تيك توك ولايكات تيك توك بأفضل الاسعار والخصومات.

روابط:
https://raui-store.com/
https://raui-store.com/NoZNGr', 1400, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/products/N3UAGJNp164r8hm6aARSgXzpqTnwUEuvZCgke3Vb.jpg", "alt": "زيادة متابعين تيك توك"}]', 'اختر العدد المطلوب', '[{"id": "c2d27da6", "label": "500 متابع تيك توك", "priceHalalas": 1400, "compareAtHalalas": null}, {"id": "705ccc95", "label": "1000 متابع تيك توك", "priceHalalas": 4400, "compareAtHalalas": null}, {"id": "0ebd65bc", "label": "5000 متابع تيك توك", "priceHalalas": 8900, "compareAtHalalas": null}]', '[{"id": "link", "label": "اسم المستخدم أو رابط الحساب", "required": true, "placeholder": "@username"}]', 10, '604115880', 'salla:p604115880', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('2372ea74-18b5-5116-4784-c735b77bdc88', '60a66e1c-fc67-a072-e5cf-6be63d9d039c');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('2372ea74-18b5-5116-4784-c735b77bdc88', 'ce7e6554-e1c6-2123-9244-863e1c87cfdf');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('b413a374-ca34-0462-f98e-5779636fc727', 'digital_code', 'hidden', 'اشتراك-متجر-تطبيقات-بلس-للايفون', 'اشتراك متجر تطبيقات بلس للايفون', '✨ يوكي ستور ✨
شاهد المميزات في الاسفل 👇🏻
بعد الشراء يوصلك كود، شرح تفعيل الكود:
ملاحظات هامة:
لرؤية التطبيقات الموجودة بالتفصيل، ( من هنا ).
عند تحديث أو إضافة تطبيق جديد يتم إبلاغكم في قناة التليقرام، لدخول القناة ( أضغط هنا . )
جوالك يلبس هوية جديدة مع يوكي ستور 👑
تطبيق يوكيالرسمي والوحيد صار بيدك ومتوافق مع جميع أجهزة الآيفون 🚀
طيب يا يوكي وش هو هذا التطبيق⁉️
بشكل مبسط هو تطبيق آمن تثبته على جهازك ومن خلاله تقدر تحمل برامج البلس والألعاب المعدلة وتستمتع فيها. جمعنا لك داخل ملدس أكثر من 9400 تطبيق وفي ازدياد.
تعال نشوف نظرة عن بعض مزايا التطبيقات في يوكي ستور
تنزيل البوستات والريلز لألبوم الكاميرا بجهازك بجودة عالية.
إبقاء الرسائل المحذوفة وتمييزها بلون مختلف.
مشاهدة الستوري والرسائل بدون علم الطرف الآخر.
قفل التطبيق بالبصمة أو رمز دخول.
إخفاء جارِ الكتابة داخل الخاص.
وغيرها الكثير تقدر تكتشفها بنفسك..
حفظ الصور والمقاطع بدون علامة مائية وبجودة عالية.
زيادة حروف التعليقات إلى 240 حرف.
قفل التطبيق بالبصمة أو رمز دخول.
تغيير دولة المحتوى .
إزالة الإعلانات.
ميزة التكبيس.
وغيرها الكثير تقدر تكتشفها بنفسك..
تنزيل الفيديوهات لألبوم الكاميرا بجودات متعددة ( اللي ودك )
إزالة كل الإعلانات المزعجة بجميع أنواعها
تحميل المقطع لرؤيته بدون نت
تشغيل المقطع بالخلفية
فتح الروابط في سفاري مباشرة
تنزيل صورة الفيديو المصغرة
وغيرها الكثير تقدر تكتشفها بنفسك..
هذه النسخه المدمجه مع البلس امانها اقل
تخطي حظر IP
مشاهدة المحادثة بدون علم الطرف الآخر
حفظ اللقطات والمقاطع
إخفاء حالة "جاري الكتابة"
إحتفاظ ببعض الرسائل المحذوفة
وغيرها الكثير تقدر تكتشفها بنفسك
حظر الاتصال داخل الواتساب (لن يظهر إشعار اتصال عندما يقوم الطرف الثاني بالإتصال )
إبقاء الرسائل المحذوفة مع علامة لتمييزها عن غيرها من الرسائل
تعيين كلمة سر للدردشة وإخفاء جاري تسجيل ملاحظة صوتية
عند حذف رسالة من الطرف الثاني يصلك إشعار تنبيهي
إبقاء صح واحد حتى بعد مشاهدتها
تعطيل اكتشاف تصوير الشاشة
اخفاء جاري الكتابة
وغيرها الكثير تقدر تكتشفها بنفسك..
ألعاب مدفوعة مثل ماين كرافت، أو معدلة مثل كلاش رويال أو محذوفة من الأب ستور
تطبيق ميني شات بمميزات قوية وتخطي حظر
تطبيق انمي كلاود المحذوف من الأب ستور
تطبيقات محذوفة من الأب ستور
تطبيق كملنا بمميزات مفتوحة
تطبيق نمبربوك الخليج
تطبيقات تصميم
لو أتكلم من هنا لبكرة مابنخلص , لكن ثق بإختيارك ليوكي إستمتع بتجربة جديدة
ضمان كاامل المده ومره واحده ) عند اغلاق الشهاده يتم تعويض المشترك مجانا دايركت -- لمره واحده
شروط وقوانين:
لا يوجد استرجاع للمبلغ بعد الشراء.
بعض التطبيقات تحديثها بيد المطور ولا يتحمل يوكي هذا
أكواد البلياردو، ببجي، كود، والسناب هي أكواد خارجية.
الأسئلة الشائعة:
هل أحتاج جلبريك؟ لا، لا تحتاج.
كم مدة الاشتراك؟ سنة كاملة.
هل يضر الجهاز أو الضمان؟ لا يضر الجهاز ولا يخرجه من ضمان الوكيل.
هل يمكن نقل الاشتراك لجهاز آخر؟ لا، يتفعل على جهاز واحد فقط.
هل اذا فرمت الجهاز يروح الاشتراك ؟ نعم . لان الاشتراك على نفس udid
متى يجب تفعيل الكود؟ خلال 72 ساعه كحد أقصى من الشراء.
هل تنزل كل التطبيقات إجبارياً؟ لا، تحمل ما تريد فقط مثل متجر التطبيقات.
هل يجب حذف التطبيق الأصلي؟ لا، يمكنك عمل تكرار للتطبيقات.
هل يدعم نسخ البيتا؟ لا، الاشتراك لا يتوافق مع نسخ البيتا غير الرسمية.

روابط:
https://yuki.neon1.io/apps/all
https://t.me/Yuki_sto', 7900, 10900, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/297978f2-32bd-404b-8bcd-7423fc39361f-1000x1000-t0J7OJbPKjLtPkv5mX5JDdAuR2ZWBftgAy8Q5Vxt.png", "alt": "اشتراك متجر تطبيقات بلس للايفون"}]', '', '[]', '[]', 11, '1437679564', 'salla:p1437679564', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('b413a374-ca34-0462-f98e-5779636fc727', '46f33ef6-fa25-8f64-4166-e0f0a3ae6de1');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('b413a374-ca34-0462-f98e-5779636fc727', '43ef8812-7208-cd10-2fe9-71b18a7ca434');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('b413a374-ca34-0462-f98e-5779636fc727', '2dbdd447-53d8-33c3-099d-d37e11f20b7b');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('b413a374-ca34-0462-f98e-5779636fc727', '978e045f-71ce-471a-f42f-b64dc42ec115');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('6345a562-266a-cc7d-db7b-fd27f28939e4', 'digital_code', 'hidden', 'اشتراك-متجر-تطبيقات-بلس-للايباد', 'اشتراك متجر تطبيقات بلس للايباد', '✨ يوكي ستور للايباد ✨
📱 ايبادك يلبس هوية جديدة مع يوكي ستور 👑
تطبيق يوكي الرسمي والوحيد صار بيدك، متوافق مع جميع أجهزة الآيباد والآيفون 🚀
طيب يا يوكي , وش هو التطبيق ⁉️
بساطة: يوكي ستور هو متجر داخل متجر
يعني متجر ضخم يضم أكثر من 7600 تطبيق وخدمة, كلها معدلة ومفتوحة المزايا 🔓 مع تحديثات شبه يومية 🥶.
"اشتراك يوكي ستور = سنة كاملة بميزات ما تلقاها عند غيرنا"
شرح التفعيل :
ملاحظات هامة:
لرؤية التطبيقات الموجودة بالتفصيل، ( من هنا ).
عند تحديث أو إضافة تطبيق جديد يتم إبلاغكم في قناة التليقرام، لدخول القناة أضغط هنا .
🎖 مميزات يوكي ستور للآيباد:
أكثر من 7600 تطبيق وخدمة معدلة تطبيقات مفتوحة الميزات بالكامل 📲.
تطبيقات السوشل ميديا المعدلة: من واتساب إلى يوتيوب وتيك توك 🤳.
مكتبة ألعاب أسطورية:
ألعاب مدفوعة في الآب ستور متوفرة مجاناً.
ألعاب معدلة بفلوس بمزايا وقدرات غير محدودة.
ألعاب مهكرة تعمل بأمان تام.
مكتبة ترفيهية ضخمة: أفلام، مسلسلات، وأنميشن – كلها مجانية 🎬.
تطبيقات احترافية: تطبيقات تصوير ومونتاج بنسخ برو (فيديو ستار، لايت موشن، إلخ) 🔥.
تكرار التطبيقات: إمكانية تكرار التطبيقات بدون حدود 🔂.
تطبيقات محذوفة: الوصول للتطبيقات التي تم حذفها من متجر الآب ستور 👻.
تطبيقات الجلبريك: أدوات الجلبريك متوفرة بدون تعقيدات 👨🏻‍💻.
ضمان كاامل المده ومره واحده ) عند اغلاق الاشتراك يتم التعويض باشتراك ثاني مجانا -- لمره واحده
🎬 أمثلة من مكتبة يوكي ستور :
سوشل ميديا بلس: واتس بلس، تيك توك بلس... إلخ ( ملاحظة: لا يوجد سناب شات في هذه النسخة ).
أفلام وأنمي: مثل انمي كلاود وغيرها.
ألعاب: كلاش رويال، كلاش اوف كلانس، وغيرها الكثير.
مونتاج وتصميم: فيديو ستار، لايت موشن، ان شوت.
❓ الأسئلة الشائعة:
هل أحتاج جلبريك؟ لا، لا تحتاج.
كم مدة الاشتراك؟ سنة كاملة.
هل يضر الجهاز أو الضمان؟ لا يضر الجهاز ولا يخرجه من الضمان.
هل يمكن تفعيل الكود على جهاز آخر؟ الكود يتفعل على جهاز واحد لمرة واحدة فقط.
متى يجب تفعيل الكود؟ خلال شهر واحد كحد أقصى من الشراء.
هل تنزل كل التطبيقات إجبارياً؟ لا، تحمل ما تريد فقط.
هل يمكن تكرار التطبيق الأصلي؟ نعم، يمكنك عمل تكرار للتطبيقات.

روابط:
https://yuki.neon1.io/apps/all
https://t.me/Yuki_sto', 3900, 6900, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/c89af3dd-8d07-4a92-bbbf-1d4a223dc127-1000x1000-YrUp4bOAnZJSkqs2zK4kIAYuc6q2Vtfeh7tG6Hvh.png", "alt": "اشتراك متجر تطبيقات بلس للايباد"}]', '', '[]', '[]', 12, '2125809512', 'salla:p2125809512', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('6345a562-266a-cc7d-db7b-fd27f28939e4', '46f33ef6-fa25-8f64-4166-e0f0a3ae6de1');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('6345a562-266a-cc7d-db7b-fd27f28939e4', '2dbdd447-53d8-33c3-099d-d37e11f20b7b');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('6345a562-266a-cc7d-db7b-fd27f28939e4', '978e045f-71ce-471a-f42f-b64dc42ec115');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('01960b80-e86e-822f-9803-0cf28f14d8f4', 'service', 'hidden', 'اشتراك-سمارترز-برو-15-شهر', 'اشتراك سمارترز برو ( 15 شهر )', '*** طريقه التفعيل الرجاء التواصل على الواتساب لخدمتك بشكل افضل ***
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 9600, 9900, 'manual', '[{"url": "https://cdn.files.salla.network/products/931077832/d069b4ee-9013-4961-ac0f-a1f3d9207941_925x900.webp", "alt": "اشتراك سمارترز برو ( 15 شهر )"}]', '', '[]', '[]', 13, '1408353799', 'salla:p1408353799', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('01960b80-e86e-822f-9803-0cf28f14d8f4', '52581958-5766-5b02-11d9-dd20f9c454b4');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('01960b80-e86e-822f-9803-0cf28f14d8f4', '89c20ed9-b7ef-62b6-c3ce-accdb0e1aa78');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('246ab38d-fac1-1f7c-a0c1-21d812820b34', 'service', 'active', 'اشتراك-hulk-هولك-3-شهور', 'اشتراك hulk هولك 3 شهور', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 9800, 14900, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/0dfc189f-f3fc-47bb-ad17-86e265ce4314-1000x1000-g3ugClZuJmdcFZU5Zx8bxMYbCQwMmhoUJZrnG0rW.jpg", "alt": "اشتراك hulk هولك 3 شهور"}]', '', '[]', '[]', 14, '1710543154', 'salla:p1710543154', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('246ab38d-fac1-1f7c-a0c1-21d812820b34', '52581958-5766-5b02-11d9-dd20f9c454b4');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('246ab38d-fac1-1f7c-a0c1-21d812820b34', '5e068594-cce9-449c-dc99-85c1cc103a67');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('008f9606-ee47-c9c1-4ba1-8c6ca7f29531', 'service', 'active', 'اشتراك-hulk-هولك-6-شهور', 'اشتراك hulk هولك 6 شهور', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 14700, 19900, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/d5135c70-5527-4a19-8278-7cad9549271d-1000x1000-y2QYdjpajRoIwXl1jAZExpwNKZFa8FqGqb8GtvUt.jpg", "alt": "اشتراك hulk هولك 6 شهور"}]', '', '[]', '[]', 15, '1791331080', 'salla:p1791331080', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('008f9606-ee47-c9c1-4ba1-8c6ca7f29531', '52581958-5766-5b02-11d9-dd20f9c454b4');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('008f9606-ee47-c9c1-4ba1-8c6ca7f29531', '5e068594-cce9-449c-dc99-85c1cc103a67');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('b72a6bbc-7d2c-2363-dc2a-970e8f71f3dc', 'service', 'active', 'اشتراك-hulk-هولك-لمدة-سنة', 'اشتراك hulk هولك لمدة سنة', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 24500, 29900, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/9927ca0c-efbf-47bd-8210-49644d12e8b6-1000x1000-vvx1SMzQPiYz71kUvaj0e1EO0KFcOf4UUEsZaWnB.jpg", "alt": "اشتراك hulk هولك لمدة سنة"}]', '', '[]', '[]', 16, '809089306', 'salla:p809089306', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('b72a6bbc-7d2c-2363-dc2a-970e8f71f3dc', '52581958-5766-5b02-11d9-dd20f9c454b4');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('b72a6bbc-7d2c-2363-dc2a-970e8f71f3dc', '5e068594-cce9-449c-dc99-85c1cc103a67');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('452ef07b-ba89-e7d7-aa62-c7e58c063bcf', 'service', 'active', 'اشتراك-hulk-هولك-سنة-جهازين', 'اشتراك hulk هولك سنة ( جهازين )', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 39400, 45000, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/fa7f7210-9445-4255-9b45-5d364869180e-1000x1000-apbeDjYx7VJidDlTdY5vnZNUlU3eT7ZyaLV8F5Jo.jpg", "alt": "اشتراك hulk هولك سنة ( جهازين )"}]', '', '[]', '[]', 17, '1683704943', 'salla:p1683704943', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('452ef07b-ba89-e7d7-aa62-c7e58c063bcf', '52581958-5766-5b02-11d9-dd20f9c454b4');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('452ef07b-ba89-e7d7-aa62-c7e58c063bcf', '5e068594-cce9-449c-dc99-85c1cc103a67');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('68050a52-5217-f14b-117d-3a467cc6bcf4', 'service', 'draft', 'رفع-مشاهدات-بث-live-تيك-توك', 'رفع مشاهدات بث Live تيك توك', 'هل تطمح للوصول إلى جمهور أكبر وتصدر قائمة البث المباشر؟ إن خدمة رفع مشاهدات بث تيك توك هي الحل الأمثل لجذب الانتباه وزيادة التفاعل على حسابك في لحظات. نحن نوفر لك تجربة احترافية تضمن زيادة بث تيك توك بشكل آمن وفعال لتجعل من قناتك مركزاً لجذب المتابعين.
لماذا تعد خدمتنا هي الأفضل لرفع مشاهدات بث تيك توك؟
نحن نعتبر الـ موقع زيادة مشاهدات البث المباشر تيك توك الأسرع والأكثر موثوقية لتعزيز حضورك الرقمي. تتميز خدماتنا بـ:
بدء التنفيذ الفوري بمجرد إتمام الطلب.
جودة عالية للمشاهدات تضمن واقعية التفاعل.
توفير خدمة زيادة مشاهدات البث المباشر تيك توك بأسعار تنافسية.
تعتبر خيارك الأول عند البحث عن أفضل موقع زيادة مشاهدات البث المباشر تيك توك.
تفاصيل خدمة دعم رفع مشاهدات بث تيك توك :
للحصول على أفضل النتائج عند طلب الخدمة ، يرجى الالتزام بالمعايير التالية:
الوقت المقدر للبدء: فوري.
الجودة: عالية.
إعادة التعبئة: غير متاحة.
صيغة الرابط: رابط الفيديو المباشر.
معدل الفقد: متوسط 0%-5%.
يرجى العلم أن عملية زيادة بث تيك توك تتطلب عدم تغيير اسم المستخدم بعد تقديم الطلب.
عند ازدحام الخدمة، قد يتغير وقت بدء العملية لضمان استقرار زيادة مشاهدات البث المباشر تيك توك.
لا تقدم طلباً ثانياً على نفس الرابط قبل إتمام الطلب الحالي لضمان جودة زيادة بث تيك توك.
أسئلة شائعة حول رفع مشاهدات بث تيك توك :
هل يمكنني تغيير اسم الحساب أثناء تنفيذ الطلب؟ لا، يجب عدم تغيير اسم المستخدم بعد تقديم الطلب لضمان وصول الخدمة.
كيف يتم تقديم رابط البث المباشر؟ يجب تقديم رابط الفيديو المباشر بصيغته الصحيحة لضمان عمل خدمة زيادة مشاهدات البث المباشر تيك توك.
هل يتوفر تعويض في حال فقدان المشاهدات؟ إعادة التعبئة غير متاحة لهذه الخدمة ومعدل الفقد يتراوح بين 0% إلى 5%.
لا تترك بثك المباشر بلا تفاعل، اجعل المحتوى الخاص بك يتصدر المشهد الآن!
انطلق نحو الشهرة وحقق أهدافك مع yuki-store ؛ اطلب خدمتك الآن وكن نجم تيك توك القادم!
اقتراحات اشتراكات إضافية لتعزيز حضورك :
زيادة اللايكات في منصة X
زيادة متابعين ( اضافات ) سناب شات', 0, NULL, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/0f98bdc2-3b76-4de8-9124-2d3791af1e33-1000x1000-zF1vMjFm6RPoly7hQdFdMfuor5eBu5K9ctG9YMjP.jpg", "alt": "رفع مشاهدات بث Live تيك توك"}]', '', '[]', '[{"id": "link", "label": "رابط البث المباشر", "required": true, "placeholder": "https://tiktok.com/@…/live"}]', 18, '344179134', 'salla:p344179134', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('68050a52-5217-f14b-117d-3a467cc6bcf4', '60a66e1c-fc67-a072-e5cf-6be63d9d039c');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('68050a52-5217-f14b-117d-3a467cc6bcf4', 'ce7e6554-e1c6-2123-9244-863e1c87cfdf');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('3ceaacfa-9c5d-d97e-daa1-dd97ff833890', 'digital_code', 'hidden', 'اشتراك-تطبيقات-بلس-للاندرويد', 'اشتراك تطبيقات بلس للاندرويد', '✨ يوكي ستور للأندرويد ✨
طريقة التفعيل :
ملاحظات هامة:
لرؤية التطبيقات الموجودة بالتفصيل، ( من هنا ).
📱 جوالك يتحول لعالم مفتوح مع يوكي ستور 🔓
نسخة الأندرويد من يوكي جاية بقوة… متجر ضخم داخل جوالك يعطيك حرية كاملة ما تعطيك إياها أي منصة ثانية 🚀
ما هو تطبيق يوكي ستور للأندرويد؟ ⁉️
ببساطة: يوكي ستور= متجر داخل متجر .
يعني مكتبة ضخمة تضم أكثر من 2000+ تطبيق وخدمة معدلة ومفتوحة المزايا
مع تحديثات مستمرة حسب توفرها من المطورين.
"اشتراك يوكي ستور = تجربة مفتوحة بدون قيود لمدة سنة كاملة"
🎖 مميزات يوكي بلس للأندرويد
أكثر من 2000+ تطبيق معدل ومفتوح 📱
تطبيقات السوشل ميديا المعدلة (إنستقرام، تيك توك، يوتيوب...)
تطبيق السناب حالياً غير متوفر
تحميل بدون قيود + حرية تثبيت أي تطبيق خارجي 🔓
ألعاب معدلة ومهكرة: استمتع بالألعاب بمزايا إضافية
تطبيقات مونتاج وتصميم: نسخ مدفوعة مفتوحة بالكامل
تخصيص كامل: ثيمات، إضافات، ومزايا مخفية للتطبيقات
تحديثات مستمره للتطبيقات حسب المطورين
📸 إنستا بلس
مشاهدة الرسائل والصور المحذوفة 👀
حفظ الستوري والمقاطع 📥
تغيير خلفية الشات 🎨
وضع الشبح 🕵🏻
🎵 تيك توك بلس
تحميل الفيديوهات بدون علامة مائية 🚫💧
📺 يوتيوب بلس
كافة المميزات مفتوحة وشغالة 🔥
وغيرها الكثيييييرررررررر...
⚠️ تنبيهات مهمة
تحديثات بعض التطبيقات تعتمد على المطورين الخارجيين.
❓ الأسئلة الشائعة:
هل أحتاج روت (Root)؟ لا، لا تحتاج روت نهائياً.
كم مدة الاشتراك؟ سنة كاملة.
هل هو آمن؟ نعم، آمن تماماً على جهازك.
هل يمكن تكرار التطبيقات؟ نعم، يمكنك ذلك بدون مشاكل.
هل تنزل كل التطبيقات مرة واحدة؟ لا، تحمل ما تحتاجه فقط.
هل أقدر أنقل الاشتراك لجهاز ثاني؟ نعم، يوكي يوفر هذه الميزة بشكل مجاني بالكامل (وهي ميزة نادرة).

روابط:
https://yuki.neon1.io/android/applications', 3900, 5900, 'manual', '[{"url": "https://cdn.salla.sa/nEAdKK/f6e7a63b-0726-4a1d-973f-2240d01900d3-1000x1000-dc65vxyEURqiky6TqsubMrmN2YO8NR8FITE0nFEK.png", "alt": "اشتراك تطبيقات بلس للاندرويد"}]', '', '[]', '[]', 19, '1113135101', 'salla:p1113135101', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('3ceaacfa-9c5d-d97e-daa1-dd97ff833890', '46f33ef6-fa25-8f64-4166-e0f0a3ae6de1');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('3ceaacfa-9c5d-d97e-daa1-dd97ff833890', '978e045f-71ce-471a-f42f-b64dc42ec115');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('e6947946-a898-7fc2-7cfc-4e0634ade57b', 'service', 'hidden', 'smarters-pro-اشتراك-15-شهر-شاشتين-بوقت-واحد', 'smarters pro اشتراك ( 15 شهر ) شاشتين بوقت واحد', 'ا *** طريقه التفعيل الرجاء التواصل على الواتساب لخدمتك بشكل افضل ***
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 13600, 19400, 'manual', '[{"url": "https://cdn.files.salla.network/products/931077832/6f60dfd0-620f-4453-8355-e29fc85c4b7f_925x900.webp", "alt": "smarters pro اشتراك ( 15 شهر ) شاشتين بوقت واحد"}]', '', '[]', '[]', 20, '1978620321', 'salla:p1978620321', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('e6947946-a898-7fc2-7cfc-4e0634ade57b', '52581958-5766-5b02-11d9-dd20f9c454b4');
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('e6947946-a898-7fc2-7cfc-4e0634ade57b', '89c20ed9-b7ef-62b6-c3ce-accdb0e1aa78');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('4408531b-39ff-3a91-2788-80cb8b396c1e', 'digital_code', 'hidden', 'سناب-يوكي-بلس-شهر', 'سناب يوكي بلس ... شهر', '✨ تنبيه بسيط 🌷
أكواد سناب يوكي بلس (سناب ماكس) يشترط للاستفادة منها الاشتراك مسبقًا في تطبيقات البلس، حتى يعمل الكود بشكل صحيح وتتم الاستفادة منه ..✨ شاهد المميزات في الفيديو بالاسفل 👇🏻
قبل مانقولك أي شي ...
في الفديو شوف المميزات عندنا :
تقريبا يوكي الوحيد الي يعرض لك المميزات بشافيه تامة شاهد قبل الشراء
اختر متجرك بعنايه
ليش ادفع مره ثانيه غير اشتراكي بالبلس عشان السناب ؟؟
نسخ السناب المدمجه مع البلس جميعها مميزات اقل وامانها اقل
بالنسبة للضمان يا يوكي ؟
جميع مطورين السناب مايوفرون ضمان ولكن النسخه MAX تخطت حملات كثيره بدون اضرار
ولكن قد يتعرض سناب شات لتقييد من نفس الشركه وهذا خارج عن اردتنا
وين احصل نسخه السناب داخل التطبيق ؟
بعد الاشتراك بالبلس أولا وشرائك لكود السناب :
توجه من داخل التطبيق الى سناب يوكي بلس وتجده باسم SnapMAX', 3900, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/products/931077832/26adea66-456b-4db4-bd4d-b45ac46bc53f-original.webp", "alt": "سناب يوكي بلس ... شهر"}]', '', '[]', '[]', 21, '560761152', 'salla:p560761152', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('4408531b-39ff-3a91-2788-80cb8b396c1e', '4c803045-0cbb-d83d-a1bb-5ab5d287a8ae');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('5e5a40e7-17db-467c-d331-49a28cf1c485', 'digital_code', 'hidden', 'سناب-يوكي-بلس-يوم', 'سناب يوكي بلس ... يوم', '✨ تنبيه بسيط 🌷
أكواد سناب يوكي بلس (سناب ماكس) يشترط للاستفادة منها الاشتراك مسبقًا في تطبيقات البلس، حتى يعمل الكود بشكل صحيح وتتم الاستفادة منه ..✨ شاهد المميزات في الفيديو بالاسفل👇🏻
قبل مانقولك أي شي ...
في الفديو شوف المميزات عندنا :
تقريبا يوكي الوحيد الي يعرض لك المميزات بشافيه تامة شاهد قبل الشراء
اختر متجرك بعنايه
ليش ادفع مره ثانيه غير اشتراكي بالبلس عشان السناب ؟؟
نسخ السناب المدمجه مع البلس جميعها مميزات اقل وامانها اقل
بالنسبة للضمان يا يوكي ؟
جميع مطورين السناب مايوفرون ضمان ولكن النسخه MAX تخطت حملات كثيره بدون اضرار
ولكن قد يتعرض سناب شات لتقييد من نفس الشركه وهذا خارج عن اردتنا
وين احصل نسخه السناب داخل التطبيق ؟
بعد الاشتراك بالبلس أولا وشرائك لكود السناب :
توجه من داخل التطبيق الى سناب يوكي بلس وتجده باسم SnapMAX', 375, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/products/931077832/1a85272c-ffdf-4193-acef-21b1b7052fbf-original.webp", "alt": "سناب يوكي بلس ... يوم"}]', '', '[]', '[]', 22, '1359185330', 'salla:p1359185330', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('5e5a40e7-17db-467c-d331-49a28cf1c485', '4c803045-0cbb-d83d-a1bb-5ab5d287a8ae');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('21709f23-c9c3-1d65-7932-f7d8880f42ac', 'digital_code', 'hidden', 'سناب-يوكي-بلس-اسبوع', 'سناب يوكي بلس ... اسبوع', '✨ تنبيه بسيط 🌷
أكواد سناب يوكي بلس (سناب ماكس) يشترط للاستفادة منها الاشتراك مسبقًا في تطبيقات البلس، حتى يعمل الكود بشكل صحيح وتتم الاستفادة منه✨ شاهد المميزات في الفيديو بالاسفل 👇🏻
تقريبا يوكي الوحيد الي يعرض لك المميزات بشافيه تامة شاهد قبل الشراء
اختر متجرك بعنايه
ليش ادفع مره ثانيه غير اشتراكي بالبلس عشان السناب ؟؟
نسخ السناب المدمجه مع البلس جميعها مميزات اقل وامانها اقل
بالنسبة للضمان يا يوكي ؟
جميع مطورين السناب مايوفرون ضمان ولكن النسخه MAX تخطت حملات كثيره بدون اضرار
ولكن قد يتعرض سناب شات لتقييد من نفس الشركه وهذا خارج عن اردتنا
وين احصل نسخه السناب داخل التطبيق ؟
بعد الاشتراك بالبلس أولا وشرائك لكود السناب :
توجه من داخل التطبيق الى سناب يوكي بلس وتجده باسم SnapMAX', 1200, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/products/931077832/3b626018-2997-4639-9023-c94a4bdf07b7-original.webp", "alt": "سناب يوكي بلس ... اسبوع"}]', '', '[]', '[]', 23, '510112652', 'salla:p510112652', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('21709f23-c9c3-1d65-7932-f7d8880f42ac', '4c803045-0cbb-d83d-a1bb-5ab5d287a8ae');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('bbec9e3d-3fd4-e3f8-bb76-6b4913ee8c7b', 'service', 'active', 'اشتراك-فالكون-برو-سنة', 'اشتراك فالكون برو - سنة', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 18900, 24900, 'manual', '[{"url": "https://cdn.files.salla.network/products/931077832/f8e0f5d6-f18b-46a6-af19-d7d7fd949fc0-original.webp", "alt": "اشتراك فالكون برو - سنة"}]', '', '[]', '[]', 24, '1270792454', 'salla:p1270792454', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('bbec9e3d-3fd4-e3f8-bb76-6b4913ee8c7b', '4a64de99-89de-68ee-fddb-b3c6c9e95079');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('f5cc3543-776f-2417-1735-9a43c87ad2a9', 'service', 'active', 'اشتراك-فالكون-برو-6-اشهر', 'اشتراك فالكون برو - 6 اشهر', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 12900, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/products/931077832/cfba06ee-5a36-4a5b-a8df-8e2ef89b8291-original.webp", "alt": "اشتراك فالكون برو - 6 اشهر"}]', '', '[]', '[]', 25, '2131065183', 'salla:p2131065183', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('f5cc3543-776f-2417-1735-9a43c87ad2a9', '4a64de99-89de-68ee-fddb-b3c6c9e95079');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('63315916-132a-9b29-0295-77b3e36b3eee', 'service', 'active', 'اشتراك-فالكون-برو-3-اشهر', 'اشتراك فالكون برو - 3 اشهر', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 7900, 12900, 'manual', '[{"url": "https://cdn.files.salla.network/products/931077832/68c95d55-2407-4b77-84ad-88a7ca58a08b-original.webp", "alt": "اشتراك فالكون برو - 3 اشهر"}]', '', '[]', '[]', 26, '2098014893', 'salla:p2098014893', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('63315916-132a-9b29-0295-77b3e36b3eee', '4a64de99-89de-68ee-fddb-b3c6c9e95079');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('68319515-b5c8-9558-3408-26470f971c95', 'service', 'active', 'اشتراك-فالكون-برو-سنة-لـ-جهازين', 'اشتراك فالكون برو - سنة لـ جهازين', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 29900, 38900, 'manual', '[{"url": "https://cdn.files.salla.network/products/931077832/c93ca922-13d3-4276-9c53-504940b3aba4-original.webp", "alt": "اشتراك فالكون برو - سنة لـ جهازين"}]', '', '[]', '[]', 27, '1613550763', 'salla:p1613550763', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('68319515-b5c8-9558-3408-26470f971c95', '4a64de99-89de-68ee-fddb-b3c6c9e95079');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('685a7d28-e277-2bf5-b387-6ecd1622503d', 'service', 'active', 'اشتراك-تايقر-لمدة-6-اشهر', 'اشتراك تايقر لمدة - 6 اشهر', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 6900, 9900, 'manual', '[{"url": "https://cdn.files.salla.network/other/931077832/7635db9a-7da8-4f02-8a8e-865414b05f51-original.webp", "alt": "اشتراك تايقر لمدة - 6 اشهر"}]', '', '[]', '[]', 28, '2021664721', 'salla:p2021664721', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('685a7d28-e277-2bf5-b387-6ecd1622503d', 'f90005a8-dfd0-4d9d-e74f-37545547d425');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('643ebbef-6a4b-6303-cb38-a97338aa794a', 'service', 'active', 'اشتراك-تايقر-لمدة-سنة', 'اشتراك تايقر لمدة - سنة', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 9900, NULL, 'manual', '[{"url": "https://cdn.files.salla.network/other/931077832/7635db9a-7da8-4f02-8a8e-865414b05f51-original.webp", "alt": "اشتراك تايقر لمدة - سنة"}]', '', '[]', '[]', 29, '406509879', 'salla:p406509879', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('643ebbef-6a4b-6303-cb38-a97338aa794a', 'f90005a8-dfd0-4d9d-e74f-37545547d425');
INSERT INTO products (id, type, status, slug, name_ar, description, price_halalas, compare_at_halalas, delivery_mode, images, option_name, options, input_fields, sort_order, legacy_id, legacy_url, created_at, updated_at) VALUES ('0e93aefe-6c5c-b77d-8e6f-1d97f44faf14', 'service', 'active', 'اشتراك-تايقر-لمدة-سنه-جهازين', 'اشتراك تايقر لمدة - سنه ( جهازين )', '*** لطريقة التفعيل الرجاء التواصل على الواتساب ***
‎دورنا كموزّع معتمد للسيرفر فقط، مو الجهة المالكة له
‎✔️ تحديث القنوات وإضافتها مرتبط بمزوّد السيرفر
‎✔️ تأكد من اختيار الباقة الصحيحة قبل الدفع، لأن
نحن واثقون بأنك ستستمتع بتجربة جديدة كلياً مع يوكى ستور !', 17900, 21900, 'manual', '[{"url": "https://cdn.files.salla.network/other/931077832/7635db9a-7da8-4f02-8a8e-865414b05f51-original.webp", "alt": "اشتراك تايقر لمدة - سنه ( جهازين )"}]', '', '[]', '[]', 30, '929794662', 'salla:p929794662', 1795313176526, 1795313176526) ON CONFLICT(id) DO UPDATE SET name_ar=excluded.name_ar, description=excluded.description, price_halalas=excluded.price_halalas, compare_at_halalas=excluded.compare_at_halalas, images=excluded.images, option_name=excluded.option_name, options=excluded.options, input_fields=excluded.input_fields, updated_at=excluded.updated_at;
INSERT OR IGNORE INTO product_categories (product_id, category_id) VALUES ('0e93aefe-6c5c-b77d-8e6f-1d97f44faf14', 'f90005a8-dfd0-4d9d-e74f-37545547d425');
INSERT INTO audit_log (actor_type, actor_name, action, entity_type, after, created_at) VALUES ('system', 'استيراد سلة', 'import.salla_products', 'product', '{"products": 31, "categories": 16}', 1795313176526);
