import WordQubeGame from "@/components/word-qube/WordQubeGame";

export default function WordQubePage() {
  return (
    <main className="relative min-h-screen overflow-hidden text-slate-100">
      <div className="tech-grid pointer-events-none absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto flex min-h-screen w-full max-w-2xl flex-col items-center justify-center px-3 py-3 sm:px-4 sm:py-6">
        <p className="mb-2 text-xs uppercase tracking-[0.25em] text-slate-500">
          McBride Tech Learning Lab · Prototype
        </p>
        <WordQubeGame />
      </div>
    </main>
  );
}
