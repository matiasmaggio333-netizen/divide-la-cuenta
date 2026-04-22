'use client';

import { useEffect, useState } from 'react';
import { Sun, Moon, Users, User } from 'lucide-react';
import { useTheme } from './ThemeProvider';
import { Hero } from './Hero';
import { UploadSection } from './UploadSection';
import { TicketTable } from './TicketTable';
import { SplitEqual } from './SplitEqual';
import { SplitByPerson } from './SplitByPerson';
import { getOrCreateSessionId, saveHistory } from '@/lib/session';
import type { AppStep, SplitMode, TicketItem, HistoryEntry } from '@/lib/types';

function TopBar() {
  const { theme, toggle } = useTheme();
  return (
    <header className="flex items-center justify-between px-4 py-3 bg-white dark:bg-gray-900 border-b border-gray-100 dark:border-gray-800 sticky top-0 z-40">
      <span className="font-black text-[#e84c1e] text-lg tracking-tight">÷ cuenta</span>
      <button
        onClick={toggle}
        className="flex items-center gap-2 text-sm font-medium text-gray-600 dark:text-gray-300 bg-gray-100 dark:bg-gray-800 px-3 py-1.5 rounded-full"
      >
        {theme === 'dark' ? <Sun size={15} /> : <Moon size={15} />}
        {theme === 'dark' ? 'Modo día' : 'Modo noche'}
      </button>
    </header>
  );
}

function StepIndicator({ step }: { step: AppStep }) {
  const steps: { key: AppStep; label: string }[] = [
    { key: 'home', label: 'Inicio' },
    { key: 'table', label: 'Ticket' },
    { key: 'split', label: 'Reparto' },
  ];
  const idx = steps.findIndex(s => s.key === step);
  return (
    <div className="flex items-center justify-center gap-2 py-3">
      {steps.map((s, i) => (
        <div key={s.key} className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full transition-colors ${i <= idx ? 'bg-[#e84c1e]' : 'bg-gray-200 dark:bg-gray-700'}`} />
          {i < steps.length - 1 && (
            <div className={`w-8 h-0.5 transition-colors ${i < idx ? 'bg-[#e84c1e]' : 'bg-gray-200 dark:bg-gray-700'}`} />
          )}
        </div>
      ))}
    </div>
  );
}

export function MainApp() {
  const [step, setStep] = useState<AppStep>('home');
  const [items, setItems] = useState<TicketItem[]>([]);
  const [totalDetectado, setTotalDetectado] = useState<number | null>(null);
  const [splitMode, setSplitMode] = useState<SplitMode>('equal');
  const [mesaId, setMesaId] = useState<string>('general');

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const mesa = params.get('mesa') ?? 'general';
    setMesaId(mesa);
    getOrCreateSessionId(mesa);
  }, []);

  function handleItemsParsed(parsed: TicketItem[], total: number | null) {
    setItems(parsed);
    setTotalDetectado(total);
    setStep('table');
  }

  function handleContinueToSplit() {
    setStep('split');
  }

  function handleSaveHistory() {
    const entry: HistoryEntry = {
      id: `${mesaId}-${Date.now()}`,
      mesaId,
      timestamp: Date.now(),
      items,
      totalDetectado,
      splitMode,
    };
    saveHistory(entry);
  }

  // Save to history when reaching split step
  useEffect(() => {
    if (step === 'split' && items.length > 0) {
      handleSaveHistory();
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [step]);

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-950 flex flex-col">
      <TopBar />

      {step !== 'home' && <StepIndicator step={step} />}

      <main className="flex-1 py-6 pb-12">
        {step === 'home' && (
          <div className="flex flex-col">
            <Hero onStart={() => setStep('upload' as AppStep)} />
            {mesaId !== 'general' && (
              <p className="text-center text-xs text-gray-400 dark:text-gray-600 mt-2">Mesa: {mesaId}</p>
            )}
          </div>
        )}

        {(step as string) === 'upload' && (
          <UploadSection onItemsParsed={handleItemsParsed} />
        )}

        {step === 'table' && (
          <TicketTable
            items={items}
            totalDetectado={totalDetectado}
            onChange={setItems}
            onContinue={handleContinueToSplit}
          />
        )}

        {step === 'split' && (
          <div className="flex flex-col gap-6 w-full max-w-lg mx-auto px-4">
            {/* Mode selector */}
            <div className="flex gap-2 bg-gray-100 dark:bg-gray-800 rounded-2xl p-1">
              <button
                onClick={() => setSplitMode('equal')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-colors ${
                  splitMode === 'equal'
                    ? 'bg-white dark:bg-gray-700 text-[#e84c1e] shadow-sm'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                <Users size={16} />
                A partes iguales
              </button>
              <button
                onClick={() => setSplitMode('byPerson')}
                className={`flex-1 flex items-center justify-center gap-2 py-3 rounded-xl text-sm font-bold transition-colors ${
                  splitMode === 'byPerson'
                    ? 'bg-white dark:bg-gray-700 text-[#e84c1e] shadow-sm'
                    : 'text-gray-500 dark:text-gray-400'
                }`}
              >
                <User size={16} />
                Por consumo
              </button>
            </div>

            {splitMode === 'equal' ? (
              <SplitEqual items={items} />
            ) : (
              <SplitByPerson items={items} />
            )}

            <button
              onClick={() => { setStep('table'); }}
              className="text-sm text-gray-500 dark:text-gray-400 underline underline-offset-2 self-center"
            >
              ← Volver al ticket
            </button>
          </div>
        )}
      </main>

      {/* Back nav (not on home) */}
      {step !== 'home' && (step as string) !== 'upload' && step !== 'split' && (
        <div className="flex justify-start px-4 pb-4">
          <button
            onClick={() => setStep(step === 'table' ? ('upload' as AppStep) : 'home')}
            className="text-sm text-gray-500 dark:text-gray-400 underline underline-offset-2"
          >
            ← Volver
          </button>
        </div>
      )}
    </div>
  );
}
