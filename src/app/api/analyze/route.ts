import { GoogleGenAI, Type } from "@google/genai";
import { NextResponse } from "next/server";
import { normalizeAnalysis } from "@/lib/helpers";
import { LANGUAGE_OPTIONS } from "@/lib/i18n";
import type { LanguageCode } from "@/lib/types";

export const runtime = "nodejs";

const MAX_FILE_BYTES = 12 * 1024 * 1024; // 12 MB

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "image/heic",
  "image/heif",
  "application/pdf",
]);

function resolveMimeType(file: File): string | null {
  const rawType = (file.type || "").toLowerCase().trim();
  if (rawType === "image/jpg") return "image/jpeg";
  if (ALLOWED_MIME_TYPES.has(rawType)) return rawType;

  const name = file.name.toLowerCase();
  if (name.endsWith(".jpg") || name.endsWith(".jpeg")) return "image/jpeg";
  if (name.endsWith(".png")) return "image/png";
  if (name.endsWith(".webp")) return "image/webp";
  if (name.endsWith(".heic")) return "image/heic";
  if (name.endsWith(".heif")) return "image/heif";
  if (name.endsWith(".pdf")) return "application/pdf";

  return null;
}

function getLanguageOption(code: string | null) {
  const validCode = (["ms", "en", "zh", "ta"] as LanguageCode[]).includes(
    code as LanguageCode
  )
    ? (code as LanguageCode)
    : "en";
  return (
    LANGUAGE_OPTIONS.find((opt) => opt.code === validCode) || LANGUAGE_OPTIONS[1]
  );
}

const RESPONSE_SCHEMA = {
  type: Type.OBJECT,
  properties: {
    is_readable_letter: {
      type: Type.BOOLEAN,
      description:
        "True if the image/PDF shows a readable letter, bill, notice, receipt, or official document. False if blurry, blank, too dark, cut off beyond reading, or not a letter/document.",
    },
    unreadable_reason: {
      type: Type.STRING,
      nullable: true,
      description:
        "If is_readable_letter is false, a warm, gentle 1-sentence explanation in the chosen language asking the user to retake a clearer photo. Otherwise null.",
    },
    sender: {
      type: Type.STRING,
      description:
        "The organisation or person who sent the letter (e.g. LHDN, TNB, Air Selangor, Maybank, Hospital Kuala Lumpur, DBKL).",
    },
    letter_type: {
      type: Type.STRING,
      description:
        "Short category in the chosen language (e.g. Electricity Bill, Tax Notice, Hospital Appointment, Bank Letter, Council Notice).",
    },
    summary_3_lines: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Exactly 3 short, warm, clear sentences in the chosen language using simple words a 10-year-old understands, explaining what this letter is about.",
    },
    action_needed: {
      type: Type.BOOLEAN,
      description:
        "True if the reader needs to do something (pay, reply, attend an appointment, submit a form). False if purely informational.",
    },
    action_description: {
      type: Type.STRING,
      description:
        "Simple, clear 1-2 sentence instruction in the chosen language telling the user what to do (or reassuring them nothing is needed).",
    },
    next_steps: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description:
        "Array of 1 to 3 short, clear, actionable steps in the chosen language (plain strings without numbering prefixes) telling the user what to do next (e.g. 'Keep this receipt for your records', 'Pay RM 88.20 at the post office or JomPAY before 20 Dec').",
    },
    deadline: {
      type: Type.STRING,
      nullable: true,
      description:
        "ISO date YYYY-MM-DD for the payment due date, appointment date, or response deadline, or null if none is stated.",
    },
    amount_rm: {
      type: Type.NUMBER,
      nullable: true,
      description:
        "Total amount in Malaysian Ringgit (RM) as a plain number (e.g. 125.50), or null if no payment amount is stated.",
    },
    urgency: {
      type: Type.STRING,
      enum: ["RED", "YELLOW", "GREEN"],
      description:
        "RED = must act within 7 days of today OR mentions penalty/late fee/disconnection/legal action/court/scam; YELLOW = action needed or upcoming date more than 7 days away; GREEN = information only, no action needed.",
    },
    scam_warning: {
      type: Type.STRING,
      nullable: true,
      description:
        "If the letter asks for passwords, banking PIN, TAC/OTP codes, urgent transfers to personal bank accounts, unofficial WhatsApp/Telegram contacts, or suspicious links, explain the danger simply in the chosen language. Otherwise null.",
    },
  },
  required: [
    "is_readable_letter",
    "unreadable_reason",
    "sender",
    "letter_type",
    "summary_3_lines",
    "action_needed",
    "action_description",
    "next_steps",
    "deadline",
    "amount_rm",
    "urgency",
    "scam_warning",
  ],
};

export async function POST(request: Request) {
  try {
    const apiKey = process.env.GEMINI_API_KEY?.trim();
    if (!apiKey || apiKey === "your_gemini_api_key_here") {
      return NextResponse.json(
        {
          error: "Gemini API key is not configured on the server.",
          code: "MISSING_API_KEY",
        },
        { status: 503 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");
    const langCode = formData.get("lang");
    const langOption = getLanguageOption(
      typeof langCode === "string" ? langCode : "en"
    );

    if (!(file instanceof File) || file.size === 0) {
      return NextResponse.json(
        {
          error: "Please select a photo or PDF of your letter.",
          code: "INVALID_FILE",
        },
        { status: 400 }
      );
    }

    if (file.size > MAX_FILE_BYTES) {
      return NextResponse.json(
        {
          error: "This file is too large (maximum 12 MB). Please try a smaller photo or PDF.",
          code: "INVALID_FILE",
        },
        { status: 400 }
      );
    }

    const mimeType = resolveMimeType(file);
    if (!mimeType) {
      return NextResponse.json(
        {
          error: "Please upload an image (JPG, PNG, WEBP) or a PDF file.",
          code: "INVALID_FILE",
        },
        { status: 400 }
      );
    }

    const arrayBuffer = await file.arrayBuffer();
    const base64Data = Buffer.from(arrayBuffer).toString("base64");
    const todayIso = new Date().toISOString().slice(0, 10);

    const prompt = [
      `You are Surat Simplifier, a warm, patient helper for elderly Malaysians (aged 60+) and their families.`,
      `Today's date is ${todayIso}.`,
      `Write all user-facing text fields (letter_type, summary_3_lines, action_description, next_steps, scam_warning, unreadable_reason) in: ${langOption.geminiLanguageName}.`,
      `Use very simple, warm, everyday words that a 10-year-old can understand. Avoid legal jargon and complicated financial terms.`,
      `First, check if the uploaded image or PDF is actually a readable letter, bill, receipt (including stall or shop receipts), notice, appointment slip, or official document.`,
      `- If it is NOT a letter/bill/receipt/document, or if it is too blurry, dark, blank, or unreadable to extract reliable facts, set is_readable_letter to false and provide a kind, polite unreadable_reason asking them to retake the photo in bright light.`,
      `- If it IS a readable letter, bill, receipt, or document, set is_readable_letter to true and extract:`,
      `  1. sender: Who sent or issued it (e.g., LHDN, TNB, Air Selangor, Indah Water, Maybank, Hospital Kuala Lumpur, DBKL, or the shop/stall name on a receipt).`,
      `  2. letter_type: Simple description of what kind of letter or receipt it is.`,
      `  3. summary_3_lines: Exactly 3 short, easy sentences explaining what the letter or receipt says (for a paid receipt, mention what was bought, total paid, and date).`,
      `  4. action_needed, action_description & next_steps: Whether the person needs to do anything, a brief summary sentence, and next_steps as 1 to 3 short, practical action items in ${langOption.geminiLanguageName} (if no action is needed, give 1 reassuring step like keeping the letter/receipt safely).`,
      `  5. deadline: Any due date or appointment date in YYYY-MM-DD format, or null if none.`,
      `  6. amount_rm: Any RM payment amount as a plain number, or null if none.`,
      `  7. urgency: "RED" if action is needed within 7 days of ${todayIso} OR if there is a penalty, late fee, disconnection, court/legal threat, or scam risk; "YELLOW" if action is needed more than 7 days away; "GREEN" if it is information only with no action needed.`,
      `  8. scam_warning: Check carefully for Malaysian scam signs — asking for passwords, ATM PIN, TAC/OTP codes, urgent transfers to a personal bank account, threats of arrest unless paying via WhatsApp/Telegram, or suspicious/unofficial links. If any appear, write a clear warning in ${langOption.geminiLanguageName}. Otherwise null.`,
    ].join("\n");

    const ai = new GoogleGenAI({ apiKey });
    const modelName = process.env.GEMINI_MODEL?.trim() || "gemini-3.5-flash";

    const response = await ai.models.generateContent({
      model: modelName,
      contents: [
        {
          role: "user",
          parts: [
            {
              inlineData: {
                mimeType,
                data: base64Data,
              },
            },
            {
              text: prompt,
            },
          ],
        },
      ],
      config: {
        temperature: 0.1,
        responseMimeType: "application/json",
        responseSchema: RESPONSE_SCHEMA,
      },
    });

    const rawText = response.text;
    if (!rawText) {
      return NextResponse.json(
        {
          error: "We received an empty reply from the AI reader. Please try again.",
          code: "AI_ERROR",
        },
        { status: 502 }
      );
    }

    const parsed = JSON.parse(rawText);
    const normalized = normalizeAnalysis(parsed);

    return NextResponse.json(normalized, { status: 200 });
  } catch (err: unknown) {
    console.error("Error analyzing letter:", err);
    const message =
      err instanceof Error ? err.message : "Failed to analyze letter.";

    if (
      message.includes("429") ||
      message.toLowerCase().includes("quota") ||
      message.toLowerCase().includes("rate limit")
    ) {
      return NextResponse.json(
        {
          error: "Too many requests right now. Please wait a moment and try again.",
          code: "RATE_LIMIT",
        },
        { status: 429 }
      );
    }

    return NextResponse.json(
      {
        error: "Could not read this letter right now. Please try again.",
        code: "AI_ERROR",
      },
      { status: 500 }
    );
  }
}
