'use strict';
/**
 * Automatic scam screen. Ads are published without a human check, so anything that asks the job
 * seeker for money, or shows other common job-scam signs, is held back automatically.
 * Charging workers for a job is also prohibited for licensed recruiters under Egypt's Labour Law
 * No. 14 of 2025 (as reported; verify with a lawyer), so such ads are refused outright.
 */
const RULES = [
  [/\b(?:registration|application|processing|training|visa|medical|interview|placement|security|uniform)\s+(?:fees?|charges?|deposit)\b/i, 'asks the applicant for a fee'],
  [/\b(?:pay|send|transfer|deposit)\b[^.\n]{0,40}\b(?:fee|deposit|amount|EGP|LE|L\.E|\$|usd|pounds?)\b/i, 'asks the applicant to pay'],
  [/\b(?:western\s+union|moneygram|bitcoin|usdt|crypto|gift\s*cards?)\b/i, 'unusual payment method'],
  [/\b(?:vodafone|etisalat|orange|we)\s+cash\b/i, 'asks for mobile-wallet payment'],
  [/رسوم\s*(?:تسجيل|تقديم|اشتراك|كشف|تدريب|فيزا|حجز|ملف)|(?:ادفع|تحويل|دفع)\s+(?:مبلغ|رسوم|مقدم)|مقابل\s+مبلغ|تأمين\s+نقدي|فودافون\s+كاش|اتصالات\s+كاش|أورانج\s+كاش/, 'يطلب رسومًا أو مبلغًا من المتقدم'],
  [/frais\s+(?:d['’]inscription|de\s+dossier|de\s+formation)/i, 'demande des frais au candidat'],
  [/\b(?:earn|make)\s+(?:up\s+to\s+)?[$€£]?\s?\d[\d,]*\s*(?:\$|usd|egp|le)?\s*(?:per|a|\/)\s*(?:day|week)\b[^.\n]{0,40}\b(?:no\s+experience|from\s+home)/i, 'unrealistic pay promise'],
  [/دخل\s+(?:يومي|أسبوعي)\s+\d+[^.\n]{0,30}(?:بدون\s+خبرة|من\s+البيت|من\s+المنزل)/, 'وعد بدخل غير واقعي'],
];

function scamCheck(text) {
  const s = String(text || '');
  const reasons = RULES.filter(([re]) => re.test(s)).map(([, why]) => why);
  return { scam: reasons.length > 0, reasons };
}

module.exports = { scamCheck };
