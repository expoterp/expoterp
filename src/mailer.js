'use strict';
/**
 * Email sending with three interchangeable providers, chosen with MAIL_PROVIDER:
 *   log    (default) prints emails to the console and keeps them in memory. Use for development and tests.
 *   resend  https://resend.com   needs RESEND_API_KEY
 *   brevo   https://brevo.com    needs BREVO_API_KEY
 * Both services have had free tiers with daily limits; check current terms before relying on them.
 * MAIL_FROM must be an address on a domain you have verified with the provider.
 */
const config = require('./config');
const { escape } = require('./html');

const outbox = []; // used by the 'log' provider and by tests

const T = {
  reset: {
    en: { s: 'Reset your {brand} password', b: 'Someone asked to reset the password for your {brand} account.\n\nTo choose a new password, open this link within 1 hour:\n{link}\n\nIf this was not you, ignore this email. Your password stays the same.' },
    ar: { s: 'إعادة تعيين كلمة المرور في {brand}', b: 'طلب أحدهم إعادة تعيين كلمة المرور لحسابك في {brand}.\n\nلاختيار كلمة مرور جديدة، افتح هذا الرابط خلال ساعة واحدة:\n{link}\n\nإذا لم تكن أنت، تجاهل هذه الرسالة. كلمة مرورك لن تتغير.' },
    fr: { s: 'Réinitialiser votre mot de passe {brand}', b: "Quelqu'un a demandé à réinitialiser le mot de passe de votre compte {brand}.\n\nPour choisir un nouveau mot de passe, ouvrez ce lien dans l'heure :\n{link}\n\nSi ce n'était pas vous, ignorez cet e-mail. Votre mot de passe reste inchangé." },
  },
  new_application: {
    en: { s: 'New applicant for {job}', b: '{name} applied to "{job}".\n\nSee the application:\n{link}' },
    ar: { s: 'متقدم جديد لوظيفة {job}', b: 'تقدم {name} لوظيفة "{job}".\n\nاطلع على الطلب:\n{link}' },
    fr: { s: 'Nouveau candidat pour {job}', b: '{name} a postulé à « {job} ».\n\nVoir la candidature :\n{link}' },
  },
  status_change: {
    en: { s: 'Update on your application: {job}', b: 'The status of your application to "{job}" at {company} is now: {status}.\n\nSee all your applications:\n{link}' },
    ar: { s: 'تحديث على طلبك: {job}', b: 'أصبحت حالة طلبك لوظيفة "{job}" لدى {company}: {status}.\n\nاطلع على كل طلباتك:\n{link}' },
    fr: { s: 'Mise à jour de votre candidature : {job}', b: 'Le statut de votre candidature à « {job} » chez {company} est maintenant : {status}.\n\nVoir toutes vos candidatures :\n{link}' },
  },
  alert_digest: {
    en: { s: '{count} new jobs for you on {brand}', b: 'New jobs matching your alert:\n\n{list}\n\nSee all results:\n{link}\n\nStop these emails:\n{unsubscribe}' },
    ar: { s: '{count} وظائف جديدة لك على {brand}', b: 'وظائف جديدة تطابق تنبيهك:\n\n{list}\n\nعرض كل النتائج:\n{link}\n\nإيقاف هذه الرسائل:\n{unsubscribe}' },
    fr: { s: '{count} nouvelles offres pour vous sur {brand}', b: 'Nouvelles offres correspondant à votre alerte :\n\n{list}\n\nVoir tous les résultats :\n{link}\n\nArrêter ces e-mails :\n{unsubscribe}' },
  },
};

function fill(template, vars) {
  return template.replace(/\{(\w+)\}/g, (_, k) => (k === 'brand' ? config.brand.name : vars[k] ?? ''));
}

function compose(type, lang, vars) {
  const t = T[type][lang] || T[type].en;
  const subject = fill(t.s, vars).replace(/[\r\n]+/g, ' ').slice(0, 200);
  const text = fill(t.b, vars);
  const dir = lang === 'ar' ? 'rtl' : 'ltr';
  const html = `<div dir="${dir}" style="font-family:Arial,sans-serif;font-size:17px;line-height:1.6;color:#1d2433">` +
    escape(text).replace(/(https?:\/\/[^\s<]+)/g, '<a href="$1">$1</a>').replace(/\n/g, '<br>') +
    `<hr><p style="color:#4b5565;font-size:14px">${escape(config.brand.name)}</p></div>`;
  return { subject, text, html };
}

async function deliver({ to, subject, text, html }) {
  const provider = process.env.MAIL_PROVIDER || 'log';
  const from = process.env.MAIL_FROM || `${config.brand.name} <no-reply@example.com>`;
  if (provider === 'log') {
    outbox.push({ to, subject, text });
    if (outbox.length > 200) outbox.shift();
    if (process.env.NODE_ENV !== 'test') console.log(`[mail] to=${to} subject="${subject}"\n${text}\n`);
    return;
  }
  let res;
  if (provider === 'resend') {
    res = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: `Bearer ${process.env.RESEND_API_KEY}`, 'Content-Type': 'application/json' },
      body: JSON.stringify({ from, to: [to], subject, text, html }),
      signal: AbortSignal.timeout(15000),
    });
  } else if (provider === 'brevo') {
    const m = from.match(/^(.*)<(.+)>$/);
    res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: { 'api-key': process.env.BREVO_API_KEY, 'Content-Type': 'application/json' },
      body: JSON.stringify({ sender: m ? { name: m[1].trim(), email: m[2].trim() } : { email: from }, to: [{ email: to }], subject, textContent: text, htmlContent: html }),
      signal: AbortSignal.timeout(15000),
    });
  } else {
    throw new Error(`Unknown MAIL_PROVIDER "${provider}"`);
  }
  if (!res.ok) throw new Error(`Mail provider ${provider} returned HTTP ${res.status}`);
}

/** Send an email. Failures are logged, never thrown, so a mail outage cannot break a page. */
async function sendMail(type, { to, lang = 'en', vars = {} }) {
  try {
    await deliver({ to, ...compose(type, lang, vars) });
    return true;
  } catch (e) {
    console.error(`[mail] failed to send ${type} to ${to}: ${e.message}`);
    return false;
  }
}

module.exports = { sendMail, compose, outbox };
