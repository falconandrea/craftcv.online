import { NextRequest, NextResponse } from "next/server";
import OpenAI from "openai";
import { PDFParse } from "pdf-parse";
import { incrementCounter } from "@/lib/stats";
import { runAllChecks } from "@/lib/ats-rules";
import { extractKeywords, computeGapReport } from "@/lib/jd-analyze";
import { rateLimit, clientKey } from "@/lib/rate-limit";
import { evaluationFromCompletion, type AiEvaluation } from "@/lib/ats-ai-response";
import { MAX_PDF_BYTES, MAX_JD_CHARS, MAX_UPLOAD_BODY_BYTES } from "@/lib/ats-constants";
import { BodyTooLargeError, isDeclaredBodyTooLarge, readFormDataLimited } from "@/lib/upload-limit";
import { ANALYZE_ATS_SYSTEM_PROMPT } from "@/lib/ai/prompts/analyze-ats";
import { noReasoningParams } from "@/lib/ai/reasoning";
import { safeErrorMetadata } from "@/lib/ai/providers/types";

export const maxDuration = 60; // Increase max duration for Vercel if needed

/** Same limits as /api/ai/import-pdf — both routes feed the same prompt path. */
const MAX_TEXT_CHARS = 15000;

/**
 * Two LLM calls per full analysis, so the quota is deliberately tight.
 * Rule-based requests share it: they still cost an upload and a PDF parse.
 */
const RATE_LIMIT_MAX = 10;
const RATE_LIMIT_WINDOW_MS = 10 * 60 * 1000;

/** Reasoning answers took up to 17 s when measured (2026-12). */
const AI_ATTEMPT_TIMEOUT_MS = 40_000;

// ---------------------------------------------------------------------------
// System prompt lives in lib/ai/prompts/analyze-ats.ts (audited 2026-10).
// ---------------------------------------------------------------------------

export async function POST(req: NextRequest) {
  try {
    // The AI layer is best-effort: when the provider is not configured the
    // route still serves the deterministic report (aiUnavailable: true)
    // instead of failing the whole request. ATS_RULES.md "API contract".
    const baseURL = process.env.AI_PROVIDER_BASE_URL;
    const apiKey = process.env.AI_PROVIDER_API_KEY;
    const model = process.env.AI_PROVIDER_MODEL;

    const limit = rateLimit(
      `analyze-ats:${clientKey(req.headers)}`,
      RATE_LIMIT_MAX,
      RATE_LIMIT_WINDOW_MS
    );
    if (!limit.ok) {
      return NextResponse.json(
        { error: `Too many analyses from this connection. Try again in ${Math.ceil(limit.retryAfter / 60)} minute(s).` },
        { status: 429, headers: { "Retry-After": String(limit.retryAfter) } }
      );
    }

    if (isDeclaredBodyTooLarge(req.headers, MAX_UPLOAD_BODY_BYTES)) {
      return NextResponse.json(
        { error: "File is too large. Maximum size is 5 MB." },
        { status: 413 }
      );
    }

    let formData: FormData;
    try {
      formData = await readFormDataLimited(req, MAX_UPLOAD_BODY_BYTES);
    } catch (err) {
      if (err instanceof BodyTooLargeError) {
        return NextResponse.json(
          { error: "File is too large. Maximum size is 5 MB." },
          { status: 413 }
        );
      }
      throw err;
    }
    const pdfFile = formData.get("pdf");
    const rawJobDescription = formData.get("jobDescription");

    // Strict on purpose: a mistyped mode value must not fall through to the AI provider.
    const modes = formData.getAll("mode");
    if (modes.length > 1 || (modes.length === 1 && modes[0] !== "rules")) {
      return NextResponse.json({ error: "Invalid analysis mode." }, { status: 400 });
    }
    const rulesOnly = modes.length === 1;

    if (!(pdfFile instanceof File)) {
      return NextResponse.json({ error: "Missing PDF file." }, { status: 400 });
    }

    if (pdfFile.type !== "application/pdf" && !pdfFile.name.toLowerCase().endsWith(".pdf")) {
      return NextResponse.json(
        { error: "Invalid file type. Please upload a PDF file." },
        { status: 400 }
      );
    }

    if (pdfFile.size > MAX_PDF_BYTES) {
      return NextResponse.json(
        { error: "File is too large. Maximum size is 5 MB." },
        { status: 413 }
      );
    }

    const jobDescription =
      typeof rawJobDescription === "string" ? rawJobDescription.trim().slice(0, MAX_JD_CHARS) : "";

    // Convert file to Buffer
    const arrayBuffer = await pdfFile.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    let parsedText = "";
    try {
      const parser = new PDFParse({ data: buffer });
      try {
        const pdfData = await parser.getText();
        parsedText = pdfData.text?.trim() || "";
      } finally {
        // Release the underlying pdf.js document and worker resources.
        await parser.destroy();
      }
    } catch (err) {
      console.error("[ATS Score] PDF Parse Error:", safeErrorMetadata(err));
      return NextResponse.json({ error: "Could not parse text from the uploaded PDF." }, { status: 400 });
    }

    if (!parsedText || parsedText.trim() === "") {
      return NextResponse.json({ error: "The PDF appears to be empty or contains only images (no text)." }, { status: 400 });
    }

    // ── Deterministic checks (no AI, run before LLM) ─────────────────
    // Run on the full text: the rules are cheap and more accurate with everything.
    const { checks: deterministicChecks, lintScore } = runAllChecks(parsedText, pdfFile.name);
    incrementCounter("ats_lint_checks").catch(() => { });

    // Returns before keyword extraction and evaluation, the two provider calls.
    if (rulesOnly) {
      return NextResponse.json({ aiRequested: false, deterministicChecks, lintScore });
    }

    // Only the prompt payload is truncated, to bound token cost.
    const promptText = parsedText.slice(0, MAX_TEXT_CHARS);
    const wasTruncated = parsedText.length > MAX_TEXT_CHARS;

    // ── Keyword gap analysis (when JD provided) ───────────────────────
    let gapReport = undefined;
    if (jobDescription !== "") {
      try {
        const keywords = await extractKeywords(jobDescription);
        gapReport = computeGapReport(keywords, parsedText);
        incrementCounter("jd_analyze").catch(() => {});
      } catch (err) {
        // Fail open — don't break ATS test if keyword engine fails
        console.error("[ATS Score] Keyword gap analysis failed (non-fatal):", safeErrorMetadata(err));
      }
    }

    let userPrompt = `Here is the extracted text from the user's PDF resume:\n\n<resume_text>\n${promptText}\n</resume_text>\n`;
    if (wasTruncated) {
      userPrompt += `\n(The text above was truncated for length; judge only what you can see.)\n`;
    }
    userPrompt += `\nPlease act as an ATS parser and evaluate it based on the system instructions.\n`;

    if (jobDescription !== "") {
      userPrompt += `\nHere is the target Job Description:\n<job_description>\n${jobDescription}\n</job_description>\n`;
      userPrompt += `Please deeply analyze the "Keyword Match" against this job description.\n`;

      // Ground the model on the deterministic scan so the two keyword numbers
      // shown side by side in the UI cannot contradict each other.
      if (gapReport) {
        const missing = gapReport.missing.map(k => k.keyword).slice(0, 20);
        userPrompt += `\nA deterministic keyword scan already ran on this CV. Treat it as ground truth and do not contradict it:\n`;
        userPrompt += gapReport.keywordScore !== null
          ? `- Must-have keywords present: ${gapReport.presentMustHave} of ${gapReport.totalMustHave} (${gapReport.keywordScore}%).\n`
          : `- The posting lists no must-have keywords.\n`;
        userPrompt += `- Keywords found in the CV: ${gapReport.present.map(k => k.keyword).slice(0, 20).join(", ") || "none"}.\n`;
        userPrompt += `- Keywords missing from the CV: ${missing.join(", ") || "none"}.\n`;
        if (gapReport.keywordScore !== null) {
          userPrompt += `Use ${gapReport.keywordScore} as the keywordMatch component score.\n`;
        }
      }
    } else {
      userPrompt += `\nNo specific Job Description provided. Provide general best practices for their likely field.\n`;
    }

    // ── AI evaluation (best effort) ────────────────────────────────────
    // A model failure — or a missing provider config — must not throw away
    // the deterministic report the user is already entitled to, so it
    // degrades instead of returning an error.
    let evaluation: AiEvaluation | null = null;
    if (baseURL && apiKey && model) {
      // The second attempt replaces the SDK's own retries, so the total wait stays bounded.
      const client = new OpenAI({ apiKey, baseURL, maxRetries: 0, timeout: AI_ATTEMPT_TIMEOUT_MS });
      // Reasoning gives slightly better advice here but can use up the whole
      // budget, so an unusable answer gets one more attempt without it.
      for (const attemptParams of [{}, noReasoningParams(baseURL, model)]) {
        try {
          const completion = await client.chat.completions.create({
            model,
            max_tokens: 8000, // reasoning tokens count against this budget
            temperature: 0.2, // low temperature for strict, analytical response
            ...attemptParams,
            messages: [
              { role: "system", content: ANALYZE_ATS_SYSTEM_PROMPT },
              { role: "user", content: userPrompt }
            ],
          });

          const choice = completion.choices[0];
          const rawContent = choice?.message?.content ?? "{}";
          evaluation = evaluationFromCompletion(rawContent);
          if (evaluation) break;
          // Content-free on purpose: the raw completion can echo the CV.
          console.error("[ATS Score] AI response did not contain a usable score:", {
            contentChars: rawContent.length,
            finishReason: choice?.finish_reason ?? null,
            completionTokens: completion.usage?.completion_tokens ?? null,
            reasoningTokens: completion.usage?.completion_tokens_details?.reasoning_tokens ?? null,
          });
        } catch (err) {
          console.error("[ATS Score] AI evaluation failed (non-fatal):", safeErrorMetadata(err));
        }
      }
    } else {
      console.warn("[ATS Score] AI provider not configured — serving deterministic report only.");
    }

    // Fire-and-forget: a stats failure must not discard a completed analysis.
    incrementCounter("ats_tests").catch(() => { });

    // Ground-truth enforcement (ATS_RULES.md "API contract"): when the
    // deterministic scan produced a concrete keyword score, the AI's
    // keywordMatch is overwritten with it so the two numbers shown side by
    // side cannot contradict each other. A null score (posting lists no
    // must-have skills) leaves the AI's value untouched.
    if (evaluation && gapReport && gapReport.keywordScore !== null) {
      evaluation.componentScores.keywordMatch = gapReport.keywordScore;
    }

    return NextResponse.json({
      ...(evaluation ?? {}),
      aiUnavailable: evaluation === null,
      deterministicChecks,
      lintScore,
      gapReport,
      textTruncated: wasTruncated,
    });
  } catch (error) {
    console.error("[ATS Score API] Error:", safeErrorMetadata(error));
    return NextResponse.json(
      { error: "Something went wrong while analyzing the ATS score. Please try again." },
      { status: 500 }
    );
  }
}
