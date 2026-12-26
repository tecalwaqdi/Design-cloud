INSERT INTO needs (key,label,description,icon,modules,features,sort) VALUES
('deaf','أصم','لا أسمع. أتعلم بالإشارة والصورة والنص.','ear-off','["tilawah","hifz","noorani","enrich","live","achievements","suggestions"]','["sign","haptics"]',1),
('hoh','ضعيف السمع','أسمع قليلًا أو بسماعة. أحتاج الصوت الواضح مع النص والصورة.','ear','["tilawah","hifz","noorani","enrich","live","achievements","suggestions"]','["audio","articulation","haptics"]',2),
('mute','أبكم أو صعوبة في النطق','أسمع وأفهم، وأعبّر باللمس والكتابة.','mic-off','["tilawah","hifz","noorani","enrich","live","achievements","suggestions"]','["audio","aac","articulation"]',3),
('deafmute','أصم أبكم','لا أسمع ولا أتكلم. أتعلم بالإشارة وأعبّر باللوحة.','hand','["tilawah","hifz","noorani","enrich","live","achievements","suggestions"]','["sign","aac","haptics"]',4),
('blind','كفيف','أتعلم بالسمع وقارئ الشاشة ولوحة المفاتيح.','eye-off','["tilawah","hifz","enrich","live","achievements","suggestions"]','["audio","narration"]',5),
('lowvision','ضعيف البصر','أحتاج خطًا كبيرًا وتباينًا عاليًا.','glasses','["tilawah","hifz","noorani","enrich","live","achievements","suggestions"]','["audio","articulation","bigText","highContrast"]',6),
('none','لا أحتاج تهيئة خاصة','أستخدم الواجهة الكاملة المعتادة.','user','["tilawah","hifz","noorani","enrich","live","achievements","suggestions"]','["audio","articulation"]',7);
INSERT INTO settings (key,value) VALUES
('name','تجسيد'),('slogan','القرآن بالطريقة التي تناسبك'),('color','#22409A'),
('registration_open','1'),('require_approval','0'),('teacher_signup','1'),('surahs','[]'),
('reciter_teach','https://everyayah.com/data/Minshawy_Teacher_128kbps/'),
('reciter_murattal','https://everyayah.com/data/Husary_128kbps/'),
('pt_read','10'),('pt_review','2'),('pt_ayah','10'),('pt_letter','10'),('pt_lesson','15'),('pt_sign','5'),('pt_attend','10');
INSERT INTO tasks (title,event_type,target,points,needs,sort) VALUES
('اقرأ سورة كاملة','read',1,20,'[]',1),
('راجع خمس آيات','review',5,20,'[]',2),
('أتقن آيتين جديدتين','ayah',2,30,'[]',3),
('شاهد مقطعًا بالإشارة','sign',1,15,'["deaf","deafmute"]',4),
('تدرّب على مخرج حرفين','letter',2,20,'["hoh","mute","lowvision","none"]',5);
INSERT INTO badges (title,description,metric,threshold,points,sort) VALUES
('البداية','أتقن أول آية','ayah',1,20,1),
('حافظ الفاتحة','أتقن آيات سورة الفاتحة السبع','surah:1',1,100,2),
('المواصل','تعلّم سبعة أيام متتالية','streak',7,90,3),
('خمسون آية','أتقن خمسين آية','ayah',50,200,4),
('عارف المخارج','أتقن مخارج الحروف كلها','letter',29,150,5),
('متم القاعدة','أنهِ ثمانية من دروس القاعدة','lesson',8,150,6),
('شهر من النور','تعلّم ثلاثين يومًا متتاليًا','streak',30,300,7);
INSERT INTO content (module,title,body,data,sort) VALUES
('noorani','الحروف المفردة','انظر إلى كل حرف، ولاحظ مكان النقاط وعددها.','ا ب ت ث ج ح خ د ذ ر ز س ش ص ض ط ظ ع غ ف ق ك ل م ن ه و ي',1),
('noorani','الحروف المركبة','يتغيّر شكل الحرف حين يتصل بغيره. ميّز الحرفين في كل بطاقة.','لا بت تث جح خد سش صض طظ عغ فق كل لم من نه هي يس',2),
('noorani','الحركات الثلاث','الفتحة فوق الحرف، والكسرة تحته، والضمة واو صغيرة فوقه.','بَ بِ بُ تَ تِ تُ جَ جِ جُ دَ دِ دُ سَ سِ سُ مَ مِ مُ',3),
('noorani','التنوين','التنوين حركتان: فتحتان أو كسرتان أو ضمتان.','بًا بٍ بٌ تًا تٍ تٌ دًا دٍ دٌ مًا مٍ مٌ نًا نٍ نٌ',4),
('noorani','حروف المد','الألف بعد فتح، والواو بعد ضم، والياء بعد كسر.','بَا بُو بِي تَا تُو تِي نَا نُو نِي مَا مُو مِي لَا لُو لِي',5),
('noorani','حرفا اللين','الواو والياء الساكنتان بعد فتح.','بَوْ بَيْ خَوْ خَيْ سَوْ سَيْ قَوْ قَيْ عَوْ عَيْ',6),
('noorani','السكون','الحرف الساكن لا حركة له، وعلامته السكون.','أَبْ أَتْ أَدْ أَسْ أَلْ أَمْ أَنْ إِبْ إِتْ إِنْ أُبْ أُمْ',7),
('noorani','الشدّة','الشدّة حرفان من جنس واحد: ساكن ثم متحرك.','أَبَّ أَتَّ أَدَّ أَسَّ أَلَّ أَمَّ أَنَّ رَبِّ إِنَّ ثُمَّ',8);
INSERT INTO content (module,title,ref,sort) VALUES
('phrase','السلام عليكم','تحية',1),('phrase','وعليكم السلام','تحية',2),('phrase','شكرًا','تحية',3),('phrase','جزاك الله خيرًا','تحية',4),
('phrase','فهمت','في الدرس',5),('phrase','لم أفهم','في الدرس',6),('phrase','أعد من فضلك','في الدرس',7),('phrase','أبطئ قليلًا','في الدرس',8),
('phrase','عندي سؤال','في الدرس',9),('phrase','انتهيت','في الدرس',10),('phrase','أنا جاهز للتسميع','في الدرس',11),
('phrase','أحتاج مساعدة','احتياجات',12),('phrase','أريد ماء','احتياجات',13),('phrase','أريد الذهاب إلى دورة المياه','احتياجات',14),('phrase','أنا متعب','احتياجات',15),('phrase','اتصل بأهلي','احتياجات',16),
('phrase','نعم','إجابات',17),('phrase','لا','إجابات',18),('phrase','لا أعرف','إجابات',19),('phrase','انتظر لحظة','إجابات',20);
