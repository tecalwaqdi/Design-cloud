const CHECKED = '2026-12-27';
const US = [
  ['2026-12-25', 'Christmas'], ['2027-01-01', "New Year's Day"], ['2027-01-18', 'Martin Luther King Jr. Day'], ['2027-02-15', "Washington's Birthday"], ['2027-03-26', 'Good Friday'], ['2027-05-31', 'Memorial Day'],
  ['2027-06-18', 'Juneteenth (observed)'], ['2027-07-05', 'Independence Day (observed)'], ['2027-09-06', 'Labor Day'], ['2027-11-25', 'Thanksgiving'], ['2027-11-26', 'Day after Thanksgiving', '13:00'], ['2027-12-24', 'Christmas (observed)'],
];
const LSE = [['2026-12-24', 'Christmas Eve', '12:30'], ['2026-12-25', 'Christmas'], ['2026-12-28', 'Boxing Day (substitute)'], ['2026-12-31', "New Year's Eve", '12:30'], ['2027-01-01', "New Year's Day"], ['2027-03-26', 'Good Friday'], ['2027-03-29', 'Easter Monday'], ['2027-05-03', 'Early May Bank Holiday'], ['2027-05-31', 'Spring Bank Holiday'], ['2027-08-30', 'Summer Bank Holiday'], ['2027-12-24', 'Christmas Eve', '12:30'], ['2027-12-27', 'Christmas (substitute)'], ['2027-12-28', 'Boxing Day (substitute)'], ['2027-12-31', "New Year's Eve", '12:30']];
const EU = [['2027-01-01', "New Year's Day"], ['2027-03-26', 'Good Friday'], ['2027-03-29', 'Easter Monday'], ['2027-12-24', 'Christmas Eve']];
const TSE = ['2027-01-01', '2027-01-11', '2027-02-11', '2027-02-23', '2027-03-22', '2027-04-29', '2027-05-03', '2027-05-04', '2027-05-05', '2027-07-19', '2027-08-11', '2027-09-20', '2027-09-23', '2027-10-11', '2027-11-03', '2027-11-23', '2027-12-31'].map((d) => [d, 'Holiday']);
const h = (l: string[][]) => l.map(([date, name, close]) => (close ? { date, name, close } : { date, name }));
const NYSE_SRC = 'https://www.nyse.com/markets/hours-calendars';
type X = [mic: string, code: string, name: string, nameAr: string, country: string, region: string, tz: string, cur: string, open: string, close: string, weekend: number[], hol: string[][], src: string, verified: boolean, settle: number, breaks?: { from: string; to: string }[]];
const X: X[] = [
  ['XNYS', 'NYSE', 'New York Stock Exchange', 'بورصة نيويورك', 'US', 'AMERICAS', 'America/New_York', 'USD', '09:30', '16:00', [0, 6], US, NYSE_SRC, true, 1],
  ['XNAS', 'NASDAQ', 'Nasdaq', 'ناسداك', 'US', 'AMERICAS', 'America/New_York', 'USD', '09:30', '16:00', [0, 6], US, NYSE_SRC, true, 1],
  ['ARCX', 'ARCA', 'NYSE Arca', 'نيويورك أركا', 'US', 'AMERICAS', 'America/New_York', 'USD', '09:30', '16:00', [0, 6], US, NYSE_SRC, true, 1],
  ['XTSE', 'TSX', 'Toronto Stock Exchange', 'بورصة تورونتو', 'CA', 'AMERICAS', 'America/Toronto', 'CAD', '09:30', '16:00', [0, 6], [['2027-01-01', "New Year's Day"], ['2027-03-26', 'Good Friday'], ['2027-07-01', 'Canada Day']], 'https://www.tsx.com/en/trading/calendars-and-trading-hours', false, 1],
  ['XLON', 'LSE', 'London Stock Exchange', 'بورصة لندن', 'GB', 'EUROPE', 'Europe/London', 'GBP', '08:00', '16:30', [0, 6], LSE, 'https://www.londonstockexchange.com/equities-trading/business-days', false, 2],
  ['XETR', 'XETRA', 'Deutsche Börse Xetra', 'زيترا - ألمانيا', 'DE', 'EUROPE', 'Europe/Berlin', 'EUR', '09:00', '17:30', [0, 6], [...EU, ['2027-12-31', "New Year's Eve"]], 'https://www.xetra.com/xetra-en/trading/trading-calendar-and-trading-hours', false, 2],
  ['XPAR', 'EPA', 'Euronext Paris', 'يورونكست باريس', 'FR', 'EUROPE', 'Europe/Paris', 'EUR', '09:00', '17:30', [0, 6], EU.slice(0, 3), 'https://www.euronext.com/en/trade/trading-hours-holidays', false, 2],
  ['XAMS', 'AMS', 'Euronext Amsterdam', 'يورونكست أمستردام', 'NL', 'EUROPE', 'Europe/Amsterdam', 'EUR', '09:00', '17:30', [0, 6], EU.slice(0, 3), 'https://www.euronext.com/en/trade/trading-hours-holidays', false, 2],
  ['XSWX', 'SIX', 'SIX Swiss Exchange', 'بورصة سويسرا', 'CH', 'EUROPE', 'Europe/Zurich', 'CHF', '09:00', '17:30', [0, 6], EU, 'https://www.six-group.com/en/products-services/the-swiss-stock-exchange/market-data/news-tools/trading-currency-holiday-calendar.html', false, 2],
  ['XTKS', 'TSE', 'Tokyo Stock Exchange', 'بورصة طوكيو', 'JP', 'ASIA', 'Asia/Tokyo', 'JPY', '09:00', '15:30', [0, 6], TSE, 'https://www.jpx.co.jp/english/corporate/about-jpx/calendar/', false, 2, [{ from: '11:30', to: '12:30' }]],
  ['XHKG', 'HKEX', 'Hong Kong Stock Exchange', 'بورصة هونغ كونغ', 'HK', 'ASIA', 'Asia/Hong_Kong', 'HKD', '09:30', '16:00', [0, 6], [['2027-01-01', "New Year's Day"], ['2027-03-26', 'Good Friday'], ['2027-03-29', 'Easter Monday'], ['2027-07-01', 'HKSAR Day'], ['2027-10-01', 'National Day']], 'https://www.hkex.com.hk/Services/Trading/Securities/Overview/Trading-Calendar-and-Holiday-Schedule', false, 2, [{ from: '12:00', to: '13:00' }]],
  ['XNSE', 'NSE', 'National Stock Exchange of India', 'البورصة الوطنية الهندية', 'IN', 'ASIA', 'Asia/Kolkata', 'INR', '09:15', '15:30', [0, 6], [['2027-01-26', 'Republic Day'], ['2027-03-26', 'Good Friday']], 'https://www.nseindia.com/resources/exchange-communication-holidays', false, 1],
  ['XASX', 'ASX', 'Australian Securities Exchange', 'بورصة أستراليا', 'AU', 'ASIA', 'Australia/Sydney', 'AUD', '10:00', '16:00', [0, 6], [['2027-01-01', "New Year's Day"], ['2027-01-26', 'Australia Day'], ['2027-03-26', 'Good Friday'], ['2027-03-29', 'Easter Monday']], 'https://www.asx.com.au/markets/market-resources/trading-hours-calendar', false, 2],
  ['XSAU', 'TADAWUL', 'Saudi Exchange', 'السوق المالية السعودية', 'SA', 'GCC', 'Asia/Riyadh', 'SAR', '10:00', '15:00', [5, 6], [['2027-02-22', 'Founding Day'], ['2027-09-23', 'National Day']], 'https://www.saudiexchange.sa', false, 2],
  ['XADS', 'ADX', 'Abu Dhabi Securities Exchange', 'سوق أبوظبي للأوراق المالية', 'AE', 'GCC', 'Asia/Dubai', 'AED', '10:00', '15:00', [0, 6], [['2027-01-01', "New Year's Day"]], 'https://www.adx.ae', false, 2],
  ['XDFM', 'DFM', 'Dubai Financial Market', 'سوق دبي المالي', 'AE', 'GCC', 'Asia/Dubai', 'AED', '10:00', '15:00', [0, 6], [['2027-01-01', "New Year's Day"]], 'https://www.dfm.ae', false, 2],
  ['DSMD', 'QSE', 'Qatar Stock Exchange', 'بورصة قطر', 'QA', 'GCC', 'Asia/Qatar', 'QAR', '09:30', '13:10', [5, 6], [['2027-12-18', 'National Day']], 'https://www.qe.com.qa', false, 2],
  ['XKUW', 'BKW', 'Boursa Kuwait', 'بورصة الكويت', 'KW', 'GCC', 'Asia/Kuwait', 'KWD', '09:00', '12:40', [5, 6], [['2027-02-25', 'National Day']], 'https://www.boursakuwait.com.kw', false, 3],
];
export const EXCHANGES = X.map(([mic, code, name, nameAr, country, region, timezone, currency, open, close, weekend, hol, src, ok, settlementDays, breaks]) => ({ mic, code, name, nameAr, country, region, timezone, currency, open, close, breaks: breaks ?? [], weekend, holidays: h(hol), calendarSource: src, calendarVerifiedAt: ok ? new Date(`${CHECKED}T00:00:00Z`) : null, settlementDays }));

interface I { mic: string; symbol: string; name: string; nameAr: string; type: string; currency: string; simBase?: number; tickSize?: string; lotSize?: string; minQty?: string; priceUnit?: string; isin?: string; listingGroup?: string; tradable?: boolean; blockReason?: string; spec?: object; multiplier?: string }
const i = (mic: string, symbol: string, name: string, nameAr: string, currency: string, simBase: number, x: Partial<I> = {}): I => ({ mic, symbol, name, nameAr, currency, simBase, type: 'STOCK', ...x });
const later = (what: string) => ({ tradable: false, blockReason: `${what}: المنتج معرّف بخصائصه، لكنه مغلق للتنفيذ لأنه لا يوجد هنا ربط مع وسيط يدعمه بعد` });
export const INSTRUMENTS: I[] = [
  i('XNAS', 'AAPL', 'Apple Inc.', 'آبل', 'USD', 230, { isin: 'US0378331005', listingGroup: 'APPLE' }),
  i('XNAS', 'MSFT', 'Microsoft Corp.', 'مايكروسوفت', 'USD', 430, { isin: 'US5949181045' }),
  i('XNAS', 'NVDA', 'NVIDIA Corp.', 'إنفيديا', 'USD', 140, { isin: 'US67066G1040' }),
  i('XNAS', 'ABC', 'ABC Learning Co. (fictional)', 'شركة تعليمية وهمية', 'USD', 50),
  i('XLON', 'ABC', 'ABC Learning plc (fictional)', 'شركة تعليمية وهمية - لندن', 'GBP', 820, { priceUnit: '0.01', tickSize: '0.1' }),
  i('XNYS', 'KO', 'Coca-Cola Co.', 'كوكا كولا', 'USD', 65, { isin: 'US1912161007' }),
  i('ARCX', 'SPY', 'SPDR S&P 500 ETF Trust', 'صندوق مؤشر S&P 500', 'USD', 580, { type: 'ETF', isin: 'US78462F1030' }),
  i('ARCX', 'VT', 'Vanguard Total World Stock ETF', 'صندوق الأسهم العالمية', 'USD', 120, { type: 'ETF' }),
  i('XLON', 'VOD', 'Vodafone Group plc', 'فودافون', 'GBP', 75, { priceUnit: '0.01', tickSize: '0.01', isin: 'GB00BH4HKS39' }),
  i('XETR', 'APC', 'Apple Inc. (Xetra)', 'آبل - زيترا', 'EUR', 212, { isin: 'US0378331005', listingGroup: 'APPLE', tickSize: '0.05' }),
  i('XETR', 'SAP', 'SAP SE', 'ساب', 'EUR', 230, { tickSize: '0.05', isin: 'DE0007164600' }),
  i('XPAR', 'MC', 'LVMH', 'إل في إم إتش', 'EUR', 620, { tickSize: '0.05' }),
  i('XTKS', '7203', 'Toyota Motor Corp.', 'تويوتا', 'JPY', 2700, { tickSize: '1', lotSize: '100', minQty: '100', isin: 'JP3633400001' }),
  i('XHKG', '0700', 'Tencent Holdings', 'تنسنت', 'HKD', 410, { tickSize: '0.2', lotSize: '100', minQty: '100' }),
  i('XSAU', '2222', 'Saudi Aramco', 'أرامكو السعودية', 'SAR', 28, { tickSize: '0.02', isin: 'SA14TG012N13' }),
  i('XSAU', '1120', 'Al Rajhi Bank', 'مصرف الراجحي', 'SAR', 95, { tickSize: '0.1' }),
  i('XDFM', 'EMAAR', 'Emaar Properties', 'إعمار العقارية', 'AED', 9, { tickSize: '0.01' }),
  { mic: 'XNYS', symbol: 'US10Y-DEMO', name: 'US Treasury 10Y (example)', nameAr: 'سند خزانة أمريكي (مثال)', type: 'BOND', currency: 'USD', priceUnit: '0.01', minQty: '1000', lotSize: '1000', spec: { couponPct: 4.25, frequency: 2, maturity: '2036-11-15', dayCount: 'ACT/ACT', quote: 'PERCENT_OF_PAR_CLEAN' }, ...later('السندات') },
  { mic: 'XNYS', symbol: 'EURUSD', name: 'Euro / US Dollar', nameAr: 'يورو / دولار', type: 'FX', currency: 'USD', tickSize: '0.00001', minQty: '1000', lotSize: '1000', simBase: 1.08, spec: { base: 'EUR', quote: 'USD', settlement: 'T+2', session: '24x5' }, ...later('العملات') },
  { mic: 'XNAS', symbol: 'AAPL-C-DEMO', name: 'AAPL call option (example)', nameAr: 'خيار شراء على آبل (مثال)', type: 'OPTION', currency: 'USD', multiplier: '100', spec: { underlying: 'AAPL', right: 'CALL', strike: 250, expiry: '2027-06-18', style: 'AMERICAN', settlement: 'PHYSICAL' }, ...later('الخيارات') },
  { mic: 'XNYS', symbol: 'INDEX-FUT-DEMO', name: 'Equity index future (example)', nameAr: 'عقد آجل على مؤشر (مثال)', type: 'FUTURE', currency: 'USD', multiplier: '50', tickSize: '0.25', spec: { expiry: '2027-03-19', settlement: 'CASH', marginRequired: true }, ...later('العقود الآجلة') },
];
export const FX: [string, string, string, string, string][] = [
  ['USD', 'SAR', '3.75', 'PEG', 'REFERENCE'], ['USD', 'AED', '3.6725', 'PEG', 'REFERENCE'],
  ['EUR', 'USD', '1.09', 'SIM', 'SIMULATED'], ['GBP', 'USD', '1.28', 'SIM', 'SIMULATED'], ['USD', 'JPY', '151', 'SIM', 'SIMULATED'], ['USD', 'HKD', '7.79', 'SIM', 'SIMULATED'], ['USD', 'CAD', '1.38', 'SIM', 'SIMULATED'], ['USD', 'CHF', '0.88', 'SIM', 'SIMULATED'], ['AUD', 'USD', '0.65', 'SIM', 'SIMULATED'], ['USD', 'INR', '84.5', 'SIM', 'SIMULATED'], ['USD', 'QAR', '3.64', 'PEG', 'REFERENCE'], ['KWD', 'USD', '3.25', 'SIM', 'SIMULATED'],
];

/** status: DOCUMENTED = stated in general by a source; UNVERIFIED = not confirmed; UNAVAILABLE. "Confirmed for my account" is only ever set from a live connection. */
type F = [key: string, value: string, status: 'DOCUMENTED' | 'UNVERIFIED' | 'UNAVAILABLE', url: string];
const f = (l: F[]) => l.map(([key, value, status, sourceUrl]) => ({ key, value, status, sourceUrl, checkedAt: CHECKED }));
export const BROKERS = [
  { id: 'SIM', name: 'Local simulator', nameAr: 'المحاكي المحلي', adapterKey: 'SIM', facts: f([['paper', 'أموال افتراضية وأسعار تعليمية دون أي حساب خارجي', 'DOCUMENTED', ''], ['automation', 'كل الوظائف متاحة', 'DOCUMENTED', '']]) },
  { id: 'ALPACA', name: 'Alpaca (Paper only)', nameAr: 'ألباكا (تجريبي فقط)', adapterKey: 'ALPACA', facts: f([
    ['paper', 'حساب Paper للتداول التجريبي عبر Trading API', 'DOCUMENTED', 'https://docs.alpaca.markets/docs/paper-trading'], ['integration', 'REST وWebSocket بمفتاحين API', 'DOCUMENTED', 'https://docs.alpaca.markets/docs/working-with-orders'], ['markets', 'الأسهم وصناديق المؤشرات الأمريكية', 'DOCUMENTED', 'https://docs.alpaca.markets/docs/trading-api'],
    ['limits', 'نحو 200 طلب في الدقيقة وفق ردود المنتدى الرسمي', 'UNVERIFIED', 'https://forum.alpaca.markets/t/executing-orders/12029'], ['tadawul', 'سوق السعودية متاح عبر Broker API للشركاء (تجريبي) وليس لحساب Trading API الفردي', 'DOCUMENTED', 'https://docs.alpaca.markets/us/docs/global-stocks-xsau.md'],
    ['countries', 'لم تتأكد أهلية فتح حساب حقيقي فردي للمقيم في السعودية', 'UNVERIFIED', 'https://alpaca.markets/support'], ['data', 'بيانات IEX المجانية تغطي منصة واحدة؛ البيانات الموحدة باشتراك', 'UNVERIFIED', 'https://docs.alpaca.markets/docs/about-market-data-api'], ['fees', 'تحقق من جدول الرسوم الحالي قبل أي حساب حقيقي', 'UNVERIFIED', 'https://alpaca.markets/disclosures']]) },
  { id: 'IBKR', name: 'Interactive Brokers', nameAr: 'إنتراكتيف بروكرز', adapterKey: 'IBKR', facts: f([
    ['integration', 'TWS API عبر TWS أو IB Gateway مع تسجيل دخول المستخدم بنفسه', 'DOCUMENTED', 'https://www.interactivebrokers.com/docs/tws-api'], ['executions', 'IB Gateway يعيد تنفيذات اليوم الحالي منذ منتصف الليل فقط', 'DOCUMENTED', 'https://www.interactivebrokers.com/docs/tws-api/doc/order-management/execution-details'],
    ['paper', 'منافذ التجريبي 4002 و7497، ومنافذ الحقيقي 4001 و7496', 'UNVERIFIED', 'https://www.interactivebrokers.com/docs/tws-api'], ['countries', 'أهلية المقيم في السعودية والأسواق المتاحة لحسابه تحتاج تأكيداً من الوسيط', 'UNVERIFIED', 'https://www.interactivebrokers.com'], ['data', 'بيانات الأسواق اللحظية باشتراكات منفصلة', 'UNVERIFIED', 'https://www.interactivebrokers.com'], ['fees', 'تختلف حسب السوق وخطة التسعير', 'UNVERIFIED', 'https://www.interactivebrokers.com']]) },
  { id: 'DERAYAH', name: 'Derayah Financial', nameAr: 'دراية المالية', adapterKey: 'PENDING', facts: f([
    ['integration', 'لم أجد توثيقاً عاماً لواجهة API للأفراد', 'UNVERIFIED', 'https://www.derayah.com'], ['tradingview', 'لدى دراية صفحة وسيط على TradingView؛ وهذا لا يعني وجود API يمكن لهذه المنصة استخدامه', 'DOCUMENTED', 'https://www.tradingview.com/broker/Derayah'], ['paper', 'لا يتوفر حساب تجريبي وفق صفحة TradingView', 'UNVERIFIED', 'https://www.tradingview.com/broker/Derayah'], ['automation', 'تنفيذ يدوي بمسودة إلى أن تتوفر صلاحية موثقة', 'UNAVAILABLE', '']]) },
  { id: 'DERAYAH_GLOBAL', name: 'Derayah Global', nameAr: 'دراية جلوبل', adapterKey: 'PENDING', facts: f([
    ['markets', 'أسهم وصناديق وخيارات في أكثر من بورصة عبر الموقع والتطبيق والهاتف', 'DOCUMENTED', 'https://apps.apple.com/sa/app/derayah-global/id1449594574'], ['integration', 'لم أجد توثيقاً عاماً لواجهة API للأفراد', 'UNVERIFIED', 'https://www.derayah.com'], ['infrastructure', 'استثمار دراية في Alpaca لا يثبت أن حسابك لديها يعمل عبر Alpaca Trading API', 'DOCUMENTED', 'https://alpaca.markets/blog/alpaca-and-saudis-derayah-financial-announce-partnership-and-strategic-investment/'], ['automation', 'تنفيذ يدوي بمسودة إلى أن تتوفر صلاحية موثقة', 'UNAVAILABLE', '']]) },
];
export const DEMO_RULES = {
  timeframe: '1m',
  entry: { mode: 'all', conditions: [{ left: { ind: 'sma', period: 2 }, op: 'crosses_above', right: { ind: 'sma', period: 6 } }] },
  exit: { mode: 'any', conditions: [{ left: { ind: 'sma', period: 2 }, op: 'crosses_below', right: { ind: 'sma', period: 6 } }] },
  sizing: { type: 'fixed_cash', value: 2000 }, protection: { stopLossPct: 3, takeProfitPct: 5 },
};
export const JOBS: [string, string, string, number, boolean][] = [
  // key, Arabic, English, every seconds, safe to repeat
  ['orders.sweep', 'متابعة الأوامر العالقة', 'Order recovery', 5, true],
  ['orders.sync', 'متابعة الأوامر لدى الوسطاء', 'Order tracking', 5, true],
  ['strategies.run', 'تشغيل الاستراتيجيات', 'Strategy runner', 10, true],
  ['market.quotes', 'تحديث الأسعار والتنبيهات', 'Quotes and price alerts', 15, true],
  ['news.fetch', 'جلب الأخبار', 'News feeds', 600, true],
  ['risk.monitor', 'مراقبة حدود الخسارة', 'Loss limit monitor', 20, true],
  ['books.settle', 'تسوية النقد وأحداث الشركات', 'Settlement and corporate actions', 60, true],
  ['accounts.reconcile', 'مطابقة الحسابات', 'Account reconciliation', 300, true],
  ['agents.run', 'تشغيل الوكلاء', 'Agent runner', 60, true],
  ['notifications.send', 'إرسال الإشعارات', 'Notification delivery', 5, true],
  ['reports.schedule', 'التقارير المجدولة', 'Scheduled reports', 60, true],
  ['system.metrics', 'مراقبة الخدمات', 'Service monitoring', 30, true],
  ['browser.expire', 'إغلاق جلسات المتصفح المنتهية', 'Browser session expiry', 30, true],
  ['backup.daily', 'النسخ الاحتياطي المشفّر', 'Encrypted backup', 86400, true],
  ['retention.prune', 'تطبيق سياسة الاحتفاظ', 'Data retention', 86400, true],
];
