import assert from "node:assert/strict";
import test from "node:test";
import {
  buildGoogleCalendarUrl,
  buildSpeechText,
  buildWhatsAppUrl,
  formatFriendlyDate,
  formatRm,
  isValidIsoDate,
  normalizeAnalysis,
} from "../helpers.ts";
import { i18n, LANGUAGE_OPTIONS } from "../i18n.ts";

test("i18n supports Bahasa Melayu, English, Simplified Chinese, and Tamil", () => {
  assert.deepEqual(
    LANGUAGE_OPTIONS.map((o) => o.code),
    ["ms", "en", "zh", "ta"]
  );
  assert.deepEqual(Object.keys(i18n).sort(), ["en", "ms", "ta", "zh"]);
  for (const code of ["ms", "en", "zh", "ta"] as const) {
    assert.equal(i18n[code].onboardingSteps.length, 3);
    assert.ok(i18n[code].scamHelpAdvice.includes("997"));
  }
});

test("isValidIsoDate validates real calendar dates only", () => {
  assert.equal(isValidIsoDate("2026-12-20"), true);
  assert.equal(isValidIsoDate("2024-02-29"), true);
  assert.equal(isValidIsoDate("2026-02-30"), false);
  assert.equal(isValidIsoDate("20-12-2026"), false);
  assert.equal(isValidIsoDate(null), false);
});

test("formatRm formats Ringgit amounts cleanly", () => {
  assert.equal(formatRm(125.5), "RM 125.50");
  assert.equal(formatRm(1250), "RM 1,250.00");
  assert.equal(formatRm(0), "RM 0.00");
  assert.equal(formatRm(null), null);
});

test("formatFriendlyDate formats ISO dates without timezone shift", () => {
  const formatted = formatFriendlyDate("2026-12-20", "en");
  assert.ok(formatted?.includes("20"));
  assert.ok(formatted?.includes("2026"));
  assert.equal(formatFriendlyDate("invalid", "en"), null);
});

test("buildGoogleCalendarUrl handles month/year rollover and returns null without deadline", () => {
  const withDeadline = normalizeAnalysis({
    sender: "TNB",
    letter_type: "Electricity Bill",
    summary_3_lines: [
      "Your bill is ready.",
      "Please pay RM 88.20.",
      "Pay before Dec 31.",
    ],
    action_needed: true,
    action_description: "Pay RM 88.20 before Dec 31.",
    next_steps: ["Pay RM 88.20 via JomPAY", "Keep the payment receipt"],
    deadline: "2026-12-31",
    amount_rm: 88.2,
    urgency: "RED",
    scam_warning: null,
  });

  const url = buildGoogleCalendarUrl(withDeadline, "en");
  assert.ok(url);
  assert.ok(url.startsWith("https://calendar.google.com/calendar/render?"));
  assert.ok(url.includes("action=TEMPLATE"));
  assert.ok(url.includes("dates=20261231%2F20270101"));
  assert.ok(url.includes("TNB"));

  const withoutDeadline = { ...withDeadline, deadline: null };
  assert.equal(buildGoogleCalendarUrl(withoutDeadline, "en"), null);
});

test("buildWhatsAppUrl includes urgency emoji, sender, summary, next_steps, deadline, amount, and 997 scam help", () => {
  const analysis = normalizeAnalysis({
    sender: "Unknown Caller Bank",
    letter_type: "Payment Notice",
    summary_3_lines: [
      "This letter asks for your TAC number.",
      "It tells you to transfer RM 500 to a personal account.",
      "Do not reply or send any money.",
    ],
    action_needed: true,
    action_description: "Ignore this letter and tell your family.",
    next_steps: ["1. Do not send money", "2. Call 997 right away"],
    deadline: "2026-12-15",
    amount_rm: 500,
    urgency: "RED",
    scam_warning: "Asks for TAC code and transfer to a personal account.",
  });

  assert.deepEqual(analysis.next_steps, [
    "Do not send money",
    "Call 997 right away",
  ]);

  const waUrl = buildWhatsAppUrl(analysis, "en");
  assert.ok(waUrl.startsWith("https://wa.me/?text="));
  const decoded = decodeURIComponent(waUrl.replace("https://wa.me/?text=", ""));
  assert.ok(decoded.includes("🔴"));
  assert.ok(decoded.includes("Unknown Caller Bank"));
  assert.ok(decoded.includes("RM 500.00"));
  assert.ok(decoded.includes("TAC code"));
  assert.ok(decoded.includes("997"));
  assert.ok(decoded.includes("1. Do not send money"));
});

test("normalizeAnalysis falls back next_steps to action_description when omitted", () => {
  const normalized = normalizeAnalysis({
    is_readable_letter: true,
    sender: "  Hospital Kuala Lumpur ",
    letter_type: "",
    summary_3_lines: "Line one\nLine two\nLine three\nExtra line",
    action_needed: true,
    action_description: "Bring IC and appointment card.",
    deadline: "null",
    amount_rm: "not-a-number",
    urgency: "UNKNOWN",
    scam_warning: "null",
  });

  assert.equal(normalized.sender, "Hospital Kuala Lumpur");
  assert.equal(normalized.letter_type, "Official letter");
  assert.deepEqual(normalized.summary_3_lines, [
    "Line one",
    "Line two",
    "Line three",
  ]);
  assert.deepEqual(normalized.next_steps, ["Bring IC and appointment card."]);
  assert.equal(normalized.deadline, null);
  assert.equal(normalized.amount_rm, null);
  assert.equal(normalized.urgency, "YELLOW");
  assert.equal(normalized.scam_warning, null);

  const speech = buildSpeechText(normalized, "en");
  assert.ok(speech.includes("Hospital Kuala Lumpur"));
  assert.ok(speech.includes("Bring IC and appointment card."));
});
