import type { Status } from "@/lib/types";

const statusDot: Record<Status, string> = {
  idle: "bg-slate",
  analyzing: "bg-brass animate-pulse motion-reduce:animate-none",
  complete: "bg-brass",
  error: "bg-brass",
};

export default function Header({ status = "idle" }: { status?: Status }) {
  return (
    <header className="border-b border-paper/10">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-6 py-5 sm:px-8">
        <div className="flex items-baseline gap-3">
          <span className="font-mono text-sm text-brass">[ATS]</span>
          <span className="text-base font-semibold text-paper sm:text-lg">
            Resume Builder
          </span>
        </div>
        <div className="flex items-center gap-2 font-mono text-xs uppercase tracking-widest2 text-slate">
          <span className={`inline-block h-1.5 w-1.5 rounded-full ${statusDot[status]}`} />
          status: {status}
        </div>
      </div>
    </header>
  );
}
