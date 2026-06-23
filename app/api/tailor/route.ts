import { NextResponse } from "next/server";
import Anthropic from "@anthropic-ai/sdk";
import type { TailorResult } from "@/lib/types";

export const runtime = "nodejs";

const MODEL = "claude-sonnet-4-6";
const MAX_TOKENS = 4096;

const SYSTEM_PROMPT = `You are an ATS resume-tailoring engine. You receive a candidate's resume text and a target job description.

Your job:
- Extract the candidate's real experience, skills, and achievements from resumeText. Never invent anything that is not supported by the original resume.
- Compare the resume against jobDescription for keyword and skill alignment.
- Rewrite existing bullet points using the job description's terminology, but ONLY where that terminology is truthfully supported by the original resume content.
- If the job description requires something not present in the resume, omit it. Do not fabricate metrics, tools, titles, companies, or dates.
- Cap the result to the most relevant 2-3 roles, with 3-4 bullets each, so the final resume fits on one page.

Return ONLY valid JSON. No markdown formatting, no code fences, no preamble or explanation outside the JSON object. The JSON must match exactly this schema:

{
  "name": string (candidate's full name as it appears in the resume; empty string if not present),
  "contact": string (contact details actually present in the resume, joined with " | " between each piece, e.g. "email@example.com | (555) 123-4567 | linkedin.com/in/handle"; only include a piece if a real value is present — never include a bare label like "LinkedIn" or "GitHub" without its actual URL/handle; empty string if nothing usable is found),
  "matchScore": number (0-100, your honest estimate of fit),
  "summary": string (max 2 lines),
  "skills": string[],
  "experience": [{ "title": string, "company": string, "dates": string, "bullets": string[] }],
  "education": [{ "degree": string, "school": string, "dates": string }],
  "certifications": string[] (certifications listed in the resume, verbatim; empty array if none)
}`;

type TailorRequestBody = {
  jobDescription?: unknown;
  resumeText?: unknown;
};

function validateTailorResult(data: unknown): { ok: true; value: TailorResult } | { ok: false; error: string } {
  if (typeof data !== "object" || data === null) {
    return { ok: false, error: "Response is not a JSON object." };
  }

  const obj = data as Record<string, unknown>;

  if (typeof obj.name !== "string") {
    return { ok: false, error: "name must be a string." };
  }

  if (typeof obj.contact !== "string") {
    return { ok: false, error: "contact must be a string." };
  }

  if (typeof obj.matchScore !== "number" || Number.isNaN(obj.matchScore) || obj.matchScore < 0 || obj.matchScore > 100) {
    return { ok: false, error: "matchScore must be a number between 0 and 100." };
  }

  if (typeof obj.summary !== "string" || obj.summary.trim().length === 0) {
    return { ok: false, error: "summary must be a non-empty string." };
  }

  if (!Array.isArray(obj.skills) || obj.skills.some((s) => typeof s !== "string")) {
    return { ok: false, error: "skills must be an array of strings." };
  }

  if (!Array.isArray(obj.experience) || obj.experience.length === 0) {
    return { ok: false, error: "experience must be a non-empty array." };
  }

  for (const entry of obj.experience) {
    if (typeof entry !== "object" || entry === null) {
      return { ok: false, error: "Each experience entry must be an object." };
    }
    const e = entry as Record<string, unknown>;
    if (typeof e.title !== "string" || e.title.trim().length === 0) {
      return { ok: false, error: "Each experience entry requires a non-empty title." };
    }
    if (typeof e.company !== "string" || e.company.trim().length === 0) {
      return { ok: false, error: "Each experience entry requires a non-empty company." };
    }
    if (typeof e.dates !== "string") {
      return { ok: false, error: "Each experience entry requires a dates string." };
    }
    if (!Array.isArray(e.bullets) || e.bullets.length === 0 || e.bullets.some((b) => typeof b !== "string" || b.trim().length === 0)) {
      return { ok: false, error: "Each experience entry requires a non-empty array of non-empty bullet strings." };
    }
  }

  if (!Array.isArray(obj.education)) {
    return { ok: false, error: "education must be an array." };
  }

  for (const entry of obj.education) {
    if (typeof entry !== "object" || entry === null) {
      return { ok: false, error: "Each education entry must be an object." };
    }
    const e = entry as Record<string, unknown>;
    if (typeof e.degree !== "string" || typeof e.school !== "string" || typeof e.dates !== "string") {
      return { ok: false, error: "Each education entry requires degree, school, and dates strings." };
    }
  }

  if (!Array.isArray(obj.certifications) || obj.certifications.some((c) => typeof c !== "string")) {
    return { ok: false, error: "certifications must be an array of strings." };
  }

  return { ok: true, value: obj as unknown as TailorResult };
}

function extractJson(text: string): unknown {
  const trimmed = text.trim();
  try {
    return JSON.parse(trimmed);
  } catch {
    const start = trimmed.indexOf("{");
    const end = trimmed.lastIndexOf("}");
    if (start === -1 || end === -1 || end <= start) {
      throw new Error("No JSON object found in model output.");
    }
    return JSON.parse(trimmed.slice(start, end + 1));
  }
}

export async function POST(request: Request) {
  if (!process.env.ANTHROPIC_API_KEY) {
    return NextResponse.json(
      { error: "ANTHROPIC_API_KEY is not configured on the server." },
      { status: 500 }
    );
  }

  let body: TailorRequestBody;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "Request body must be valid JSON." }, { status: 400 });
  }

  const { jobDescription, resumeText } = body;

  if (typeof jobDescription !== "string" || jobDescription.trim().length === 0) {
    return NextResponse.json({ error: "jobDescription must be a non-empty string." }, { status: 400 });
  }

  if (typeof resumeText !== "string" || resumeText.trim().length === 0) {
    return NextResponse.json({ error: "resumeText must be a non-empty string." }, { status: 400 });
  }

  const anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY });

  let rawText: string;
  try {
    const message = await anthropic.messages.create({
      model: MODEL,
      max_tokens: MAX_TOKENS,
      system: SYSTEM_PROMPT,
      messages: [
        {
          role: "user",
          content: `jobDescription:\n${jobDescription}\n\nresumeText:\n${resumeText}`,
        },
      ],
    });

    const textBlock = message.content.find((block) => block.type === "text");
    if (!textBlock || textBlock.type !== "text") {
      return NextResponse.json({ error: "Claude returned no text content." }, { status: 502 });
    }
    rawText = textBlock.text;
  } catch (err) {
    const message = err instanceof Error ? err.message : "Unknown error calling Claude.";
    return NextResponse.json({ error: `Claude API call failed: ${message}` }, { status: 502 });
  }

  let parsed: unknown;
  try {
    parsed = extractJson(rawText);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to parse JSON.";
    return NextResponse.json(
      { error: `Claude's response was not valid JSON: ${message}` },
      { status: 502 }
    );
  }

  const validation = validateTailorResult(parsed);
  if (!validation.ok) {
    return NextResponse.json(
      { error: `Claude's response failed validation: ${validation.error}` },
      { status: 502 }
    );
  }

  return NextResponse.json(validation.value);
}
