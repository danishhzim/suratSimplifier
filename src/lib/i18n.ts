import type { LanguageCode, TextSizeOption, UrgencyLevel } from "./types.ts";

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  shortLabel: string;
  speechLang: string;
  geminiLanguageName: string;
}

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: "ms",
    label: "Bahasa Melayu",
    shortLabel: "BM",
    speechLang: "ms-MY",
    geminiLanguageName: "Bahasa Melayu (simple everyday Malaysian Malay)",
  },
  {
    code: "en",
    label: "English",
    shortLabel: "EN",
    speechLang: "en-MY",
    geminiLanguageName: "Simple everyday Malaysian English",
  },
  {
    code: "zh",
    label: "中文",
    shortLabel: "中文",
    speechLang: "zh-CN",
    geminiLanguageName: "Simplified Chinese (simple everyday Mandarin)",
  },
  {
    code: "ta",
    label: "தமிழ்",
    shortLabel: "தமிழ்",
    speechLang: "ta-IN",
    geminiLanguageName: "Tamil (simple everyday Tamil)",
  },
];

export const TEXT_SIZE_OPTIONS: {
  id: TextSizeOption;
  label: string;
  rootPx: number;
}[] = [
  { id: "base", label: "A", rootPx: 20 },
  { id: "lg", label: "A+", rootPx: 24 },
  { id: "xl", label: "A++", rootPx: 28 },
];

export interface OnboardingStep {
  emoji: string;
  sentence: string;
}

export interface UIStrings {
  appName: string;
  tagline: string;
  languageBtnLabel: string;
  languagePickerTitle: string;
  languagePickerSubtitle: string;
  languageCancelBtn: string;
  textSizeGroupLabel: string;
  textSizeLabels: Record<TextSizeOption, string>;
  onboardingTitle: string;
  onboardingStepOf: string;
  onboardingSteps: OnboardingStep[];
  onboardingNextBtn: string;
  onboardingSkipBtn: string;
  onboardingReadBtn: string;
  helpBtn: string;
  uploadHeading: string;
  helperSubtitle: string;
  takePhotoBtn: string;
  uploadFileBtn: string;
  supportedHint: string;
  photoTipTitle: string;
  photoTipBody: string;
  photoTipConfirmBtn: string;
  photoTipBackBtn: string;
  cameraViewTitle: string;
  cameraCaptureBtn: string;
  cameraFallbackFileBtn: string;
  cameraPermissionError: string;
  loadingTitle: string;
  loadingSubtitle: string;
  scamBannerTitle: string;
  scamHelpAdvice: string;
  callNsrcBtn: string;
  urgencyLabels: Record<UrgencyLevel, string>;
  fromLabel: string;
  letterTypeLabel: string;
  summaryHeading: string;
  whatToDoHeading: string;
  noActionNeeded: string;
  deadlineLabel: string;
  noDeadline: string;
  amountLabel: string;
  noAmount: string;
  readAloudBtn: string;
  stopReadingBtn: string;
  speechNotSupported: string;
  speechUnavailable: string;
  sendToFamilyBtn: string;
  addReminderBtn: string;
  scanAnotherBtn: string;
  unreadableTitle: string;
  unreadableBody: string;
  retakePhotoBtn: string;
  errorTitle: string;
  tryAgainBtn: string;
  missingKeyHint: string;
  footerDisclaimer: string;
  whatsappHeader: string;
  whatsappScamPrefix: string;
  whatsappSender: string;
  whatsappDeadline: string;
  whatsappAmount: string;
  whatsappAction: string;
  calendarTitlePrefix: string;
  calendarDetailsHeader: string;
  selectedFileLabel: string;
}

export const i18n: Record<LanguageCode, UIStrings> = {
  en: {
    appName: "Surat Simplifier",
    tagline: "Understand your letters easily, in plain words.",
    languageBtnLabel: "Language",
    languagePickerTitle: "Choose your language",
    languagePickerSubtitle: "Tap the language you are most comfortable reading.",
    languageCancelBtn: "Back",
    textSizeGroupLabel: "Text size",
    textSizeLabels: {
      base: "Normal large text",
      lg: "Larger text",
      xl: "Extra large text",
    },
    onboardingTitle: "How Surat Simplifier works",
    onboardingStepOf: "Step {current} of {total}",
    onboardingSteps: [
      {
        emoji: "📷",
        sentence: "Take a photo of your letter",
      },
      {
        emoji: "🟥🟨🟩",
        sentence: "We explain it simply and tell you if it's urgent",
      },
      {
        emoji: "🔊📲",
        sentence: "Listen to it, or send it to your family",
      },
    ],
    onboardingNextBtn: "Next",
    onboardingSkipBtn: "Skip",
    onboardingReadBtn: "Read this to me",
    helpBtn: "Help",
    uploadHeading: "Check a letter or receipt",
    helperSubtitle:
      "Snap a photo of any bill, bank, hospital, tax letter, or receipt.",
    takePhotoBtn: "Take photo of letter",
    uploadFileBtn: "Upload image / PDF",
    supportedHint: "Works with photos (JPG, PNG) or PDF letters.",
    photoTipTitle: "Quick photo tip",
    photoTipBody:
      "Place the letter flat, in good light, and show the whole page",
    photoTipConfirmBtn: "Got it, open camera",
    photoTipBackBtn: "Go back",
    cameraViewTitle: "Point camera at your letter",
    cameraCaptureBtn: "Take photo now",
    cameraFallbackFileBtn: "Choose photo from device",
    cameraPermissionError:
      "We could not open the camera here. Please allow camera access, or choose a photo from your device.",
    loadingTitle: "Reading your letter...",
    loadingSubtitle: "Please wait a moment. We are making it simple to read.",
    scamBannerTitle: "Be careful! Possible scam signs",
    scamHelpAdvice:
      "Do not reply, click links, or share TAC. Call the National Scam Response Centre at 997.",
    callNsrcBtn: "Call 997 (NSRC)",
    urgencyLabels: {
      RED: "Act now",
      YELLOW: "Action needed",
      GREEN: "Just for your info",
    },
    fromLabel: "From",
    letterTypeLabel: "Letter type",
    summaryHeading: "What this letter says",
    whatToDoHeading: "What should I do?",
    noActionNeeded: "No action is needed from you right now.",
    deadlineLabel: "Deadline",
    noDeadline: "None stated",
    amountLabel: "Amount",
    noAmount: "None stated",
    readAloudBtn: "Read aloud",
    stopReadingBtn: "Stop reading",
    speechNotSupported: "Voice reading is not supported on this browser.",
    speechUnavailable:
      "Could not play voice reading in this browser window. Try opening the link in Chrome or Edge, and check your volume.",
    sendToFamilyBtn: "Send to family",
    addReminderBtn: "Add reminder",
    scanAnotherBtn: "Check another letter",
    unreadableTitle: "We could not read this photo clearly",
    unreadableBody:
      "Please try again in bright light, hold the camera steady, and make sure the whole letter is inside the picture.",
    retakePhotoBtn: "Take photo again",
    errorTitle: "Something went wrong",
    tryAgainBtn: "Try again",
    missingKeyHint:
      "The server needs a Gemini API key (GEMINI_API_KEY in .env.local) before it can read letters.",
    footerDisclaimer:
      "Summaries are AI-generated. Always check the original letter. Never share passwords or TAC codes.",
    whatsappHeader: "Letter Summary (Surat Simplifier)",
    whatsappScamPrefix: "WARNING - Possible scam",
    whatsappSender: "From",
    whatsappDeadline: "Deadline",
    whatsappAmount: "Amount",
    whatsappAction: "What should I do?",
    calendarTitlePrefix: "Letter Deadline",
    calendarDetailsHeader: "Reminder from Surat Simplifier",
    selectedFileLabel: "Your letter",
  },
  ms: {
    appName: "Surat Simplifier",
    tagline: "Fahami surat rasmi anda dengan mudah dan jelas.",
    languageBtnLabel: "Bahasa",
    languagePickerTitle: "Pilih bahasa anda",
    languagePickerSubtitle: "Tekan bahasa yang paling mudah untuk anda baca.",
    languageCancelBtn: "Kembali",
    textSizeGroupLabel: "Saiz tulisan",
    textSizeLabels: {
      base: "Tulisan besar biasa",
      lg: "Tulisan lebih besar",
      xl: "Tulisan paling besar",
    },
    onboardingTitle: "Cara guna Surat Simplifier",
    onboardingStepOf: "Langkah {current} daripada {total}",
    onboardingSteps: [
      {
        emoji: "📷",
        sentence: "Ambil gambar surat anda",
      },
      {
        emoji: "🟥🟨🟩",
        sentence: "Kami terangkan dengan mudah dan beritahu jika ia segera",
      },
      {
        emoji: "🔊📲",
        sentence: "Dengar bacaan suara, atau hantar kepada keluarga",
      },
    ],
    onboardingNextBtn: "Seterusnya",
    onboardingSkipBtn: "Langkau",
    onboardingReadBtn: "Baca untuk saya",
    helpBtn: "Bantuan",
    uploadHeading: "Semak surat atau resit",
    helperSubtitle:
      "Ambil gambar bil, surat bank, hospital, cukai, atau resit anda.",
    takePhotoBtn: "Ambil gambar surat",
    uploadFileBtn: "Muat naik gambar / PDF",
    supportedHint: "Sesuai untuk gambar (JPG, PNG) atau fail PDF.",
    photoTipTitle: "Tip mengambil gambar",
    photoTipBody:
      "Letakkan surat di permukaan rata, di tempat terang, dan pastikan seluruh muka surat kelihatan",
    photoTipConfirmBtn: "Faham, buka kamera",
    photoTipBackBtn: "Kembali",
    cameraViewTitle: "Halakan kamera ke surat anda",
    cameraCaptureBtn: "Ambil gambar sekarang",
    cameraFallbackFileBtn: "Pilih gambar dari peranti",
    cameraPermissionError:
      "Kamera tidak dapat dibuka di sini. Sila benarkan akses kamera, atau pilih gambar daripada peranti anda.",
    loadingTitle: "Sedang membaca surat anda...",
    loadingSubtitle:
      "Sila tunggu sebentar. Kami sedang meringkaskan surat anda.",
    scamBannerTitle: "Berhati-hati! Tanda kemungkinan penipuan",
    scamHelpAdvice:
      "Jangan balas, tekan pautan, atau kongsi TAC. Hubungi Pusat Respons Penipuan Kebangsaan di 997.",
    callNsrcBtn: "Hubungi 997 (NSRC)",
    urgencyLabels: {
      RED: "Bertindak segera",
      YELLOW: "Perlu tindakan",
      GREEN: "Untuk makluman sahaja",
    },
    fromLabel: "Daripada",
    letterTypeLabel: "Jenis surat",
    summaryHeading: "Isi penting surat ini",
    whatToDoHeading: "Apa yang patut saya buat?",
    noActionNeeded: "Tiada tindakan diperlukan daripada anda buat masa ini.",
    deadlineLabel: "Tarikh akhir",
    noDeadline: "Tiada dinyatakan",
    amountLabel: "Jumlah",
    noAmount: "Tiada dinyatakan",
    readAloudBtn: "Baca dengan kuat",
    stopReadingBtn: "Berhenti membaca",
    speechNotSupported: "Bacaan suara tidak disokong pada pelayar ini.",
    speechUnavailable:
      "Bacaan suara tidak dapat dimainkan dalam tetingkap pelayar ini. Cuba buka pautan di Chrome atau Edge, dan semak kelantangan bunyi anda.",
    sendToFamilyBtn: "Hantar kepada keluarga",
    addReminderBtn: "Tambah peringatan",
    scanAnotherBtn: "Semak surat lain",
    unreadableTitle: "Kami tidak dapat membaca gambar ini dengan jelas",
    unreadableBody:
      "Sila cuba lagi di tempat terang, pegang kamera dengan stabil, dan pastikan seluruh surat kelihatan jelas.",
    retakePhotoBtn: "Ambil gambar semula",
    errorTitle: "Maaf, ada masalah teknikal",
    tryAgainBtn: "Cuba lagi",
    missingKeyHint:
      "Pelayan memerlukan kunci API Gemini (GEMINI_API_KEY dalam .env.local) untuk membaca surat.",
    footerDisclaimer:
      "Ringkasan dijana oleh AI. Sentiasa semak surat asal. Jangan sesekali berkongsi kata laluan atau kod TAC.",
    whatsappHeader: "Ringkasan Surat (Surat Simplifier)",
    whatsappScamPrefix: "AMARAN - Kemungkinan penipuan",
    whatsappSender: "Daripada",
    whatsappDeadline: "Tarikh akhir",
    whatsappAmount: "Jumlah",
    whatsappAction: "Apa yang patut saya buat?",
    calendarTitlePrefix: "Tarikh Akhir Surat",
    calendarDetailsHeader: "Peringatan daripada Surat Simplifier",
    selectedFileLabel: "Surat anda",
  },
  zh: {
    appName: "Surat Simplifier",
    tagline: "用简单易懂的文字，帮您看懂各类信件。",
    languageBtnLabel: "语言",
    languagePickerTitle: "请选择您的语言",
    languagePickerSubtitle: "点击您最容易阅读的语言。",
    languageCancelBtn: "返回",
    textSizeGroupLabel: "字体大小",
    textSizeLabels: {
      base: "标准大字",
      lg: "更大字体",
      xl: "特大字体",
    },
    onboardingTitle: "如何使用 Surat Simplifier",
    onboardingStepOf: "第 {current} 步，共 {total} 步",
    onboardingSteps: [
      {
        emoji: "📷",
        sentence: "拍一张信件的照片",
      },
      {
        emoji: "🟥🟨🟩",
        sentence: "我们用简单的话为您解释，并告诉您是否紧急",
      },
      {
        emoji: "🔊📲",
        sentence: "可以语音收听，或发送给家人",
      },
    ],
    onboardingNextBtn: "下一步",
    onboardingSkipBtn: "跳过",
    onboardingReadBtn: "读给我听",
    helpBtn: "帮助",
    uploadHeading: "查看信件或收据",
    helperSubtitle: "拍下水电单、银行、医院、税务信件或收据的照片即可。",
    takePhotoBtn: "拍摄信件照片",
    uploadFileBtn: "上传图片 / PDF",
    supportedHint: "支持照片（JPG、PNG）或 PDF 文件。",
    photoTipTitle: "拍照小贴士",
    photoTipBody:
      "请把信件放平，在光线充足的地方拍照，并拍全整页内容",
    photoTipConfirmBtn: "明白了，打开相机",
    photoTipBackBtn: "返回",
    cameraViewTitle: "将相机对准您的信件",
    cameraCaptureBtn: "立即拍照",
    cameraFallbackFileBtn: "从设备选择照片",
    cameraPermissionError:
      "这里无法打开相机。请允许相机权限，或从您的设备选择照片。",
    loadingTitle: "正在读取您的信件...",
    loadingSubtitle: "请稍等片刻，我们正在把内容变得简单清楚。",
    scamBannerTitle: "请小心！可能有诈骗风险",
    scamHelpAdvice:
      "请勿回复、点击链接或透露 TAC 验证码。请拨打国家诈骗应对中心热线 997。",
    callNsrcBtn: "拨打 997 (NSRC)",
    urgencyLabels: {
      RED: "立即处理",
      YELLOW: "需要处理",
      GREEN: "仅供参考",
    },
    fromLabel: "寄件机构",
    letterTypeLabel: "信件类型",
    summaryHeading: "信件重点内容",
    whatToDoHeading: "我应该怎么做？",
    noActionNeeded: "目前您不需要采取任何行动。",
    deadlineLabel: "截止日期",
    noDeadline: "未注明",
    amountLabel: "金额",
    noAmount: "未注明",
    readAloudBtn: "朗读内容",
    stopReadingBtn: "停止朗读",
    speechNotSupported: "当前浏览器不支持语音朗读功能。",
    speechUnavailable:
      "当前浏览器窗口无法播放语音朗读。请尝试在 Chrome 或 Edge 中打开此页面，并检查设备音量。",
    sendToFamilyBtn: "发送给家人",
    addReminderBtn: "添加日历提醒",
    scanAnotherBtn: "查看另一封信",
    unreadableTitle: "无法看清这张照片",
    unreadableBody:
      "请在光线充足的地方再拍一次，拿稳手机，确保整封信都在画面里面。",
    retakePhotoBtn: "重新拍照",
    errorTitle: "出现了一点问题",
    tryAgainBtn: "再试一次",
    missingKeyHint:
      "服务器需要设置 Gemini API 密钥（.env.local 中的 GEMINI_API_KEY）才能读取信件。",
    footerDisclaimer:
      "摘要由 AI 生成，请务必核对原信件。切勿向任何人透露密码或 TAC 验证码。",
    whatsappHeader: "信件摘要 (Surat Simplifier)",
    whatsappScamPrefix: "警告 - 疑似诈骗",
    whatsappSender: "寄件方",
    whatsappDeadline: "截止日期",
    whatsappAmount: "金额",
    whatsappAction: "我应该怎么做？",
    calendarTitlePrefix: "信件截止提醒",
    calendarDetailsHeader: "来自 Surat Simplifier 的提醒",
    selectedFileLabel: "您的信件",
  },
  ta: {
    appName: "Surat Simplifier",
    tagline: "உங்கள் கடிதங்களை எளிய வார்த்தைகளில் புரிந்துகொள்ளுங்கள்.",
    languageBtnLabel: "மொழி",
    languagePickerTitle: "உங்கள் மொழியைத் தேர்ந்தெடுக்கவும்",
    languagePickerSubtitle: "நீங்கள் எளிதாகப் படிக்கும் மொழியைத் தட்டவும்.",
    languageCancelBtn: "திரும்பு",
    textSizeGroupLabel: "எழுத்து அளவு",
    textSizeLabels: {
      base: "சாதாரண பெரிய எழுத்து",
      lg: "பெரிய எழுத்து",
      xl: "மிகப் பெரிய எழுத்து",
    },
    onboardingTitle: "Surat Simplifier எப்படி வேலை செய்கிறது",
    onboardingStepOf: "படி {current} / {total}",
    onboardingSteps: [
      {
        emoji: "📷",
        sentence: "உங்கள் கடிதத்தைப் படம் எடுக்கவும்",
      },
      {
        emoji: "🟥🟨🟩",
        sentence: "எளிய முறையில் விளக்கி, இது அவசரமா என்று சொல்வோம்",
      },
      {
        emoji: "🔊📲",
        sentence: "அதைக் கேட்கலாம், அல்லது உங்கள் குடும்பத்திற்கு அனுப்பலாம்",
      },
    ],
    onboardingNextBtn: "அடுத்து",
    onboardingSkipBtn: "தவிர்",
    onboardingReadBtn: "எனக்குப் படித்துக் காட்டு",
    helpBtn: "உதவி",
    uploadHeading: "கடிதம் அல்லது ரசீதைச் சரிபார்க்கவும்",
    helperSubtitle:
      "பில், வங்கி, மருத்துவமனை, வரி கடிதம் அல்லது ரசீதைப் படம் எடுக்கவும்.",
    takePhotoBtn: "கடிதத்தை படம் எடுக்கவும்",
    uploadFileBtn: "படம் / PDF பதிவேற்றவும்",
    supportedHint: "புகைப்படம் (JPG, PNG) அல்லது PDF கோப்பைப் பயன்படுத்தலாம்.",
    photoTipTitle: "படம் எடுக்கும் குறிப்பு",
    photoTipBody:
      "கடிதத்தைத் தட்டையாக வைத்து, நல்ல வெளிச்சத்தில் முழுப் பக்கமும் தெரியும்படி படம் எடுக்கவும்",
    photoTipConfirmBtn: "புரிந்தது, கேமராவைத் திற",
    photoTipBackBtn: "திரும்பு",
    cameraViewTitle: "கேமராவை உங்கள் கடிதத்தை நோக்கிப் பிடிக்கவும்",
    cameraCaptureBtn: "இப்போது படம் எடுக்கவும்",
    cameraFallbackFileBtn: "சாதனத்திலிருந்து படத்தைத் தேர்ந்தெடுக்கவும்",
    cameraPermissionError:
      "இங்கே கேமராவைத் திறக்க முடியவில்லை. கேமரா அனுமதியை வழங்கவும், அல்லது உங்கள் சாதனத்திலிருந்து படத்தைத் தேர்ந்தெடுக்கவும்.",
    loadingTitle: "உங்கள் கடிதத்தைப் படிக்கிறது...",
    loadingSubtitle:
      "சற்றுப் பொறுத்திருங்கள். எளிய தமிழில் சுருக்கத்தைத் தயாரிக்கிறோம்.",
    scamBannerTitle: "கவனம்! மோசடி அறிகுறிகள் இருக்கலாம்",
    scamHelpAdvice:
      "பதில் அனுப்பாதீர்கள், இணைப்புகளைத் தட்டாதீர்கள், TAC பகிராதீர்கள். தேசிய மோசடி தடுப்பு மையத்தை 997 என்ற எண்ணில் அழைக்கவும்.",
    callNsrcBtn: "997 ஐ அழைக்கவும் (NSRC)",
    urgencyLabels: {
      RED: "உடனே செய்யவும்",
      YELLOW: "நடவடிக்கை தேவை",
      GREEN: "தகவலுக்கு மட்டுமே",
    },
    fromLabel: "அனுப்பியவர்",
    letterTypeLabel: "கடித வகை",
    summaryHeading: "இந்தக் கடிதத்தின் சுருக்கம்",
    whatToDoHeading: "நான் என்ன செய்ய வேண்டும்?",
    noActionNeeded: "தற்போது நீங்கள் எதுவும் செய்யத் தேவையில்லை.",
    deadlineLabel: "கடைசி தேதி",
    noDeadline: "குறிப்பிடப்படவில்லை",
    amountLabel: "தொகை",
    noAmount: "குறிப்பிடப்படவில்லை",
    readAloudBtn: "சத்தமாகப் படிக்கவும்",
    stopReadingBtn: "படிப்பதை நிறுத்தவும்",
    speechNotSupported: "இந்த உலாவியில் குரல் வாசிப்பு வசதி இல்லை.",
    speechUnavailable:
      "இந்த உலாவி சாளரத்தில் குரல் வாசிப்பை இயக்க முடியவில்லை. Chrome அல்லது Edge இல் திறந்து ஒலி அளவைச் சரிபார்க்கவும்.",
    sendToFamilyBtn: "குடும்பத்திற்கு அனுப்பவும்",
    addReminderBtn: "நினைவூட்டல் சேர்க்கவும்",
    scanAnotherBtn: "மற்றொரு கடிதத்தைப் பார்க்கவும்",
    unreadableTitle: "இந்தப் படத்தைத் தெளிவாகப் படிக்க முடியவில்லை",
    unreadableBody:
      "நல்ல வெளிச்சத்தில், கை அசையாமல், முழு கடிதமும் தெரியும்படி மீண்டும் படம் எடுக்கவும்.",
    retakePhotoBtn: "மீண்டும் படம் எடுக்கவும்",
    errorTitle: "சிறிய தொழில்நுட்பப் பிழை",
    tryAgainBtn: "மீண்டும் முயற்சிக்கவும்",
    missingKeyHint:
      "கடிதத்தைப் படிக்க சேவையகத்தில் Gemini API விசை (.env.local இல் GEMINI_API_KEY) தேவை.",
    footerDisclaimer:
      "சுருக்கங்கள் AI மூலம் உருவாக்கப்பட்டவை. எப்போதும் அசல் கடிதத்தைச் சரிபார்க்கவும். கடவுச்சொல் அல்லது TAC குறியீடுகளை ஒருபோதும் பகிர வேண்டாம்.",
    whatsappHeader: "கடித சுருக்கம் (Surat Simplifier)",
    whatsappScamPrefix: "எச்சரிக்கை - மோசடி வாய்ப்பு",
    whatsappSender: "அனுப்பியவர்",
    whatsappDeadline: "கடைசி தேதி",
    whatsappAmount: "தொகை",
    whatsappAction: "நான் என்ன செய்ய வேண்டும்?",
    calendarTitlePrefix: "கடிதக் கடைசி தேதி",
    calendarDetailsHeader: "Surat Simplifier நினைவூட்டல்",
    selectedFileLabel: "உங்கள் கடிதம்",
  },
};
