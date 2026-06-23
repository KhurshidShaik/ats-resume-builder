"use client";

import { useState } from "react";
import Header from "@/components/Header";
import InputPanel from "@/components/InputPanel";
import ResultsPanel from "@/components/ResultsPanel";
import type { Status, TailorResult } from "@/lib/types";

export default function Home() {
  const [jobDescription, setJobDescription] = useState("");
  const [resume, setResume] = useState("");
  const [status, setStatus] = useState<Status>("idle");
  const [result, setResult] = useState<TailorResult | null>(null);
  const [error, setError] = useState<string | null>(null);

  const canSubmit = jobDescription.trim().length > 0 && resume.trim().length > 0 && status !== "analyzing";

  async function handleSubmit() {
    if (!canSubmit) return;
    setStatus("analyzing");
    setResult(null);
    setError(null);

    try {
      const res = await fetch("/api/tailor", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ jobDescription, resumeText: resume }),
      });

      const data = await res.json();

      if (!res.ok) {
        setError(typeof data?.error === "string" ? data.error : "Analysis failed. Please try again.");
        setStatus("error");
        return;
      }

      setResult(data as TailorResult);
      setStatus("complete");
    } catch {
      setError("Could not reach the server. Please try again.");
      setStatus("error");
    }
  }

  return (
    <div className="min-h-screen bg-ink">
      <Header status={status} />

      <main className="mx-auto flex max-w-6xl flex-col gap-6 px-6 py-10 sm:px-8">
        <div className="grid gap-6 sm:grid-cols-2">
          <InputPanel
            id="job-description"
            label="Job Description"
            placeholder="Paste the job description here..."
            value={jobDescription}
            onChange={setJobDescription}
          />
          <InputPanel
            id="resume"
            label="Resume"
            placeholder="Paste your resume here..."
            value={resume}
            onChange={setResume}
          />
        </div>

        <div className="flex justify-center">
          <button
            type="button"
            onClick={handleSubmit}
            disabled={!canSubmit}
            className="rounded-sm bg-brass px-8 py-3 font-mono text-xs uppercase tracking-widest2 text-ink transition-colors hover:bg-brass-light disabled:cursor-not-allowed disabled:bg-brass/30 disabled:text-ink/40 focus:outline-none focus-visible:ring-2 focus-visible:ring-brass focus-visible:ring-offset-2 focus-visible:ring-offset-ink"
          >
            {status === "analyzing" ? "Analyzing..." : "Analyze Match"}
          </button>
        </div>

        <ResultsPanel status={status} result={result} error={error} />
      </main>
    </div>
  );
}
