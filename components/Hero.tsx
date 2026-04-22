'use client';

interface HeroProps {
  onStart: () => void;
}

export function Hero({ onStart }: HeroProps) {
  return (
    <section className="flex flex-col items-center justify-center text-center px-4 py-16 gap-6">
      <div className="relative inline-block">
        <span className="absolute inset-0 bg-[#e84c1e]" style={{ transform: 'skewX(-2deg)' }} />
        <h1 className="relative text-4xl sm:text-5xl font-black text-white px-5 py-2 tracking-tight leading-tight">
          Divide la cuenta
        </h1>
      </div>

      <p className="text-lg sm:text-xl text-gray-600 dark:text-gray-300 max-w-sm font-medium">
        La forma más rápida y justa de dividir la cuenta
      </p>

      <button
        onClick={onStart}
        className="mt-2 bg-[#e84c1e] hover:bg-[#d04018] active:bg-[#b83510] text-white font-bold text-lg px-10 py-4 rounded-2xl shadow-lg transition-colors"
      >
        Empezar a dividir
      </button>
    </section>
  );
}
