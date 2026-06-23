"use client";

type InputPanelProps = {
  id: string;
  label: string;
  placeholder: string;
  value: string;
  onChange: (value: string) => void;
};

function countWords(text: string) {
  const trimmed = text.trim();
  return trimmed.length === 0 ? 0 : trimmed.split(/\s+/).length;
}

export default function InputPanel({ id, label, placeholder, value, onChange }: InputPanelProps) {
  const wordCount = countWords(value);

  return (
    <div className="flex flex-col rounded-sm bg-paper">
      <div className="flex items-center justify-between border-b border-ink/10 px-4 py-3">
        <label htmlFor={id} className="font-mono text-xs uppercase tracking-widest2 text-slate">
          {label}
        </label>
        <span className="font-mono text-xs tabular-nums text-slate">
          {wordCount} {wordCount === 1 ? "word" : "words"}
        </span>
      </div>
      <textarea
        id={id}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        spellCheck={false}
        className="min-h-[320px] w-full flex-1 resize-none bg-transparent p-4 font-sans text-sm leading-relaxed text-ink placeholder:text-slate/60 focus:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-brass"
      />
    </div>
  );
}
