export type LangCode = 'en' | 'hi' | 'bn' | 'es' | 'fr';

export interface LanguageOption {
  code: LangCode;
  nativeLabel: string;
  englishName: string;
}

export const LANGUAGES: LanguageOption[] = [
  { code: 'en', nativeLabel: 'English', englishName: 'English' },
  { code: 'hi', nativeLabel: 'हिन्दी', englishName: 'Hindi' },
  { code: 'bn', nativeLabel: 'বাংলা', englishName: 'Bengali' },
  { code: 'es', nativeLabel: 'Español', englishName: 'Spanish' },
  { code: 'fr', nativeLabel: 'Français', englishName: 'French' },
];

export interface UiStrings {
  navHowItWorks: string;
  navBeforeAfter: string;
  navReviewTool: string;
  navSavedBriefs: string;
  navReviews: string;
  navPrimaryCta: string;
  heroKicker: string;
  heroTitle: string;
  heroLead: string;
  heroCta: string;
  watchAutoDemo: string;
  heroSubNote: string;
  languageLabel: string;
  studioKicker: string;
  studioTitlePrefix: string;
  studioTitleHighlight: string;
  clientRequestLabel: string;
  shortcutHint: string;
  modeText: string;
  modeOcr: string;
  ocrDropTitle: string;
  ocrDropSubtitle: string;
  ocrExtractBtn: string;
  ocrExtracting: string;
  ocrReplaceImage: string;
  samplesLabel: string;
  clearBtn: string;
  reviewBtn: string;
  analyzingBtn: string;
  placeholder: string;
  readinessLabel: string;
  confirmed: string;
  unclear: string;
  missing: string;
  originalRequestTitle: string;
  originalRequestSub: string;
  reviewFindingsTitle: string;
  reviewFindingsSub: string;
  filterAll: string;
  fillAnswer: string;
  editSaveExport: string;
  tabBrief: string;
  tabChecklist: string;
  tabQuestions: string;
  translateDraftBtn: string;
  translatingBtn: string;
  copyBtn: string;
  resetBtn: string;
  savedKicker: string;
  savedTitle: string;
  signInGoogle: string;
  signOut: string;
  reviewsKicker: string;
  reviewsTitlePrefix: string;
  reviewsTitleHighlight: string;
  reviewsSub: string;
  reviewsEmpty: string;
  reviewsPostBtn: string;
  reviewsSignInToPost: string;
  reviewsYourRating: string;
  reviewsYourName: string;
  reviewsYourRole: string;
  reviewsYourOpinion: string;
  reviewsPlaceholder: string;
}

export const TRANSLATIONS: Record<LangCode, UiStrings> = {
  en: {
    navHowItWorks: 'How it works',
    navBeforeAfter: 'Before & after',
    navReviewTool: 'Review tool',
    navSavedBriefs: 'Saved briefs',
    navReviews: 'Reviews',
    navPrimaryCta: 'Review a request',
    heroKicker: 'Client brief review · Instant quote extraction · Zero guesswork',
    heroTitle: 'Turn a vague client request into a brief everyone agrees on.',
    heroLead:
      'Paste what the client sent—or upload a screenshot with OCR. BriefReady marks every point as confirmed, unclear or missing, quotes their exact words, and drafts the brief and follow-up questions.',
    heroCta: 'Try it with a sample',
    watchAutoDemo: 'Watch auto demo',
    heroSubNote: 'No sign-up needed for basic review · Multi-language & OCR ready',
    languageLabel: 'Language',
    studioKicker: '03. Interactive brief studio',
    studioTitlePrefix: 'Paste text or scan a screenshot',
    studioTitleHighlight: 'right now',
    clientRequestLabel: 'Client request',
    shortcutHint: 'Tip: Press Ctrl + Enter to review instantly',
    modeText: 'Text input',
    modeOcr: 'Image OCR',
    ocrDropTitle: 'Upload a screenshot of WhatsApp, email, or handwritten notes',
    ocrDropSubtitle: 'PNG, JPG or WEBP up to 4 MB · Extracts exact client wording automatically',
    ocrExtractBtn: 'Extract text & review',
    ocrExtracting: 'Scanning image with OCR…',
    ocrReplaceImage: 'Choose another image',
    samplesLabel: 'Samples:',
    clearBtn: 'Clear',
    reviewBtn: 'Review request',
    analyzingBtn: 'Analyzing…',
    placeholder: 'Paste an email, WhatsApp message or rough project notes here…',
    readinessLabel: 'Brief readiness',
    confirmed: 'Confirmed',
    unclear: 'Unclear',
    missing: 'Missing',
    originalRequestTitle: 'Original request',
    originalRequestSub: 'Highlights show where each point comes from. Tap any highlight to jump to its audit note.',
    reviewFindingsTitle: 'Review findings',
    reviewFindingsSub: 'Resolve gaps inline to update your brief live',
    filterAll: 'All',
    fillAnswer: 'Fill answer',
    editSaveExport: 'Edit, save, export',
    tabBrief: 'Draft brief',
    tabChecklist: 'Checklist',
    tabQuestions: 'Client questions',
    translateDraftBtn: 'Translate tab',
    translatingBtn: 'Translating…',
    copyBtn: 'Copy',
    resetBtn: 'Reset',
    savedKicker: '04. Cloud workspace & shareable client links',
    savedTitle: 'Saved briefs library',
    signInGoogle: 'Sign in with Google',
    signOut: 'Sign out',
    reviewsKicker: '05. Community feedback',
    reviewsTitlePrefix: 'Public opinion &',
    reviewsTitleHighlight: 'real reviews',
    reviewsSub:
      'Share your honest verdict on BriefReady—whether you are a hackathon judge, freelancer, developer, or agency lead.',
    reviewsEmpty: 'Be the first to share a public review of BriefReady.',
    reviewsPostBtn: 'Post public review',
    reviewsSignInToPost: 'Sign in with Google to post a review',
    reviewsYourRating: 'Your rating',
    reviewsYourName: 'Display name',
    reviewsYourRole: 'Your role',
    reviewsYourOpinion: 'Your opinion',
    reviewsPlaceholder: 'What stood out to you about BriefReady?',
  },
  hi: {
    navHowItWorks: 'कैसे काम करता है',
    navBeforeAfter: 'पहले और बाद',
    navReviewTool: 'रिव्यू टूल',
    navSavedBriefs: 'सेव्ड ब्रीफ',
    navReviews: 'रिव्यूज़',
    navPrimaryCta: 'रिक्वेस्ट जाँचें',
    heroKicker: 'क्लाइंट ब्रीफ रिव्यू · सटीक कोट एक्सट्रैक्शन · कोई अनुमान नहीं',
    heroTitle: 'अस्पष्ट क्लाइंट रिक्वेस्ट को स्पष्ट प्रोजेक्ट ब्रीफ में बदलें।',
    heroLead:
      'क्लाइंट का ईमेल या व्हाट्सएप मैसेज पेस्ट करें—या OCR से स्क्रीनशॉट अपलोड करें। BriefReady हर बिंदु को कन्फर्म, अस्पष्ट या मिसिंग के रूप में चिह्नित करता है।',
    heroCta: 'सैंपल के साथ आज़माएँ',
    watchAutoDemo: 'ऑटो डेमो देखें',
    heroSubNote: 'बेसिक रिव्यू के लिए साइन-अप ज़रूरी नहीं · मल्टी-लैंग्वेज और OCR सपोर्ट',
    languageLabel: 'भाषा',
    studioKicker: '03. इंटरैक्टिव ब्रीफ स्टूडियो',
    studioTitlePrefix: 'टेक्स्ट पेस्ट करें या स्क्रीनशॉट स्कैन करें',
    studioTitleHighlight: 'अभी',
    clientRequestLabel: 'क्लाइंट रिक्वेस्ट',
    shortcutHint: 'सुझाव: तुरंत जाँच के लिए Ctrl + Enter दबाएँ',
    modeText: 'टेक्स्ट इनपुट',
    modeOcr: 'इमेज OCR',
    ocrDropTitle: 'व्हाट्सएप, ईमेल या नोट्स का स्क्रीनशॉट अपलोड करें',
    ocrDropSubtitle: 'PNG, JPG या WEBP (अधिकतम 4 MB) · टेक्स्ट अपने आप निकाला जाएगा',
    ocrExtractBtn: 'टेक्स्ट निकालें और जाँचें',
    ocrExtracting: 'OCR से इमेज स्कैन हो रही है…',
    ocrReplaceImage: 'दूसरी इमेज चुनें',
    samplesLabel: 'सैंपल:',
    clearBtn: 'साफ़ करें',
    reviewBtn: 'रिक्वेस्ट जाँचें',
    analyzingBtn: 'विश्लेषण हो रहा है…',
    placeholder: 'यहाँ ईमेल, व्हाट्सएप मैसेज या प्रोजेक्ट नोट्स पेस्ट करें…',
    readinessLabel: 'ब्रीफ तैयारी स्कोर',
    confirmed: 'कन्फर्म',
    unclear: 'अस्पष्ट',
    missing: 'मिसिंग',
    originalRequestTitle: 'मूल रिक्वेस्ट',
    originalRequestSub: 'हाइलाइट किए गए शब्द सीधे रिव्यू बिंदु से जुड़े हैं।',
    reviewFindingsTitle: 'रिव्यू निष्कर्ष',
    reviewFindingsSub: 'लापता उत्तर तुरंत भरें और ब्रीफ लाइव अपडेट करें',
    filterAll: 'सभी',
    fillAnswer: 'उत्तर भरें',
    editSaveExport: 'एडिट, सेव और एक्सपोर्ट',
    tabBrief: 'ड्राफ्ट ब्रीफ',
    tabChecklist: 'चेकलिस्ट',
    tabQuestions: 'क्लाइंट प्रश्न',
    translateDraftBtn: 'हिन्दी में अनुवाद',
    translatingBtn: 'अनुवाद हो रहा है…',
    copyBtn: 'कॉपी करें',
    resetBtn: 'रीसेट',
    savedKicker: '04. क्लाउड वर्कस्पेस और शेयर लिंक',
    savedTitle: 'सेव्ड ब्रीफ लाइब्रेरी',
    signInGoogle: 'Google से साइन इन करें',
    signOut: 'साइन आउट',
    reviewsKicker: '05. कम्युनिटी फ़ीडबैक',
    reviewsTitlePrefix: 'पब्लिक राय और',
    reviewsTitleHighlight: 'असली रिव्यूज़',
    reviewsSub:
      'BriefReady के बारे में अपनी ईमानदार राय साझा करें—चाहे आप जज हों, फ्रीलांसर हों या डेवलपर।',
    reviewsEmpty: 'BriefReady का पहला पब्लिक रिव्यू लिखने वाले बनें।',
    reviewsPostBtn: 'रिव्यू पोस्ट करें',
    reviewsSignInToPost: 'रिव्यू पोस्ट करने के लिए Google से साइन इन करें',
    reviewsYourRating: 'आपकी रेटिंग',
    reviewsYourName: 'आपका नाम',
    reviewsYourRole: 'आपकी भूमिका',
    reviewsYourOpinion: 'आपकी राय',
    reviewsPlaceholder: 'BriefReady में आपको सबसे अच्छा क्या लगा?',
  },
  bn: {
    navHowItWorks: 'কীভাবে কাজ করে',
    navBeforeAfter: 'আগে ও পরে',
    navReviewTool: 'রিভিউ টুল',
    navSavedBriefs: 'সেভড ব্রিফ',
    navReviews: 'রিভিউ',
    navPrimaryCta: 'রিকোয়েস্ট যাচাই',
    heroKicker: 'ক্লায়েন্ট ব্রিফ রিভিউ · সঠিক উদ্ধৃতি · কোনো অনুমান নয়',
    heroTitle: 'অস্পষ্ট ক্লায়েন্ট রিকোয়েস্টকে পরিষ্কার প্রোজেক্ট ব্রিফে পরিণত করুন।',
    heroLead:
      'ক্লায়েন্টের মেসেজ পেস্ট করুন—অথবা OCR দিয়ে স্ক্রিনশট আপলোড করুন। BriefReady প্রতিটি পয়েন্ট নিশ্চিত, অস্পষ্ট বা অনুপস্থিত হিসেবে চিহ্নিত করে।',
    heroCta: 'স্যাম্পল দিয়ে চেষ্টা করুন',
    watchAutoDemo: 'অটো ডেমো দেখুন',
    heroSubNote: 'বেসিক রিভিউর জন্য সাইন-আপ লাগবে না · বহুভাষা ও OCR সুবিধা',
    languageLabel: 'ভাষা',
    studioKicker: '03. ইন্টারঅ্যাক্টিভ ব্রিফ স্টুডিও',
    studioTitlePrefix: 'টেক্সট পেস্ট করুন বা স্ক্রিনশট স্ক্যান করুন',
    studioTitleHighlight: 'এখনই',
    clientRequestLabel: 'ক্লায়েন্ট রিকোয়েস্ট',
    shortcutHint: 'টিপ: দ্রুত যাচাই করতে Ctrl + Enter চাপুন',
    modeText: 'টেক্সট ইনপুট',
    modeOcr: 'ইমেজ OCR',
    ocrDropTitle: 'হোয়াটসঅ্যাপ, ইমেইল বা হাতের লেখার স্ক্রিনশট আপলোড করুন',
    ocrDropSubtitle: 'PNG, JPG বা WEBP (সর্বোচ্চ 4 MB) · স্বয়ংক্রিয়ভাবে টেক্সট বের করা হবে',
    ocrExtractBtn: 'টেক্সট বের করে যাচাই করুন',
    ocrExtracting: 'OCR দিয়ে ছবি স্ক্যান হচ্ছে…',
    ocrReplaceImage: 'অন্য ছবি বেছে নিন',
    samplesLabel: 'স্যাম্পল:',
    clearBtn: 'মুছে ফেলুন',
    reviewBtn: 'রিকোয়েস্ট যাচাই',
    analyzingBtn: 'বিশ্লেষণ চলছে…',
    placeholder: 'এখানে ইমেইল, হোয়াটসঅ্যাপ মেসেজ বা নোট পেস্ট করুন…',
    readinessLabel: 'ব্রিফ প্রস্তুতি স্কোর',
    confirmed: 'নিশ্চিত',
    unclear: 'অস্পষ্ট',
    missing: 'অনুপস্থিত',
    originalRequestTitle: 'মূল রিকোয়েস্ট',
    originalRequestSub: 'হাইলাইট করা অংশে ক্লিক করলে সরাসরি রিভিউ পয়েন্টে যাবে।',
    reviewFindingsTitle: 'রিভিউ ফলাফল',
    reviewFindingsSub: 'অজানা উত্তর এখানে যোগ করে ব্রিফ লাইভ আপডেট করুন',
    filterAll: 'সব',
    fillAnswer: 'উত্তর দিন',
    editSaveExport: 'এডিট, সেভ ও এক্সপোর্ট',
    tabBrief: 'ড্রাফট ব্রিফ',
    tabChecklist: 'চেকলিস্ট',
    tabQuestions: 'ক্লায়েন্ট প্রশ্ন',
    translateDraftBtn: 'বাংলায় অনুবাদ',
    translatingBtn: 'অনুবাদ হচ্ছে…',
    copyBtn: 'কপি',
    resetBtn: 'রিসেট',
    savedKicker: '04. ক্লাউড ওয়ার্কস্পেস ও শেয়ার লিংক',
    savedTitle: 'সেভড ব্রিফ লাইব্রেরি',
    signInGoogle: 'Google দিয়ে সাইন ইন',
    signOut: 'সাইন আউট',
    reviewsKicker: '05. কমিউনিটি মতামত',
    reviewsTitlePrefix: 'পাবলিক মতামত ও',
    reviewsTitleHighlight: 'আসল রিভিউ',
    reviewsSub:
      'BriefReady সম্পর্কে আপনার সৎ মতামত জানান—আপনি বিচারক, ডেভেলপার বা ফ্রিল্যান্সার যেই হোন না কেন।',
    reviewsEmpty: 'BriefReady-এর প্রথম পাবলিক রিভিউ লিখুন।',
    reviewsPostBtn: 'রিভিউ পোস্ট করুন',
    reviewsSignInToPost: 'রিভিউ পোস্ট করতে Google দিয়ে সাইন ইন করুন',
    reviewsYourRating: 'আপনার রেটিং',
    reviewsYourName: 'আপনার নাম',
    reviewsYourRole: 'আপনার ভূমিকা',
    reviewsYourOpinion: 'আপনার মতামত',
    reviewsPlaceholder: 'BriefReady-এর কোন বিষয়টি আপনার সবচেয়ে ভালো লেগেছে?',
  },
  es: {
    navHowItWorks: 'Cómo funciona',
    navBeforeAfter: 'Antes y después',
    navReviewTool: 'Analizador',
    navSavedBriefs: 'Guardados',
    navReviews: 'Opiniones',
    navPrimaryCta: 'Revisar solicitud',
    heroKicker: 'Revisión de briefs · Citas exactas · Cero suposiciones',
    heroTitle: 'Convierte un mensaje vago del cliente en un brief claro y verificable.',
    heroLead:
      'Pega el mensaje del cliente o sube una captura con OCR. BriefReady marca cada punto como confirmado, poco claro o faltante y redacta las preguntas clave.',
    heroCta: 'Probar con un ejemplo',
    watchAutoDemo: 'Ver demo automática',
    heroSubNote: 'Sin registro para revisar · Multilenguaje y OCR integrados',
    languageLabel: 'Idioma',
    studioKicker: '03. Estudio interactivo de briefs',
    studioTitlePrefix: 'Pega texto o escanea una captura',
    studioTitleHighlight: 'ahora mismo',
    clientRequestLabel: 'Solicitud del cliente',
    shortcutHint: 'Consejo: Pulsa Ctrl + Enter para analizar al instante',
    modeText: 'Texto',
    modeOcr: 'OCR de imagen',
    ocrDropTitle: 'Sube una captura de WhatsApp, correo o notas escritas',
    ocrDropSubtitle: 'PNG, JPG o WEBP hasta 4 MB · Extrae el texto literal automáticamente',
    ocrExtractBtn: 'Extraer texto y analizar',
    ocrExtracting: 'Escaneando imagen con OCR…',
    ocrReplaceImage: 'Elegir otra imagen',
    samplesLabel: 'Ejemplos:',
    clearBtn: 'Limpiar',
    reviewBtn: 'Revisar solicitud',
    analyzingBtn: 'Analizando…',
    placeholder: 'Pega un correo, mensaje de WhatsApp o notas del proyecto aquí…',
    readinessLabel: 'Nivel de claridad',
    confirmed: 'Confirmado',
    unclear: 'Poco claro',
    missing: 'Faltante',
    originalRequestTitle: 'Solicitud original',
    originalRequestSub: 'Los resaltados muestran el origen de cada punto. Haz clic para saltar a su nota.',
    reviewFindingsTitle: 'Hallazgos de revisión',
    reviewFindingsSub: 'Completa respuestas en línea para actualizar el brief en vivo',
    filterAll: 'Todos',
    fillAnswer: 'Añadir respuesta',
    editSaveExport: 'Editar, guardar y exportar',
    tabBrief: 'Borrador del brief',
    tabChecklist: 'Lista de entregables',
    tabQuestions: 'Preguntas al cliente',
    translateDraftBtn: 'Traducir al español',
    translatingBtn: 'Traduciendo…',
    copyBtn: 'Copiar',
    resetBtn: 'Restablecer',
    savedKicker: '04. Espacio en la nube y enlaces compartibles',
    savedTitle: 'Biblioteca de briefs guardados',
    signInGoogle: 'Iniciar sesión con Google',
    signOut: 'Cerrar sesión',
    reviewsKicker: '05. Opinión de la comunidad',
    reviewsTitlePrefix: 'Opinión pública y',
    reviewsTitleHighlight: 'reseñas reales',
    reviewsSub:
      'Comparte tu opinión sobre BriefReady como jurado de hackathon, freelancer, desarrollador o agencia.',
    reviewsEmpty: 'Sé la primera persona en compartir una reseña pública.',
    reviewsPostBtn: 'Publicar reseña',
    reviewsSignInToPost: 'Inicia sesión con Google para opinar',
    reviewsYourRating: 'Tu calificación',
    reviewsYourName: 'Nombre visible',
    reviewsYourRole: 'Tu rol',
    reviewsYourOpinion: 'Tu opinión',
    reviewsPlaceholder: '¿Qué te pareció más útil de BriefReady?',
  },
  fr: {
    navHowItWorks: 'Fonctionnement',
    navBeforeAfter: 'Avant / Après',
    navReviewTool: 'Outil d’analyse',
    navSavedBriefs: 'Mes briefs',
    navReviews: 'Avis',
    navPrimaryCta: 'Analyser un message',
    heroKicker: 'Audit de brief client · Citations exactes · Zéro supposition',
    heroTitle: 'Transformez une demande client floue en un brief clair et validé.',
    heroLead:
      'Collez le message du client ou importez une capture via OCR. BriefReady classe chaque point comme confirmé, flou ou manquant et rédige les questions prioritaires.',
    heroCta: 'Essayer avec un exemple',
    watchAutoDemo: 'Voir la démo auto',
    heroSubNote: 'Sans inscription pour tester · Multilingue & OCR intégrés',
    languageLabel: 'Langue',
    studioKicker: '03. Studio interactif de briefs',
    studioTitlePrefix: 'Collez un texte ou scannez une image',
    studioTitleHighlight: 'maintenant',
    clientRequestLabel: 'Demande du client',
    shortcutHint: 'Astuce : Appuyez sur Ctrl + Entrée pour analyser instantanément',
    modeText: 'Texte',
    modeOcr: 'OCR image',
    ocrDropTitle: 'Importez une capture WhatsApp, un e-mail ou des notes',
    ocrDropSubtitle: 'PNG, JPG ou WEBP jusqu’à 4 Mo · Extrait fidèlement les mots du client',
    ocrExtractBtn: 'Extraire le texte et analyser',
    ocrExtracting: 'Analyse OCR de l’image…',
    ocrReplaceImage: 'Choisir une autre image',
    samplesLabel: 'Exemples :',
    clearBtn: 'Effacer',
    reviewBtn: 'Analyser',
    analyzingBtn: 'Analyse…',
    placeholder: 'Collez un e-mail, message WhatsApp ou notes de projet ici…',
    readinessLabel: 'Score de clarté',
    confirmed: 'Confirmé',
    unclear: 'Flou',
    missing: 'Manquant',
    originalRequestTitle: 'Demande originale',
    originalRequestSub: 'Les surlignages indiquent la source exacte. Cliquez pour voir la note.',
    reviewFindingsTitle: 'Points d’audit',
    reviewFindingsSub: 'Complétez les réponses manquantes en direct',
    filterAll: 'Tous',
    fillAnswer: 'Ajouter une réponse',
    editSaveExport: 'Modifier, enregistrer, exporter',
    tabBrief: 'Brief provisoire',
    tabChecklist: 'Checklist',
    tabQuestions: 'Questions client',
    translateDraftBtn: 'Traduire en français',
    translatingBtn: 'Traduction…',
    copyBtn: 'Copier',
    resetBtn: 'Réinitialiser',
    savedKicker: '04. Espace cloud et liens de partage',
    savedTitle: 'Bibliothèque de briefs',
    signInGoogle: 'Connexion avec Google',
    signOut: 'Déconnexion',
    reviewsKicker: '05. Avis de la communauté',
    reviewsTitlePrefix: 'Opinion publique et',
    reviewsTitleHighlight: 'avis vérifiés',
    reviewsSub:
      'Partagez votre retour honnête sur BriefReady en tant que jury, freelance, développeur ou agence.',
    reviewsEmpty: 'Soyez le premier à publier un avis sur BriefReady.',
    reviewsPostBtn: 'Publier mon avis',
    reviewsSignInToPost: 'Connectez-vous avec Google pour publier un avis',
    reviewsYourRating: 'Votre note',
    reviewsYourName: 'Nom affiché',
    reviewsYourRole: 'Votre rôle',
    reviewsYourOpinion: 'Votre avis',
    reviewsPlaceholder: 'Qu’est-ce qui vous a le plus marqué dans BriefReady ?',
  },
};
