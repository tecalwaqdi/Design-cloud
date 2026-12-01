import json
S = json.load(open('specs.json'))
INTRO = {
 'red': 'لونٌ دافئ يشبه الجمر، يمنح اليد حضوراً هادئاً وواثقاً.',
 'honey': 'درجات العسل والكهرمان تلتقط الضوء فتبدو القطعة حيّةً في كل زاوية.',
 'blue': 'زرقةٌ هادئة بطبقات طبيعية، تناسب الإطلالة اليومية والمناسبات.',
 'dark': 'قطعة بطابعٍ خاص لمن يحب التفرّد والهدوء.',
 'gold': 'قطعةٌ فاخرة تجمع الفصّ الطبيعي ولمسات اللون الذهبي، مناسبة للمناسبات والهدايا.',
}
out = {}
for k, (name, pal, price, cat, stone, setting, mode) in S.items():
    if not name: continue
    d = (f'<p><strong>{name}.</strong> {stone}، على {setting}. {INTRO[cat]}</p>'
         '<h3>التفاصيل</h3><ul>'
         f'<li>الفص: {stone}</li><li>التصميم: {setting}</li>'
         '<li>قطعة واحدة: كل خاتم فريد لا يتكرر، والصورة للقطعة نفسها</li>'
         '<li>المقاس: اختر مقاسك عند الطلب، ودليل المقاسات يساعدك على معرفته</li></ul>'
         '<h3>العناية بخاتمك</h3><ul><li>امسحه بقطعة قماش ناعمة بعد اللبس.</li>'
         '<li>أبعده عن العطور والمنظفات والماء الساخن.</li><li>احفظه منفرداً حتى لا يحتك بغيره.</li></ul>'
         '<p><em>الفصوص طبيعية، وقد تختلف الدرجات قليلاً بحسب الإضاءة.</em></p>')
    out[k] = dict(name=name, price=price, cat=cat, description=d,
                  metadata_title=f'{name} | نقش', metadata_description=f'{name} من نقش: {stone}، {setting}. قطعة واحدة فريدة.'[:300],
                  alt=f'{name} — {stone}')
json.dump(out, open('payloads.json', 'w'), ensure_ascii=False, indent=0)
print(len(out)); print(json.dumps(out['1'], ensure_ascii=False))
