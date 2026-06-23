"use client";

import { useState } from "react";
import MatchScoreGauge from "./MatchScoreGauge";
import type { Status, TailorResult } from "@/lib/types";

type ResultsPanelProps = {
  status: Status;
  result: TailorResult | null;
  error: string | null;
};

function buildFilename(name: string): string {
  const base = name.trim().replace(/[^a-zA-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return `${base.length > 0 ? base : "resume"}.pdf`;
}

export default function ResultsPanel({ status, result, error }: ResultsPanelProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloadError, setDownloadError] = useState<string | null>(null);

  async function handleDownload() {
    if (!result || downloading) return;
    setDownloading(true);
    setDownloadError(null);

    try {
      const [{ pdf }, { default: ResumeDocument }] = await Promise.all([
        import("@react-pdf/renderer"),
        import("@/app/components/ResumeDocument"),
      ]);

      const blob = await pdf(<ResumeDocument result={result} />).toBlob();
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = buildFilename(result.name);
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
      URL.revokeObjectURL(url);
    } catch {
      setDownloadError("Could not generate the PDF. Please try again.");
    } finally {
      setDownloading(false);
    }
  }

  return (
    <div className="rounded-sm bg-paper">
      <div className="border-b border-ink/10">
        <div className="flex items-center justify-between px-4 py-3">
          <span className="font-mono text-xs uppercase tracking-widest2 text-slate">
            analysis
          </span>
          <span className="font-mono text-xs uppercase tracking-widest2 text-slate">
            {status}
          </span>
        </div>

        {status === "complete" && result && (
          <div className="flex justify-end px-4 pb-3">
            <button
              type="button"
              onClick={handleDownload}
              disabled={downloading}
              className="whitespace-nowrap rounded-sm bg-brass px-3 py-1.5 font-mono text-xs uppercase tracking-widest2 text-ink transition-colors hover:bg-brass-light disabled:cursor-not-allowed disabled:bg-brass/30 disabled:text-ink/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-2 focus-visible:ring-offset-paper"
            >
              {downloading ? "Generating..." : "Download PDF"}
            </button>
          </div>
        )}
      </div>

      {downloadError && (
        <p className="border-b border-ink/10 px-4 py-2 text-xs text-slate">
          {downloadError}
        </p>
      )}

      <div className="grid gap-8 p-8 sm:grid-cols-[auto_1fr] sm:items-start">
        <MatchScoreGauge score={result?.matchScore ?? null} analyzing={status === "analyzing"} />

        <div className="flex flex-col gap-2">
          {status === "idle" && (
            <>
              <p className="text-sm text-ink">No analysis yet.</p>
              <p className="text-sm leading-relaxed text-slate">
                Paste a job description and your resume above, then run the analysis to
                see your match score and a tailored, ATS-safe one-page resume here.
              </p>
            </>
          )}

          {status === "analyzing" && (
            <p className="font-mono text-sm uppercase tracking-widest2 text-brass">
              analyzing
              <span className="animate-pulse motion-reduce:animate-none">...</span>
            </p>
          )}

          {status === "error" && (
            <>
              <p className="text-sm text-ink">Analysis failed.</p>
              <p className="text-sm leading-relaxed text-slate">
                {error ?? "Something went wrong. Please try again."}
              </p>
            </>
          )}

          {status === "complete" && result && (
            <p className="text-sm leading-relaxed text-ink">{result.summary}</p>
          )}
        </div>
      </div>

      {status === "complete" && result && (
        <div className="flex flex-col gap-6 border-t border-ink/10 px-8 py-6">
          <section>
            <h3 className="mb-2 font-mono text-xs uppercase tracking-widest2 text-slate">
              skills
            </h3>
            <div className="flex flex-wrap gap-2">
              {result.skills.map((skill) => (
                <span
                  key={skill}
                  className="rounded-sm bg-ink/5 px-2 py-1 font-mono text-xs text-ink"
                >
                  {skill}
                </span>
              ))}
            </div>
          </section>

          <section className="flex flex-col gap-4">
            <h3 className="font-mono text-xs uppercase tracking-widest2 text-slate">
              experience
            </h3>
            {result.experience.map((role, i) => (
              <div key={i} className="flex flex-col gap-1">
                <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-sm font-semibold text-ink">
                    {role.title} &middot; {role.company}
                  </span>
                  <span className="font-mono text-xs text-slate">{role.dates}</span>
                </div>
                <ul className="list-disc pl-5 text-sm leading-relaxed text-ink/90">
                  {role.bullets.map((bullet, j) => (
                    <li key={j}>{bullet}</li>
                  ))}
                </ul>
              </div>
            ))}
          </section>

          {result.education.length > 0 && (
            <section className="flex flex-col gap-1">
              <h3 className="mb-1 font-mono text-xs uppercase tracking-widest2 text-slate">
                education
              </h3>
              {result.education.map((edu, i) => (
                <div key={i} className="flex flex-wrap items-baseline justify-between gap-x-3">
                  <span className="text-sm text-ink">
                    {edu.degree} &middot; {edu.school}
                  </span>
                  <span className="font-mono text-xs text-slate">{edu.dates}</span>
                </div>
              ))}
            </section>
          )}

          {result.certifications.length > 0 && (
            <section>
              <h3 className="mb-2 font-mono text-xs uppercase tracking-widest2 text-slate">
                certifications
              </h3>
              <div className="flex flex-wrap gap-2">
                {result.certifications.map((cert) => (
                  <span
                    key={cert}
                    className="rounded-sm bg-ink/5 px-2 py-1 font-mono text-xs text-ink"
                  >
                    {cert}
                  </span>
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
}
