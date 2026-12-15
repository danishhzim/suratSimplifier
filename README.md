# Surat Simplifier

A mobile-first, senior-friendly web application that helps elderly Malaysians (60+) and their families understand official letters (LHDN tax, TNB/water bills, bank notices, hospital appointments, council notices) using plain, reassuring language.

## Features

- **Senior-First Accessibility**: Minimum 20px body text, 32px+ headings, high-contrast dark navy text on cream/white surfaces, 64px+ tall rounded buttons, single-column flow with no menus, and 2-tap scanning.
- **4 Languages**: Instant switching between **Bahasa Melayu**, **中文**, **தமிழ்**, and **English** (saved in browser `localStorage`).
- **Snap & Understand**:
  - Direct mobile camera capture (`Take photo of letter`) and image/PDF upload (`Upload image / PDF`).
  - Uses the **Gemini API** (`@google/genai`) with multimodal input and strict structured JSON output.
  - Displays a huge coloured urgency badge (`RED` Act now, `YELLOW` Action needed, `GREEN` Just for your info), 3-line summary, action steps, highlighted **Deadline** and **Amount** boxes, and a prominent **Scam Warning** banner when red flags (passwords, TAC codes, personal bank transfers, suspicious links) are detected.
  - Kindly asks the user to retake the photo if an image is unreadable or not a letter.
- **Listen & Share**:
  - **Read aloud** using the browser Web Speech API (`ms-MY`, `zh-CN`, `ta-IN`, `en-MY`) with a large **Stop reading** button.
  - **Send to family** via WhatsApp (`https://wa.me/?text=...`) with pre-filled urgency emoji, sender, summary, deadline, and amount.
  - **Add reminder** via Google Calendar event template when a deadline exists.

## Setup

1. Install dependencies:
   ```bash
   npm install
   ```

2. Create `.env.local` from `.env.example` and add your Gemini API key:
   ```bash
   GEMINI_API_KEY=your_actual_gemini_api_key
   ```

3. Run the development server:
   ```bash
   npm run dev
   ```

4. Open [http://localhost:3000](http://localhost:3000) in your browser (or mobile device on the same network).

## Tests & Build

```bash
npm test
npm run build
```
