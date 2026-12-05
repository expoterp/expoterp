'use strict';
// UI strings. Arabic and French were drafted by an AI and MUST be reviewed by
// native speakers before launch.

const STRINGS = {
  en: {
    nav_jobs: 'Find jobs', nav_employers: 'For employers', nav_dashboard: 'My dashboard', nav_profile: 'My profile',
    nav_login: 'Sign in', nav_register: 'Create free account', nav_logout: 'Sign out', nav_post: 'Post a job',
    a11y_text: 'Text size', a11y_contrast: 'High contrast', skip: 'Skip to content',
    hero_title: 'Your experience is your strength.',
    hero_sub: 'Jobs across Africa and the Middle East from employers who do not set age limits. Free for job seekers, always.',
    search_q: 'Job title, skill or company', search_country: 'Country', search_any_country: 'Any country',
    search_type: 'Work type', search_any_type: 'Any type', search_remote: 'Remote only', search_btn: 'Search jobs',
    stat_jobs: 'open jobs', stat_employers: 'age-inclusive employers', stat_countries: 'countries',
    why_title: 'How it works', why_1_t: 'No age limits', why_1: 'Every listing is checked automatically. Jobs with age caps or age ranges are removed.',
    why_2_t: 'Built for experience', why_2: 'Search by flexible, part-time, consulting and remote work, and show the years of experience you bring.',
    why_3_t: 'Report unfair ads', why_3: 'See an age limit we missed? Report it in one click and our team reviews it.',
    featured: 'Featured jobs', latest: 'Latest jobs', view_all: 'View all jobs',
    emp_cta_t: 'Hiring? Reach proven professionals.', emp_cta: 'Post jobs for free. Sign the Age-Inclusive Pledge and get the badge.',
    results: 'jobs found', no_results: 'No jobs match your search yet. Try fewer filters.',
    prev: 'Previous', next: 'Next', posted: 'Posted', via: 'via', remote: 'Remote', apply: 'Apply now',
    apply_external: 'Apply on the employer’s site', save: 'Save job', saved: 'Saved', report: 'Report an age limit or problem',
    cover_note: 'Short note to the employer (optional)', apply_sent: 'Your application was sent.', already_applied: 'You have already applied to this job.',
    login_to_apply: 'Sign in or create a free account to apply.', experience_min: 'Experience required', years: 'years', salary: 'Salary',
    pledge_badge: 'Age-Inclusive Employer', imported_note: 'This listing comes from a partner job feed and passed our age-limit check.',
    email: 'Email', password: 'Password', password_hint: 'At least 10 characters', name: 'Full name', company_name: 'Company name',
    i_am: 'I am', role_seeker: 'Looking for work', role_employer: 'Hiring', register_btn: 'Create account', login_btn: 'Sign in',
    no_account: 'No account yet?', have_account: 'Already have an account?', bad_login: 'Email or password is incorrect.',
    email_taken: 'An account with this email already exists.', too_many: 'Too many attempts. Please wait 15 minutes.',
    consent: 'I agree to the Terms and the Privacy Policy.',
    headline: 'Professional headline', country: 'Country', city: 'City', years_exp: 'Years of experience', skills: 'Skills (comma separated)',
    languages: 'Languages', work_types: 'Preferred work types', open_remote: 'Open to remote work', summary: 'About me', phone: 'Phone (shown only to employers you apply to)',
    visible: 'Let verified employers find my profile', save_btn: 'Save', saved_ok: 'Saved.',
    wt_full_time: 'Full-time', wt_part_time: 'Part-time', wt_contract: 'Contract', wt_consulting: 'Consulting / advisory', wt_flexible: 'Flexible hours', wt_volunteer: 'Volunteer / board',
    my_apps: 'My applications', my_saved: 'Saved jobs', none_yet: 'Nothing here yet.', status: 'Status',
    st_submitted: 'Submitted', st_viewed: 'Viewed', st_shortlisted: 'Shortlisted', st_interview: 'Interview', st_offer: 'Offer', st_rejected: 'Not selected', st_hired: 'Hired',
    my_jobs: 'My job posts', applicants: 'Applicants', close_job: 'Close job', closed: 'Closed', open: 'Open',
    pledge_t: 'The Age-Inclusive Pledge', pledge_sign: 'I sign the pledge on behalf of my company',
    pledge_required: 'You must sign the Age-Inclusive Pledge before posting jobs.',
    job_title: 'Job title', job_desc: 'Job description', work_type: 'Work type', is_remote: 'Remote possible',
    salary_min: 'Salary from', salary_max: 'Salary to', currency: 'Currency', min_exp: 'Minimum years of experience', publish: 'Publish job',
    age_blocked: 'This post contains an age limit or age-biased wording, which is not allowed here. Please remove:',
    report_reason: 'Reason', rr_age: 'It has an age limit or age-biased wording', rr_scam: 'Looks like a scam or asks for money', rr_other: 'Other problem',
    details: 'Details (optional)', send: 'Send', report_thanks: 'Thank you. Our team will review this listing.',
    admin: 'Admin', open_reports: 'Open reports', resolve: 'Resolve', remove_job: 'Remove job', feature_30: 'Feature 30 days',
    ingest_runs: 'Recent feed imports', not_found: 'Page not found.', forbidden: 'You do not have access to this page.', error: 'Something went wrong. Please try again.',
    footer_about: 'About', footer_privacy: 'Privacy', footer_terms: 'Terms', footer_pledge: 'Employer pledge',
    footer_note: 'Free for job seekers. Employers can post for free; optional paid upgrades fund the service.',
    contact_employer: 'Contact', view_profile: 'Profile', experience: 'Experience',
  },
  ar: {
    nav_jobs: 'ابحث عن وظيفة', nav_employers: 'لأصحاب العمل', nav_dashboard: 'لوحتي', nav_profile: 'ملفي الشخصي',
    nav_login: 'تسجيل الدخول', nav_register: 'أنشئ حساباً مجاناً', nav_logout: 'تسجيل الخروج', nav_post: 'انشر وظيفة',
    a11y_text: 'حجم الخط', a11y_contrast: 'تباين عالٍ', skip: 'انتقل إلى المحتوى',
    hero_title: 'خبرتك هي قوتك.',
    hero_sub: 'وظائف في أفريقيا والشرق الأوسط من أصحاب عمل لا يضعون حدوداً للعمر. مجاني للباحثين عن عمل دائماً.',
    search_q: 'المسمى الوظيفي أو المهارة أو الشركة', search_country: 'الدولة', search_any_country: 'أي دولة',
    search_type: 'نوع العمل', search_any_type: 'أي نوع', search_remote: 'عن بُعد فقط', search_btn: 'ابحث',
    stat_jobs: 'وظيفة متاحة', stat_employers: 'صاحب عمل ملتزم بعدم التمييز العمري', stat_countries: 'دولة',
    why_title: 'كيف يعمل', why_1_t: 'لا حدود للعمر', why_1: 'نفحص كل إعلان تلقائياً، ونحذف الوظائف التي تشترط عمراً معيناً.',
    why_2_t: 'مصمم لأصحاب الخبرة', why_2: 'ابحث عن عمل مرن أو جزئي أو استشاري أو عن بُعد، واعرض سنوات خبرتك.',
    why_3_t: 'أبلغ عن الإعلانات غير العادلة', why_3: 'وجدت شرط عمر فاتنا؟ أبلغ عنه بنقرة واحدة وسيراجعه فريقنا.',
    featured: 'وظائف مميزة', latest: 'أحدث الوظائف', view_all: 'عرض كل الوظائف',
    emp_cta_t: 'توظّف؟ تواصل مع محترفين أصحاب خبرة.', emp_cta: 'انشر وظائفك مجاناً. وقّع تعهد الشمول العمري واحصل على الشارة.',
    results: 'وظيفة', no_results: 'لا توجد وظائف مطابقة بعد. جرّب تقليل عوامل التصفية.',
    prev: 'السابق', next: 'التالي', posted: 'نُشرت', via: 'عبر', remote: 'عن بُعد', apply: 'قدّم الآن',
    apply_external: 'قدّم في موقع صاحب العمل', save: 'احفظ الوظيفة', saved: 'محفوظة', report: 'أبلغ عن شرط عمر أو مشكلة',
    cover_note: 'رسالة قصيرة لصاحب العمل (اختياري)', apply_sent: 'تم إرسال طلبك.', already_applied: 'لقد تقدمت لهذه الوظيفة من قبل.',
    login_to_apply: 'سجّل الدخول أو أنشئ حساباً مجانياً للتقديم.', experience_min: 'الخبرة المطلوبة', years: 'سنوات', salary: 'الراتب',
    pledge_badge: 'صاحب عمل شامل لكل الأعمار', imported_note: 'هذا الإعلان من مصدر وظائف شريك واجتاز فحص شروط العمر.',
    email: 'البريد الإلكتروني', password: 'كلمة المرور', password_hint: '10 أحرف على الأقل', name: 'الاسم الكامل', company_name: 'اسم الشركة',
    i_am: 'أنا', role_seeker: 'أبحث عن عمل', role_employer: 'أوظّف', register_btn: 'أنشئ الحساب', login_btn: 'دخول',
    no_account: 'ليس لديك حساب؟', have_account: 'لديك حساب بالفعل؟', bad_login: 'البريد الإلكتروني أو كلمة المرور غير صحيحة.',
    email_taken: 'يوجد حساب بهذا البريد الإلكتروني.', too_many: 'محاولات كثيرة. انتظر 15 دقيقة.',
    consent: 'أوافق على الشروط وسياسة الخصوصية.',
    headline: 'العنوان المهني', country: 'الدولة', city: 'المدينة', years_exp: 'سنوات الخبرة', skills: 'المهارات (افصل بينها بفواصل)',
    languages: 'اللغات', work_types: 'أنواع العمل المفضلة', open_remote: 'أقبل العمل عن بُعد', summary: 'نبذة عني', phone: 'الهاتف (يظهر فقط لأصحاب العمل الذين تتقدم إليهم)',
    visible: 'اسمح لأصحاب العمل الموثقين بالعثور على ملفي', save_btn: 'حفظ', saved_ok: 'تم الحفظ.',
    wt_full_time: 'دوام كامل', wt_part_time: 'دوام جزئي', wt_contract: 'عقد', wt_consulting: 'استشارات', wt_flexible: 'ساعات مرنة', wt_volunteer: 'تطوع / مجالس إدارة',
    my_apps: 'طلباتي', my_saved: 'الوظائف المحفوظة', none_yet: 'لا شيء هنا بعد.', status: 'الحالة',
    st_submitted: 'مُرسل', st_viewed: 'تمت المشاهدة', st_shortlisted: 'في القائمة المختصرة', st_interview: 'مقابلة', st_offer: 'عرض', st_rejected: 'لم يتم الاختيار', st_hired: 'تم التعيين',
    my_jobs: 'وظائفي المنشورة', applicants: 'المتقدمون', close_job: 'إغلاق الوظيفة', closed: 'مغلقة', open: 'مفتوحة',
    pledge_t: 'تعهد الشمول العمري', pledge_sign: 'أوقّع التعهد نيابة عن شركتي',
    pledge_required: 'يجب توقيع تعهد الشمول العمري قبل نشر الوظائف.',
    job_title: 'المسمى الوظيفي', job_desc: 'وصف الوظيفة', work_type: 'نوع العمل', is_remote: 'يمكن العمل عن بُعد',
    salary_min: 'الراتب من', salary_max: 'الراتب إلى', currency: 'العملة', min_exp: 'الحد الأدنى لسنوات الخبرة', publish: 'انشر الوظيفة',
    age_blocked: 'يحتوي هذا الإعلان على شرط عمر أو صياغة متحيزة ضد العمر، وهذا غير مسموح. يرجى حذف:',
    report_reason: 'السبب', rr_age: 'يحتوي على شرط عمر أو صياغة متحيزة', rr_scam: 'يبدو احتيالاً أو يطلب مالاً', rr_other: 'مشكلة أخرى',
    details: 'تفاصيل (اختياري)', send: 'إرسال', report_thanks: 'شكراً لك. سيراجع فريقنا هذا الإعلان.',
    admin: 'الإدارة', open_reports: 'بلاغات مفتوحة', resolve: 'تم الحل', remove_job: 'حذف الوظيفة', feature_30: 'تمييز 30 يوماً',
    ingest_runs: 'آخر عمليات استيراد', not_found: 'الصفحة غير موجودة.', forbidden: 'ليس لديك صلاحية لهذه الصفحة.', error: 'حدث خطأ. حاول مرة أخرى.',
    footer_about: 'من نحن', footer_privacy: 'الخصوصية', footer_terms: 'الشروط', footer_pledge: 'تعهد أصحاب العمل',
    footer_note: 'مجاني للباحثين عن عمل. النشر لأصحاب العمل مجاني، والترقيات المدفوعة الاختيارية تموّل الخدمة.',
    contact_employer: 'تواصل', view_profile: 'الملف', experience: 'الخبرة',
  },
  fr: {
    nav_jobs: 'Trouver un emploi', nav_employers: 'Employeurs', nav_dashboard: 'Mon tableau de bord', nav_profile: 'Mon profil',
    nav_login: 'Connexion', nav_register: 'Créer un compte gratuit', nav_logout: 'Déconnexion', nav_post: 'Publier une offre',
    a11y_text: 'Taille du texte', a11y_contrast: 'Contraste élevé', skip: 'Aller au contenu',
    hero_title: 'Votre expérience est votre force.',
    hero_sub: "Des emplois en Afrique et au Moyen-Orient, chez des employeurs qui ne fixent pas de limite d'âge. Toujours gratuit pour les candidats.",
    search_q: 'Poste, compétence ou entreprise', search_country: 'Pays', search_any_country: 'Tous les pays',
    search_type: 'Type de contrat', search_any_type: 'Tous types', search_remote: 'Télétravail uniquement', search_btn: 'Rechercher',
    stat_jobs: 'offres ouvertes', stat_employers: 'employeurs inclusifs', stat_countries: 'pays',
    why_title: 'Comment ça marche', why_1_t: "Pas de limite d'âge", why_1: "Chaque offre est vérifiée automatiquement. Les offres avec une limite ou une tranche d'âge sont retirées.",
    why_2_t: "Pensé pour l'expérience", why_2: 'Cherchez du travail flexible, à temps partiel, du conseil ou du télétravail, et mettez en avant vos années d’expérience.',
    why_3_t: 'Signalez les annonces injustes', why_3: "Une limite d'âge nous a échappé ? Signalez-la en un clic, notre équipe vérifie.",
    featured: 'Offres à la une', latest: 'Dernières offres', view_all: 'Voir toutes les offres',
    emp_cta_t: 'Vous recrutez ? Touchez des professionnels confirmés.', emp_cta: "Publiez gratuitement. Signez l'engagement d'inclusion de l'âge et obtenez le badge.",
    results: 'offres trouvées', no_results: 'Aucune offre ne correspond. Essayez moins de filtres.',
    prev: 'Précédent', next: 'Suivant', posted: 'Publiée', via: 'via', remote: 'Télétravail', apply: 'Postuler',
    apply_external: "Postuler sur le site de l'employeur", save: 'Enregistrer', saved: 'Enregistrée', report: "Signaler une limite d'âge ou un problème",
    cover_note: "Message court à l'employeur (facultatif)", apply_sent: 'Votre candidature a été envoyée.', already_applied: 'Vous avez déjà postulé à cette offre.',
    login_to_apply: 'Connectez-vous ou créez un compte gratuit pour postuler.', experience_min: 'Expérience requise', years: 'ans', salary: 'Salaire',
    pledge_badge: "Employeur inclusif de l'âge", imported_note: "Cette offre provient d'un flux partenaire et a passé notre contrôle de limite d'âge.",
    email: 'E-mail', password: 'Mot de passe', password_hint: '10 caractères minimum', name: 'Nom complet', company_name: "Nom de l'entreprise",
    i_am: 'Je suis', role_seeker: "À la recherche d'un emploi", role_employer: 'Recruteur', register_btn: 'Créer le compte', login_btn: 'Se connecter',
    no_account: 'Pas encore de compte ?', have_account: 'Déjà un compte ?', bad_login: 'E-mail ou mot de passe incorrect.',
    email_taken: 'Un compte existe déjà avec cet e-mail.', too_many: 'Trop de tentatives. Patientez 15 minutes.',
    consent: "J'accepte les Conditions et la Politique de confidentialité.",
    headline: 'Titre professionnel', country: 'Pays', city: 'Ville', years_exp: "Années d'expérience", skills: 'Compétences (séparées par des virgules)',
    languages: 'Langues', work_types: 'Types de travail souhaités', open_remote: 'Ouvert au télétravail', summary: 'À propos de moi', phone: 'Téléphone (visible seulement par les employeurs auxquels vous postulez)',
    visible: 'Permettre aux employeurs vérifiés de trouver mon profil', save_btn: 'Enregistrer', saved_ok: 'Enregistré.',
    wt_full_time: 'Temps plein', wt_part_time: 'Temps partiel', wt_contract: 'Contrat', wt_consulting: 'Conseil', wt_flexible: 'Horaires flexibles', wt_volunteer: "Bénévolat / conseil d'administration",
    my_apps: 'Mes candidatures', my_saved: 'Offres enregistrées', none_yet: 'Rien pour le moment.', status: 'Statut',
    st_submitted: 'Envoyée', st_viewed: 'Vue', st_shortlisted: 'Présélectionnée', st_interview: 'Entretien', st_offer: 'Offre', st_rejected: 'Non retenue', st_hired: 'Embauché(e)',
    my_jobs: 'Mes offres', applicants: 'Candidats', close_job: "Clore l'offre", closed: 'Close', open: 'Ouverte',
    pledge_t: "L'engagement d'inclusion de l'âge", pledge_sign: "Je signe l'engagement au nom de mon entreprise",
    pledge_required: "Vous devez signer l'engagement d'inclusion de l'âge avant de publier.",
    job_title: 'Intitulé du poste', job_desc: 'Description du poste', work_type: 'Type de contrat', is_remote: 'Télétravail possible',
    salary_min: 'Salaire de', salary_max: 'Salaire à', currency: 'Devise', min_exp: "Années d'expérience minimum", publish: "Publier l'offre",
    age_blocked: "Cette offre contient une limite d'âge ou une formulation biaisée, ce qui n'est pas autorisé. Veuillez retirer :",
    report_reason: 'Motif', rr_age: "Limite d'âge ou formulation biaisée", rr_scam: "Arnaque ou demande d'argent", rr_other: 'Autre problème',
    details: 'Détails (facultatif)', send: 'Envoyer', report_thanks: 'Merci. Notre équipe va vérifier cette offre.',
    admin: 'Admin', open_reports: 'Signalements ouverts', resolve: 'Résoudre', remove_job: "Retirer l'offre", feature_30: 'Mettre à la une 30 jours',
    ingest_runs: 'Imports récents', not_found: 'Page introuvable.', forbidden: "Vous n'avez pas accès à cette page.", error: 'Une erreur est survenue. Réessayez.',
    footer_about: 'À propos', footer_privacy: 'Confidentialité', footer_terms: 'Conditions', footer_pledge: 'Engagement employeur',
    footer_note: 'Gratuit pour les candidats. Publication gratuite pour les employeurs ; des options payantes financent le service.',
    contact_employer: 'Contacter', view_profile: 'Profil', experience: 'Expérience',
  },
};

const EXTRA = require('./i18n-extra');
for (const l of Object.keys(EXTRA)) Object.assign(STRINGS[l], EXTRA[l]);

// ISO 3166-1 alpha-2 codes. Names are rendered per language with Intl.DisplayNames.
const AFRICA = 'DZ AO BJ BW BF BI CV CM CF TD KM CD CG CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW'.split(' ');
const MIDDLE_EAST = 'AE BH IQ JO KW LB OM PS QA SA SY TR YE'.split(' ');
const ALL_COUNTRIES = [...MIDDLE_EAST, ...AFRICA];
// Only the countries this deployment serves (config.market); Egypt-only by default.
const MARKET = require('./config').market;
const COUNTRIES = MARKET.length ? ALL_COUNTRIES.filter((c) => MARKET.includes(c)).concat(MARKET.filter((c) => !ALL_COUNTRIES.includes(c))) : ALL_COUNTRIES;

const WORK_TYPES = ['full_time', 'part_time', 'contract', 'consulting', 'flexible', 'volunteer'];

// Egypt-only deployments describe the market as Egypt, not the whole region.
if (MARKET.join() === 'EG') {
  STRINGS.en.hero_sub = 'Jobs in every governorate of Egypt, from employers who do not set age limits. Free for job seekers, always.';
  STRINGS.ar.hero_title = 'خبرتك هي قوتك.';
  STRINGS.ar.hero_sub = 'وظايف في كل محافظات مصر، من أصحاب شغل مش بيحطوا شرط سن. مجاني للباحثين عن عمل، دايمًا.';
}

function translator(lang) {
  const dict = STRINGS[lang] || STRINGS.en;
  return (key) => dict[key] ?? STRINGS.en[key] ?? key;
}

const displayNamesCache = {};
function countryName(code, lang) {
  if (!code) return '';
  if (code === 'WW') return { en: 'Worldwide / remote', ar: 'حول العالم / عن بُعد', fr: 'Monde / télétravail' }[lang] || 'Worldwide';
  try {
    displayNamesCache[lang] ||= new Intl.DisplayNames([lang], { type: 'region' });
    return displayNamesCache[lang].of(code) || code;
  } catch {
    return code;
  }
}

function sortedCountries(lang) {
  return [...COUNTRIES].sort((a, b) => countryName(a, lang).localeCompare(countryName(b, lang), lang));
}

module.exports = { ALL_COUNTRIES, STRINGS, translator, countryName, sortedCountries, COUNTRIES, WORK_TYPES };
