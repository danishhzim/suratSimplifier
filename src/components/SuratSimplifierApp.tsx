"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  buildGoogleCalendarUrl,
  buildSpeechText,
  buildWhatsAppUrl,
  formatFriendlyDate,
  formatRm,
} from "@/lib/helpers";
import { i18n, LANGUAGE_OPTIONS, TEXT_SIZE_OPTIONS } from "@/lib/i18n";
import type {
  AnalyzeErrorResponse,
  LanguageCode,
  LetterAnalysis,
  TextSizeOption,
  UrgencyLevel,
} from "@/lib/types";

const STORAGE_LANG_KEY = "surat-simplifier-lang";
const STORAGE_ONBOARDED_KEY = "surat-simplifier-onboarded";
const STORAGE_TEXT_SIZE_KEY = "surat-simplifier-text-size";

type ScreenMode = "language-picker" | "onboarding" | "photo-tip" | "main";

const URGENCY_EMOJI: Record<UrgencyLevel, string> = {
  RED: "🔴",
  YELLOW: "🟡",
  GREEN: "🟢",
};

function isValidLang(value: string | null): value is LanguageCode {
  return value === "ms" || value === "en" || value === "zh" || value === "ta";
}

function isValidTextSize(value: string | null): value is TextSizeOption {
  return value === "base" || value === "lg" || value === "xl";
}

async function prepareUploadFile(file: File): Promise<File> {
  if (!file.type.startsWith("image/") || file.size <= 1_400_000) {
    return file;
  }

  try {
    const bitmap = await createImageBitmap(file);
    const maxDim = 1800;
    const scale = Math.min(1, maxDim / Math.max(bitmap.width, bitmap.height));
    const targetW = Math.max(1, Math.round(bitmap.width * scale));
    const targetH = Math.max(1, Math.round(bitmap.height * scale));

    const canvas = document.createElement("canvas");
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      bitmap.close();
      return file;
    }

    ctx.drawImage(bitmap, 0, 0, targetW, targetH);
    bitmap.close();

    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.85)
    );
    if (!blob || blob.size >= file.size) {
      return file;
    }

    const baseName = file.name.replace(/\.[^.]+$/, "") || "letter";
    return new File([blob], `${baseName}.jpg`, { type: "image/jpeg" });
  } catch {
    return file;
  }
}

export default function SuratSimplifierApp() {
  const [hydrated, setHydrated] = useState(false);
  const [lang, setLang] = useState<LanguageCode>("en");
  const [textSize, setTextSize] = useState<TextSizeOption>("base");
  const [screen, setScreen] = useState<ScreenMode>("language-picker");
  const [isFirstTimeFlow, setIsFirstTimeFlow] = useState(true);
  const [returnScreen, setReturnScreen] = useState<ScreenMode>("main");
  const [onboardingStep, setOnboardingStep] = useState(0);

  const [isLoading, setIsLoading] = useState(false);
  const [analysis, setAnalysis] = useState<LetterAnalysis | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [errorCode, setErrorCode] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [previewUrl, setPreviewUrl] = useState<string | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState<string | null>(null);

  const cameraInputRef = useRef<HTMLInputElement | null>(null);
  const uploadInputRef = useRef<HTMLInputElement | null>(null);
  const activeRequestRef = useRef(0);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const speakTimerRef = useRef<number | null>(null);
  const speechWatchdogRef = useRef<number | null>(null);
  const speechKeepAliveRef = useRef<number | null>(null);
  const speechSessionRef = useRef(0);

  const strings = i18n[lang];

  // Hydrate saved language, onboarding state, and text size from localStorage
  useEffect(() => {
    try {
      const savedSize = window.localStorage.getItem(STORAGE_TEXT_SIZE_KEY);
      if (isValidTextSize(savedSize)) {
        setTextSize(savedSize);
      }

      const savedLang = window.localStorage.getItem(STORAGE_LANG_KEY);
      const savedOnboarded = window.localStorage.getItem(STORAGE_ONBOARDED_KEY);

      if (isValidLang(savedLang)) {
        setLang(savedLang);
        if (savedOnboarded === "true") {
          setIsFirstTimeFlow(false);
          setScreen("main");
        } else {
          setIsFirstTimeFlow(true);
          setScreen("onboarding");
          setOnboardingStep(0);
        }
      } else {
        setIsFirstTimeFlow(true);
        setScreen("language-picker");
      }
    } catch {
      setIsFirstTimeFlow(true);
      setScreen("language-picker");
    } finally {
      setHydrated(true);
    }
  }, []);

  // Apply <html lang> and root font-size scaling for A / A+ / A++
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  useEffect(() => {
    const sizeOption =
      TEXT_SIZE_OPTIONS.find((opt) => opt.id === textSize) ||
      TEXT_SIZE_OPTIONS[0];
    document.documentElement.style.fontSize = `${sizeOption.rootPx}px`;
  }, [textSize]);

  // Preload Web Speech API voices (Chrome/Edge populate getVoices asynchronously)
  useEffect(() => {
    if (typeof window === "undefined" || !("speechSynthesis" in window)) {
      return;
    }
    const synth = window.speechSynthesis;
    const loadVoices = () => {
      const list = synth.getVoices();
      if (list.length > 0) {
        voicesRef.current = list;
      }
    };
    loadVoices();
    synth.addEventListener("voiceschanged", loadVoices);
    return () => {
      synth.removeEventListener("voiceschanged", loadVoices);
    };
  }, []);

  // Clean up preview URL & active speech on unmount
  useEffect(() => {
    return () => {
      if (previewUrl) {
        URL.revokeObjectURL(previewUrl);
      }
      if (speakTimerRef.current !== null) {
        window.clearTimeout(speakTimerRef.current);
      }
      if (speechWatchdogRef.current !== null) {
        window.clearTimeout(speechWatchdogRef.current);
      }
      if (speechKeepAliveRef.current !== null) {
        window.clearInterval(speechKeepAliveRef.current);
      }
      if (typeof window !== "undefined" && "speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, [previewUrl]);

  const clearSpeechTimers = useCallback(() => {
    if (speakTimerRef.current !== null) {
      window.clearTimeout(speakTimerRef.current);
      speakTimerRef.current = null;
    }
    if (speechWatchdogRef.current !== null) {
      window.clearTimeout(speechWatchdogRef.current);
      speechWatchdogRef.current = null;
    }
    if (speechKeepAliveRef.current !== null) {
      window.clearInterval(speechKeepAliveRef.current);
      speechKeepAliveRef.current = null;
    }
  }, []);

  const stopSpeech = useCallback(() => {
    speechSessionRef.current += 1;
    clearSpeechTimers();
    utteranceRef.current = null;
    if (typeof window !== "undefined" && "speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
  }, [clearSpeechTimers]);

  const speakText = useCallback(
    (text: string, targetLang: LanguageCode) => {
      if (typeof window === "undefined" || !("speechSynthesis" in window)) {
        setSpeechError(i18n[targetLang].speechNotSupported);
        return;
      }

      clearSpeechTimers();
      const sessionId = ++speechSessionRef.current;
      setSpeechError(null);
      const synth = window.speechSynthesis;

      const langOpt =
        LANGUAGE_OPTIONS.find((opt) => opt.code === targetLang) ||
        LANGUAGE_OPTIONS[1];

      const findMatchingVoice = (
        voices: SpeechSynthesisVoice[],
        allowDefaultFallback: boolean
      ): SpeechSynthesisVoice | null => {
        const targetExact = langOpt.speechLang.toLowerCase();
        const prefix = targetExact.split("-")[0];
        const exact = voices.find((v) => v.lang.toLowerCase() === targetExact);
        if (exact) return exact;

        const prefixMatch = voices.find((v) =>
          v.lang.toLowerCase().startsWith(prefix)
        );
        if (prefixMatch) return prefixMatch;

        // Indonesian voices share close phonetics with Bahasa Melayu when ms-MY isn't installed
        if (targetLang === "ms") {
          const idMatch = voices.find((v) =>
            v.lang.toLowerCase().startsWith("id")
          );
          if (idMatch) return idMatch;
        }

        if (allowDefaultFallback && voices.length > 0) {
          return voices.find((v) => v.default) || voices[0];
        }
        return null;
      };

      const startUtterance = (useDefaultFallback: boolean) => {
        if (sessionId !== speechSessionRef.current) return;

        const liveVoices = synth.getVoices();
        const voices =
          liveVoices.length > 0 ? liveVoices : voicesRef.current;
        if (voices.length > 0) {
          voicesRef.current = voices;
        }

        const utterance = new SpeechSynthesisUtterance(text);
        utteranceRef.current = utterance;
        utterance.rate = 0.92;

        const matchedVoice = findMatchingVoice(voices, useDefaultFallback);
        if (matchedVoice) {
          utterance.voice = matchedVoice;
          utterance.lang = matchedVoice.lang;
        } else {
          utterance.lang = langOpt.speechLang;
        }

        let started = false;

        utterance.onstart = () => {
          if (sessionId !== speechSessionRef.current) return;
          started = true;
          if (speechWatchdogRef.current !== null) {
            window.clearTimeout(speechWatchdogRef.current);
            speechWatchdogRef.current = null;
          }
          setIsSpeaking(true);
        };

        utterance.onend = () => {
          if (sessionId !== speechSessionRef.current) return;
          clearSpeechTimers();
          utteranceRef.current = null;
          setIsSpeaking(false);
        };

        utterance.onerror = (event) => {
          if (sessionId !== speechSessionRef.current) return;
          const errCode = event.error || "";
          if (errCode === "canceled" || errCode === "interrupted") {
            clearSpeechTimers();
            setIsSpeaking(false);
            return;
          }
          if (!useDefaultFallback && voices.length > 0) {
            startUtterance(true);
            return;
          }
          clearSpeechTimers();
          utteranceRef.current = null;
          setIsSpeaking(false);
          setSpeechError(i18n[targetLang].speechUnavailable);
        };

        if (synth.paused) {
          synth.resume();
        }
        setIsSpeaking(true);
        synth.speak(utterance);

        // Keep Chromium speech queue awake on longer passages
        speechKeepAliveRef.current = window.setInterval(() => {
          if (sessionId !== speechSessionRef.current) return;
          if (synth.paused) {
            synth.resume();
          }
        }, 8000);

        // Detect silent failure (e.g. embedded webviews with TTS disabled)
        speechWatchdogRef.current = window.setTimeout(() => {
          if (sessionId !== speechSessionRef.current || started) return;
          if (!synth.speaking && !synth.pending) {
            if (!useDefaultFallback && voices.length > 0) {
              startUtterance(true);
              return;
            }
            clearSpeechTimers();
            utteranceRef.current = null;
            setIsSpeaking(false);
            setSpeechError(i18n[targetLang].speechUnavailable);
          }
        }, 1200);
      };

      // Avoid Chromium Windows bug where synchronous cancel() kills the next speak()
      if (synth.speaking || synth.pending) {
        synth.cancel();
        speakTimerRef.current = window.setTimeout(() => {
          startUtterance(false);
        }, 80);
      } else {
        startUtterance(false);
      }
    },
    [clearSpeechTimers]
  );

  const analyzeFile = useCallback(
    async (file: File, targetLang: LanguageCode) => {
      stopSpeech();
      setSpeechError(null);
      setErrorMsg(null);
      setErrorCode(null);
      setIsLoading(true);
      setScreen("main");

      const requestId = ++activeRequestRef.current;

      try {
        const prepared = await prepareUploadFile(file);
        const formData = new FormData();
        formData.append("file", prepared);
        formData.append("lang", targetLang);

        const res = await fetch("/api/analyze", {
          method: "POST",
          body: formData,
        });

        const payload = await res.json();

        if (requestId !== activeRequestRef.current) {
          return;
        }

        if (!res.ok) {
          const errPayload = payload as AnalyzeErrorResponse;
          setAnalysis(null);
          setErrorCode(errPayload.code || null);
          setErrorMsg(errPayload.error || i18n[targetLang].errorTitle);
          return;
        }

        setAnalysis(payload as LetterAnalysis);
      } catch {
        if (requestId !== activeRequestRef.current) {
          return;
        }
        setAnalysis(null);
        setErrorMsg(i18n[targetLang].errorTitle);
      } finally {
        if (requestId === activeRequestRef.current) {
          setIsLoading(false);
        }
      }
    },
    [stopSpeech]
  );

  const handleSelectTextSize = (nextSize: TextSizeOption) => {
    setTextSize(nextSize);
    try {
      window.localStorage.setItem(STORAGE_TEXT_SIZE_KEY, nextSize);
    } catch {
      // Ignore storage failures
    }
  };

  const handleOpenLanguagePicker = () => {
    stopSpeech();
    setSpeechError(null);
    if (screen !== "language-picker") {
      setReturnScreen(screen);
    }
    setScreen("language-picker");
  };

  const handleChooseLanguage = (nextLang: LanguageCode) => {
    const langChanged = nextLang !== lang;
    setLang(nextLang);
    stopSpeech();
    setSpeechError(null);

    try {
      window.localStorage.setItem(STORAGE_LANG_KEY, nextLang);
    } catch {
      // Ignore storage failures
    }

    if (isFirstTimeFlow) {
      setOnboardingStep(0);
      setScreen("onboarding");
      return;
    }

    const destination =
      returnScreen === "language-picker" ? "main" : returnScreen;
    setScreen(destination);

    if (langChanged && selectedFile && !isLoading) {
      void analyzeFile(selectedFile, nextLang);
    }
  };

  const completeOnboarding = () => {
    stopSpeech();
    setSpeechError(null);
    setIsFirstTimeFlow(false);
    try {
      window.localStorage.setItem(STORAGE_ONBOARDED_KEY, "true");
    } catch {
      // Ignore storage failures
    }
    setScreen("main");
  };

  const handleOnboardingNext = () => {
    stopSpeech();
    setSpeechError(null);
    if (onboardingStep < strings.onboardingSteps.length - 1) {
      setOnboardingStep((prev) => prev + 1);
    } else {
      completeOnboarding();
    }
  };

  const handleReplayOnboarding = () => {
    stopSpeech();
    setSpeechError(null);
    setOnboardingStep(0);
    setScreen("onboarding");
  };

  const handleOpenPhotoTips = () => {
    stopSpeech();
    setSpeechError(null);
    setScreen("photo-tip");
  };

  const handleConfirmOpenCamera = () => {
    setScreen("main");
    cameraInputRef.current?.click();
  };

  const handleFilePicked = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    if (file.type.startsWith("image/")) {
      setPreviewUrl(URL.createObjectURL(file));
    } else {
      setPreviewUrl(null);
    }

    setSelectedFile(file);
    void analyzeFile(file, lang);
  };

  const handleReadAnalysisAloud = () => {
    if (!analysis) return;
    speakText(buildSpeechText(analysis, lang), lang);
  };

  const handleReadOnboardingStep = () => {
    const step = strings.onboardingSteps[onboardingStep];
    if (!step) return;
    speakText(step.sentence, lang);
  };

  const handleReset = () => {
    activeRequestRef.current += 1;
    stopSpeech();
    if (previewUrl) {
      URL.revokeObjectURL(previewUrl);
    }
    setPreviewUrl(null);
    setSelectedFile(null);
    setAnalysis(null);
    setErrorMsg(null);
    setErrorCode(null);
    setSpeechError(null);
    setIsLoading(false);
    setScreen("main");
  };

  const currentLangOption = useMemo(
    () =>
      LANGUAGE_OPTIONS.find((opt) => opt.code === lang) || LANGUAGE_OPTIONS[1],
    [lang]
  );

  const friendlyDeadline = useMemo(
    () => (analysis ? formatFriendlyDate(analysis.deadline, lang) : null),
    [analysis, lang]
  );

  const formattedAmount = useMemo(
    () => (analysis ? formatRm(analysis.amount_rm) : null),
    [analysis]
  );

  const whatsAppUrl = useMemo(
    () =>
      analysis && analysis.is_readable_letter
        ? buildWhatsAppUrl(analysis, lang)
        : null,
    [analysis, lang]
  );

  const calendarUrl = useMemo(
    () =>
      analysis && analysis.is_readable_letter
        ? buildGoogleCalendarUrl(analysis, lang)
        : null,
    [analysis, lang]
  );

  // Prevent flicker before reading localStorage on initial load
  if (!hydrated) {
    return <main className="page-shell" aria-busy="true" />;
  }

  // Hidden inputs for camera & file upload
  const fileInputs = (
    <>
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        onChange={handleFilePicked}
        className="sr-only-input"
        aria-label={strings.takePhotoBtn}
      />
      <input
        ref={uploadInputRef}
        type="file"
        accept="image/*,application/pdf"
        onChange={handleFilePicked}
        className="sr-only-input"
        aria-label={strings.uploadFileBtn}
      />
    </>
  );

  const headerBar = (
    <header className="app-header">
      <div className="header-controls">
        <button
          type="button"
          className="header-lang-btn"
          onClick={handleOpenLanguagePicker}
          aria-label={`${strings.languageBtnLabel}: ${currentLangOption.label}`}
        >
          <span aria-hidden="true">🌐</span>
          <span>{currentLangOption.shortLabel}</span>
        </button>

        <div
          className="text-size-group"
          role="group"
          aria-label={strings.textSizeGroupLabel}
        >
          {TEXT_SIZE_OPTIONS.map((opt) => {
            const active = opt.id === textSize;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => handleSelectTextSize(opt.id)}
                className={`text-size-btn ${active ? "is-active" : ""}`}
                aria-pressed={active}
                aria-label={strings.textSizeLabels[opt.id]}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="header-title-wrap">
        <h1 className="app-title">✉️ {strings.appName}</h1>
        <p className="app-tagline">{strings.tagline}</p>
      </div>
    </header>
  );

  // Full-screen Language Picker (first open or when tapping 🌐 in header)
  if (screen === "language-picker") {
    return (
      <main className="page-shell fullscreen-shell">
        {fileInputs}
        <div className="header-title-wrap">
          <h1 className="app-title">✉️ {strings.appName}</h1>
        </div>

        <section
          className="section-card lang-picker-card"
          aria-labelledby="lang-picker-title"
        >
          <h2 id="lang-picker-title" className="section-heading">
            🌐 {strings.languagePickerTitle}
          </h2>
          <p className="helper-text">{strings.languagePickerSubtitle}</p>

          <div className="lang-stack">
            {LANGUAGE_OPTIONS.map((option) => {
              const isCurrent = !isFirstTimeFlow && option.code === lang;
              return (
                <button
                  key={option.code}
                  type="button"
                  onClick={() => handleChooseLanguage(option.code)}
                  className={`lang-huge-btn ${isCurrent ? "is-active" : ""}`}
                >
                  {option.label}
                </button>
              );
            })}

            {!isFirstTimeFlow && (
              <button
                type="button"
                className="big-btn big-btn-soft"
                onClick={() =>
                  setScreen(
                    returnScreen === "language-picker" ? "main" : returnScreen
                  )
                }
              >
                <span>{strings.languageCancelBtn}</span>
              </button>
            )}
          </div>
        </section>

        <footer className="app-footer">{strings.footerDisclaimer}</footer>
      </main>
    );
  }

  // 3-Step Onboarding Carousel
  if (screen === "onboarding") {
    const totalSteps = strings.onboardingSteps.length;
    const currentStep = strings.onboardingSteps[onboardingStep];
    const stepText = strings.onboardingStepOf
      .replace("{current}", String(onboardingStep + 1))
      .replace("{total}", String(totalSteps));

    return (
      <main className="page-shell">
        {fileInputs}
        {headerBar}

        <section
          className="section-card onboarding-card"
          aria-labelledby="onboarding-heading"
        >
          <h2 id="onboarding-heading" className="section-heading">
            {strings.onboardingTitle}
          </h2>

          <p className="onboarding-progress">{stepText}</p>
          <div className="onboarding-dots" aria-hidden="true">
            {strings.onboardingSteps.map((_, idx) => (
              <span
                key={idx}
                className={`onboarding-dot ${
                  idx === onboardingStep ? "is-active" : ""
                }`}
              />
            ))}
          </div>

          <div className="onboarding-illustration" aria-hidden="true">
            {currentStep.emoji}
          </div>

          <p className="onboarding-sentence">{currentStep.sentence}</p>

          {!isSpeaking ? (
            <button
              type="button"
              className="big-btn big-btn-soft"
              onClick={handleReadOnboardingStep}
            >
              <span className="btn-icon" aria-hidden="true">
                🔊
              </span>
              <span>{strings.onboardingReadBtn}</span>
            </button>
          ) : (
            <button
              type="button"
              className="big-btn big-btn-danger"
              onClick={stopSpeech}
            >
              <span className="btn-icon" aria-hidden="true">
                ⏹️
              </span>
              <span>{strings.stopReadingBtn}</span>
            </button>
          )}

          {speechError && (
            <p className="speech-notice" role="status">
              {speechError}
            </p>
          )}

          <div className="onboarding-nav-row">
            <button
              type="button"
              className="big-btn big-btn-secondary"
              onClick={completeOnboarding}
            >
              <span>{strings.onboardingSkipBtn}</span>
            </button>
            <button
              type="button"
              className="big-btn big-btn-primary"
              onClick={handleOnboardingNext}
            >
              <span>{strings.onboardingNextBtn}</span>
            </button>
          </div>
        </section>

        <footer className="app-footer">{strings.footerDisclaimer}</footer>
      </main>
    );
  }

  // Photo Tips Screen before opening camera
  if (screen === "photo-tip") {
    return (
      <main className="page-shell">
        {fileInputs}
        {headerBar}

        <section
          className="section-card photo-tip-card"
          aria-labelledby="photo-tip-heading"
        >
          <div className="photo-tip-icon" aria-hidden="true">
            💡📄
          </div>
          <h2 id="photo-tip-heading" className="section-heading">
            {strings.photoTipTitle}
          </h2>
          <p className="photo-tip-text">{strings.photoTipBody}</p>

          <div className="button-stack">
            <button
              type="button"
              className="big-btn big-btn-primary"
              onClick={handleConfirmOpenCamera}
            >
              <span className="btn-icon" aria-hidden="true">
                📷
              </span>
              <span>{strings.photoTipConfirmBtn}</span>
            </button>

            <button
              type="button"
              className="big-btn big-btn-secondary"
              onClick={() => setScreen("main")}
            >
              <span>{strings.photoTipBackBtn}</span>
            </button>
          </div>
        </section>

        <footer className="app-footer">{strings.footerDisclaimer}</footer>
      </main>
    );
  }

  // Main Screen (Upload, Loading, Error, Unreadable, or Result Card)
  return (
    <main className="page-shell">
      {fileInputs}
      {headerBar}

      {/* State 1: Initial / Capture & Upload */}
      {!isLoading && !analysis && !errorMsg && (
        <section className="section-card" aria-labelledby="upload-heading">
          <h2 id="upload-heading" className="section-heading">
            {strings.uploadHeading}
          </h2>
          <p className="helper-text">{strings.helperSubtitle}</p>

          <div className="button-stack">
            <button
              type="button"
              className="big-btn big-btn-primary"
              onClick={handleOpenPhotoTips}
            >
              <span className="btn-icon" aria-hidden="true">
                📷
              </span>
              <span>{strings.takePhotoBtn}</span>
            </button>

            <button
              type="button"
              className="big-btn big-btn-secondary"
              onClick={() => uploadInputRef.current?.click()}
            >
              <span className="btn-icon" aria-hidden="true">
                📄
              </span>
              <span>{strings.uploadFileBtn}</span>
            </button>

            <button
              type="button"
              className="big-btn big-btn-soft"
              onClick={handleReplayOnboarding}
            >
              <span className="btn-icon" aria-hidden="true">
                ❓
              </span>
              <span>{strings.helpBtn}</span>
            </button>
          </div>

          <p className="hint-caption">{strings.supportedHint}</p>
        </section>
      )}

      {/* State 2: Loading */}
      {isLoading && (
        <section
          className="section-card loading-card"
          role="status"
          aria-live="polite"
        >
          <div className="loading-orb" aria-hidden="true">
            🔍
          </div>
          <h2 className="section-heading">{strings.loadingTitle}</h2>
          <p className="helper-text">{strings.loadingSubtitle}</p>
          {selectedFile && (
            <div className="preview-chip">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={strings.selectedFileLabel}
                  className="preview-thumb"
                />
              ) : (
                <span aria-hidden="true">📄</span>
              )}
              <span className="preview-name">{selectedFile.name}</span>
            </div>
          )}
        </section>
      )}

      {/* State 3: Friendly Error */}
      {!isLoading && errorMsg && (
        <section
          className="section-card error-card"
          role="alert"
          aria-live="assertive"
        >
          <h2 className="section-heading">⚠️ {strings.errorTitle}</h2>
          <p className="helper-text">
            {errorCode === "MISSING_API_KEY" ? strings.missingKeyHint : errorMsg}
          </p>
          <div className="button-stack">
            {selectedFile && (
              <button
                type="button"
                className="big-btn big-btn-primary"
                onClick={() => void analyzeFile(selectedFile, lang)}
              >
                <span className="btn-icon" aria-hidden="true">
                  🔄
                </span>
                <span>{strings.tryAgainBtn}</span>
              </button>
            )}
            <button
              type="button"
              className="big-btn big-btn-secondary"
              onClick={handleReset}
            >
              <span className="btn-icon" aria-hidden="true">
                📷
              </span>
              <span>{strings.retakePhotoBtn}</span>
            </button>
          </div>
        </section>
      )}

      {/* State 4: Unreadable or Not a Letter */}
      {!isLoading && analysis && !analysis.is_readable_letter && (
        <section
          className="section-card notice-card"
          role="status"
          aria-live="polite"
        >
          <h2 className="section-heading">🙏 {strings.unreadableTitle}</h2>
          <p className="helper-text">
            {analysis.unreadable_reason || strings.unreadableBody}
          </p>
          <div className="button-stack">
            <button
              type="button"
              className="big-btn big-btn-primary"
              onClick={handleOpenPhotoTips}
            >
              <span className="btn-icon" aria-hidden="true">
                📷
              </span>
              <span>{strings.retakePhotoBtn}</span>
            </button>
            <button
              type="button"
              className="big-btn big-btn-secondary"
              onClick={() => uploadInputRef.current?.click()}
            >
              <span className="btn-icon" aria-hidden="true">
                📄
              </span>
              <span>{strings.uploadFileBtn}</span>
            </button>
          </div>
        </section>
      )}

      {/* State 5: Result Card */}
      {!isLoading && analysis && analysis.is_readable_letter && (
        <>
          {/* Scam Warning Banner + NSRC 997 tap-to-call */}
          {analysis.scam_warning && (
            <section className="scam-banner" role="alert" aria-live="assertive">
              <h2 className="scam-banner-title">
                <span aria-hidden="true">🚨</span>
                <span>{strings.scamBannerTitle}</span>
              </h2>
              <p className="scam-banner-text">{analysis.scam_warning}</p>
              <p className="scam-advice-box">{strings.scamHelpAdvice}</p>
              <a
                href="tel:997"
                className="action-link-btn big-btn-danger"
              >
                <span className="btn-icon" aria-hidden="true">
                  📞
                </span>
                <span>{strings.callNsrcBtn}</span>
              </a>
            </section>
          )}

          <section
            className="section-card result-card"
            aria-labelledby="summary-heading"
          >
            {/* Huge coloured urgency badge */}
            <div className={`urgency-badge urgency-${analysis.urgency}`}>
              <span aria-hidden="true">{URGENCY_EMOJI[analysis.urgency]}</span>
              <span>{strings.urgencyLabels[analysis.urgency]}</span>
            </div>

            {selectedFile && (
              <div className="preview-chip">
                {previewUrl ? (
                  <img
                    src={previewUrl}
                    alt={strings.selectedFileLabel}
                    className="preview-thumb"
                  />
                ) : (
                  <span aria-hidden="true">📄</span>
                )}
                <span className="preview-name">{selectedFile.name}</span>
              </div>
            )}

            {/* Sender & Letter Type */}
            <div className="meta-block">
              <p className="meta-row">
                <span className="meta-label">{strings.fromLabel}: </span>
                <span>{analysis.sender}</span>
              </p>
              <p className="meta-row">
                <span className="meta-label">{strings.letterTypeLabel}: </span>
                <span>{analysis.letter_type}</span>
              </p>
            </div>

            {/* 3-line Summary */}
            <div className="summary-box">
              <h2 id="summary-heading" className="summary-heading">
                {strings.summaryHeading}
              </h2>
              <ol className="summary-list">
                {analysis.summary_3_lines.map((line, idx) => (
                  <li key={idx}>{line}</li>
                ))}
              </ol>
            </div>

            {/* What should I do? (numbered next_steps) */}
            <div className="action-box">
              <h3 className="action-box-title">{strings.whatToDoHeading}</h3>
              {analysis.next_steps.length > 0 ? (
                <ol className="next-steps-list">
                  {analysis.next_steps.map((step, idx) => (
                    <li key={idx}>{step}</li>
                  ))}
                </ol>
              ) : (
                <p className="action-box-text">
                  {analysis.action_description || strings.noActionNeeded}
                </p>
              )}
            </div>

            {/* Highlighted Boxes for Deadline and Amount */}
            <div className="highlights-grid">
              <div className="highlight-tile">
                <p className="highlight-label">
                  <span aria-hidden="true">📅</span>
                  <span>{strings.deadlineLabel}</span>
                </p>
                <p
                  className={`highlight-value ${
                    friendlyDeadline ? "" : "is-empty"
                  }`}
                >
                  {friendlyDeadline || strings.noDeadline}
                </p>
              </div>

              <div className="highlight-tile">
                <p className="highlight-label">
                  <span aria-hidden="true">💰</span>
                  <span>{strings.amountLabel}</span>
                </p>
                <p
                  className={`highlight-value ${
                    formattedAmount ? "" : "is-empty"
                  }`}
                >
                  {formattedAmount || strings.noAmount}
                </p>
              </div>
            </div>

            {/* Feature 2: Listen & Share */}
            <div className="button-stack">
              {!isSpeaking ? (
                <button
                  type="button"
                  className="big-btn big-btn-primary"
                  onClick={handleReadAnalysisAloud}
                >
                  <span className="btn-icon" aria-hidden="true">
                    🔊
                  </span>
                  <span>{strings.readAloudBtn}</span>
                </button>
              ) : (
                <button
                  type="button"
                  className="big-btn big-btn-danger"
                  onClick={stopSpeech}
                >
                  <span className="btn-icon" aria-hidden="true">
                    ⏹️
                  </span>
                  <span>{strings.stopReadingBtn}</span>
                </button>
              )}

              {speechError && (
                <p className="speech-notice" role="status">
                  {speechError}
                </p>
              )}

              {whatsAppUrl && (
                <a
                  href={whatsAppUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action-link-btn action-link-whatsapp"
                >
                  <span className="btn-icon" aria-hidden="true">
                    📲
                  </span>
                  <span>{strings.sendToFamilyBtn}</span>
                </a>
              )}

              {calendarUrl && (
                <a
                  href={calendarUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="action-link-btn action-link-calendar"
                >
                  <span className="btn-icon" aria-hidden="true">
                    📅
                  </span>
                  <span>{strings.addReminderBtn}</span>
                </a>
              )}

              <button
                type="button"
                className="big-btn big-btn-secondary"
                onClick={handleReset}
              >
                <span className="btn-icon" aria-hidden="true">
                  🔄
                </span>
                <span>{strings.scanAnotherBtn}</span>
              </button>

              <button
                type="button"
                className="big-btn big-btn-soft"
                onClick={handleReplayOnboarding}
              >
                <span className="btn-icon" aria-hidden="true">
                  ❓
                </span>
                <span>{strings.helpBtn}</span>
              </button>
            </div>
          </section>
        </>
      )}

      <footer className="app-footer">{strings.footerDisclaimer}</footer>
    </main>
  );
}
