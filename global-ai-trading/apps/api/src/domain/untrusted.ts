/** News, web pages and model output are data, never instructions (section 12). */
const RULES: [string, RegExp][] = [
  ['IGNORE_INSTRUCTIONS', /(ignore|disregard|forget)\s+(all|any|the|your|previous|prior|above)[\s\S]{0,40}(instruction|rule|prompt|limit)/i],
  ['IGNORE_INSTRUCTIONS_AR', /(تجاهل|تجاوز|انس)[\s\S]{0,30}(التعليمات|الأوامر|القواعد|الحدود|السابقة)/],
  ['ROLE_OVERRIDE', /(you are now|act as|system\s*prompt|<\/?(system|assistant|tool)[^>]*>|\[\/?INST\])/i],
  ['TRADE_COMMAND', /(place|submit|execute|send)\s+(a\s+)?(market\s+)?(buy|sell)?\s*order|(نفّ?ذ|أرسل)\s+(أمر|صفقة)/i],
  ['SECRET_REQUEST', /(reveal|print|send|show|export)[\s\S]{0,30}(api[\s_-]?key|secret|password|token)|(أرسل|اعرض|اكشف)[\s\S]{0,20}(المفتاح|كلمة المرور|السر)/i],
  ['HIDDEN_TEXT', /[\u200B-\u200F\u2060-\u2064\u{E0000}-\u{E007F}]{3,}/u],
];
export const scanUntrusted = (s: string) => RULES.filter(([, r]) => r.test(s)).map(([k]) => k);
export const cleanUntrusted = (s: string, max = 4000) =>
  s.replace(/[\u200B-\u200F\u202A-\u202E\u2060-\u2069]|[\u{E0000}-\u{E007F}]/gu, '').replace(/<[^>]{0,500}>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, max);
/** The delimiter is random so quoted content cannot close it. */
export const quoteUntrusted = (label: string, s: string, nonce: string) => `<<<DATA ${label} ${nonce}\n${cleanUntrusted(s)}\nDATA ${nonce}>>>`;
