import { i18n } from "./i18n.ts";
import type { LanguageCode, LetterAnalysis, UrgencyLevel } from "./types.ts";

const ISO_DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

const URGENCY_EMOJIS: Record<UrgencyLevel, string> = {
  RED: "🔴",
  YELLOW: "🟡",
  GREEN: "🟢",
};

const LOCALE_BY_LANG: Record<LanguageCode, string> = {
  en: "en-MY",
  ms: "ms-MY",
  zh: "zh-CN",
  ta: "ta-IN",
};

export function isValidIsoDate(value: unknown): value is string {
  if (typeof value !== "string" || !ISO_DATE_RE.test(value)) {
    return false;
  }
  const [y, m, d] = value.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  return (
    dt.getUTCFullYear() === y &&
    dt.getUTCMonth() === m - 1 &&
    dt.getUTCDate() === d
  );
}

export function formatRm(amount: number | null): string | null {
  if (
    amount === null ||
    typeof amount !== "number" ||
    !Number.isFinite(amount)
  ) {
    return null;
  }
  return `RM ${amount.toLocaleString("en-MY", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

export function formatFriendlyDate(
  isoDate: string | null,
  lang: LanguageCode
): string | null {
  if (!isValidIsoDate(isoDate)) {
    return null;
  }
  const [y, m, d] = isoDate.split("-").map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  try {
    return new Intl.DateTimeFormat(LOCALE_BY_LANG[lang], {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    }).format(dt);
  } catch {
    return isoDate;
  }
}

export function normalizeAnalysis(raw: unknown): LetterAnalysis {
  const data = (raw && typeof raw === "object" ? raw : {}) as Record<
    string,
    unknown
  >;

  const isReadable =
    typeof data.is_readable_letter === "boolean"
      ? data.is_readable_letter
      : true;

  const unreadableReason =
    typeof data.unreadable_reason === "string" &&
    data.unreadable_reason.trim().length > 0
      ? data.unreadable_reason.trim()
      : null;

  const sender =
    typeof data.sender === "string" && data.sender.trim().length > 0
      ? data.sender.trim()
      : "Unknown sender";

  const letterType =
    typeof data.letter_type === "string" && data.letter_type.trim().length > 0
      ? data.letter_type.trim()
      : "Official letter";

  let summaryLines: string[] = [];
  if (Array.isArray(data.summary_3_lines)) {
    summaryLines = data.summary_3_lines
      .filter((line): line is string => typeof line === "string")
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, 3);
  } else if (typeof data.summary_3_lines === "string") {
    summaryLines = data.summary_3_lines
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, 3);
  }

  const actionNeeded =
    typeof data.action_needed === "boolean" ? data.action_needed : false;

  const actionDescription =
    typeof data.action_description === "string"
      ? data.action_description.trim()
      : "";

  let nextSteps: string[] = [];
  if (Array.isArray(data.next_steps)) {
    nextSteps = data.next_steps
      .filter((step): step is string => typeof step === "string")
      .map((step) => step.replace(/^\d+[.)]\s*/, "").trim())
      .filter((step) => step.length > 0)
      .slice(0, 3);
  }
  if (nextSteps.length === 0 && actionDescription) {
    nextSteps = [actionDescription];
  }

  const deadline = isValidIsoDate(data.deadline) ? data.deadline : null;

  const amountRm =
    typeof data.amount_rm === "number" &&
    Number.isFinite(data.amount_rm) &&
    data.amount_rm >= 0
      ? Math.round(data.amount_rm * 100) / 100
      : null;

  const urgency: UrgencyLevel =
    data.urgency === "RED" ||
    data.urgency === "YELLOW" ||
    data.urgency === "GREEN"
      ? data.urgency
      : actionNeeded
      ? "YELLOW"
      : "GREEN";

  const scamWarning =
    typeof data.scam_warning === "string" &&
    data.scam_warning.trim().length > 0 &&
    data.scam_warning.trim().toLowerCase() !== "null"
      ? data.scam_warning.trim()
      : null;

  return {
    is_readable_letter: isReadable,
    unreadable_reason: unreadableReason,
    sender,
    letter_type: letterType,
    summary_3_lines: summaryLines,
    action_needed: actionNeeded,
    action_description: actionDescription,
    next_steps: nextSteps,
    deadline,
    amount_rm: amountRm,
    urgency,
    scam_warning: scamWarning,
  };
}

export function buildWhatsAppUrl(
  analysis: LetterAnalysis,
  lang: LanguageCode
): string {
  const strings = i18n[lang];
  const emoji = URGENCY_EMOJIS[analysis.urgency];
  const urgencyText = strings.urgencyLabels[analysis.urgency];
  const formattedDate = formatFriendlyDate(analysis.deadline, lang);
  const formattedAmount = formatRm(analysis.amount_rm);

  const lines: string[] = [
    `${emoji} *${urgencyText}* — ${strings.whatsappHeader}`,
    "",
  ];

  if (analysis.scam_warning) {
    lines.push(`⚠️ *${strings.whatsappScamPrefix}:* ${analysis.scam_warning}`);
    lines.push(strings.scamHelpAdvice);
    lines.push("");
  }

  lines.push(
    `*${strings.whatsappSender}:* ${analysis.sender} (${analysis.letter_type})`
  );
  lines.push("");
  for (const line of analysis.summary_3_lines) {
    lines.push(`• ${line}`);
  }

  if (analysis.next_steps.length > 0) {
    lines.push("");
    lines.push(`*${strings.whatsappAction}*`);
    analysis.next_steps.forEach((step, idx) => {
      lines.push(`${idx + 1}. ${step}`);
    });
  } else if (analysis.action_needed && analysis.action_description) {
    lines.push("");
    lines.push(`*${strings.whatsappAction}* ${analysis.action_description}`);
  }

  if (formattedDate) {
    lines.push(`📅 *${strings.whatsappDeadline}:* ${formattedDate}`);
  }

  if (formattedAmount) {
    lines.push(`💰 *${strings.whatsappAmount}:* ${formattedAmount}`);
  }

  const text = lines.join("\n");
  return `https://wa.me/?text=${encodeURIComponent(text)}`;
}

export function buildGoogleCalendarUrl(
  analysis: LetterAnalysis,
  lang: LanguageCode
): string | null {
  if (!isValidIsoDate(analysis.deadline)) {
    return null;
  }

  const strings = i18n[lang];
  const [y, m, d] = analysis.deadline.split("-").map(Number);
  const startStr = `${String(y).padStart(4, "0")}${String(m).padStart(
    2,
    "0"
  )}${String(d).padStart(2, "0")}`;

  const nextDay = new Date(Date.UTC(y, m - 1, d + 1));
  const endStr = `${String(nextDay.getUTCFullYear()).padStart(4, "0")}${String(
    nextDay.getUTCMonth() + 1
  ).padStart(2, "0")}${String(nextDay.getUTCDate()).padStart(2, "0")}`;

  const formattedAmount = formatRm(analysis.amount_rm);
  const titleParts = [
    `${strings.calendarTitlePrefix}: ${analysis.sender}`,
    formattedAmount ? `(${formattedAmount})` : null,
  ].filter(Boolean);

  const detailsLines = [
    strings.calendarDetailsHeader,
    `${strings.fromLabel}: ${analysis.sender} (${analysis.letter_type})`,
    ...analysis.summary_3_lines,
  ];
  if (analysis.next_steps.length > 0) {
    detailsLines.push(
      `${strings.whatToDoHeading} ${analysis.next_steps
        .map((step, i) => `${i + 1}. ${step}`)
        .join(" ")}`
    );
  } else if (analysis.action_description) {
    detailsLines.push(
      `${strings.whatToDoHeading} ${analysis.action_description}`
    );
  }
  if (formattedAmount) {
    detailsLines.push(`${strings.amountLabel}: ${formattedAmount}`);
  }

  const params = new URLSearchParams({
    action: "TEMPLATE",
    text: titleParts.join(" "),
    dates: `${startStr}/${endStr}`,
    details: detailsLines.join("\n"),
  });

  return `https://calendar.google.com/calendar/render?${params.toString()}`;
}

export function buildSpeechText(
  analysis: LetterAnalysis,
  lang: LanguageCode
): string {
  const strings = i18n[lang];
  const parts: string[] = [];

  if (analysis.scam_warning) {
    parts.push(
      `${strings.scamBannerTitle}. ${analysis.scam_warning}. ${strings.scamHelpAdvice}`
    );
  }

  parts.push(`${strings.urgencyLabels[analysis.urgency]}.`);
  parts.push(`${strings.fromLabel} ${analysis.sender}.`);
  parts.push(...analysis.summary_3_lines);

  if (analysis.next_steps.length > 0) {
    parts.push(
      `${strings.whatToDoHeading} ${analysis.next_steps
        .map((step, idx) => `${idx + 1}. ${step}`)
        .join(" ")}`
    );
  } else if (analysis.action_needed && analysis.action_description) {
    parts.push(`${strings.whatToDoHeading} ${analysis.action_description}`);
  }

  const friendlyDate = formatFriendlyDate(analysis.deadline, lang);
  if (friendlyDate) {
    parts.push(`${strings.deadlineLabel}: ${friendlyDate}.`);
  }

  const formattedAmount = formatRm(analysis.amount_rm);
  if (formattedAmount) {
    parts.push(`${strings.amountLabel}: ${formattedAmount}.`);
  }

  return parts.join(" ");
}
