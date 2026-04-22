'use client';

import { Share } from 'lucide-react';
import { useState } from 'react';
import type { TicketItem, RoundingMode } from '@/lib/types';

interface SplitEqualProps {
  items: TicketItem[];
}

function applyRounding(n: number, mode: RoundingMode): number {
  if (mode === 'arriba') return Math.ceil(n * 100) / 100;
  if (mode === 'abajo') return Math.floor(n * 100) / 100;
  if (mode === 'cercano') return Math.round(n * 100) / 100;
  return parseFloat(n.toFixed(2));
}

function fmt(n: number) { return n.toFixed(2).replace('.', ','); }

export function SplitEqual({ items }: SplitEqualProps) {
  const [numPersonas, setNumPersonas] = useState(2);
  const [propinaPct, setPropinaPct] = useState(0);
  const [incluirIVA, setIncluirIVA] = useState(false);
  const [tasaIVA, setTasaIVA] = useState(10);
  const [redondeo, setRedondeo] = useState<RoundingMode>('ninguno');

  const subtotal = items.reduce((s, it) => s + it.totalLinea, 0);
  const conIVA = incluirIVA ? subtotal * (1 + tasaIVA / 100) : subtotal;
  const conPropina = conIVA * (1 + propinaPct / 100);
  const porPersona = applyRounding(conPropina / numPersonas, redondeo);

  function shareWhatsApp() {
    const lines = items.map(it => `  • ${it.descripcion}: ${fmt(it.totalLinea)} €`).join('\n');
    const msg = [
      '🍽 *Divide la cuenta*',
      '',
      '*Ítems:*',
      lines,
      '',
      `Subtotal: ${fmt(subtotal)} €`,
      incluirIVA ? `IVA (${tasaIVA}%): ${fmt(conIVA - subtotal)} €` : '',
      propinaPct > 0 ? `Propina (${propinaPct}%): ${fmt(conPropina - conIVA)} €` : '',
      `*Total: ${fmt(conPropina)} €*`,
      `*Cada uno paga: ${fmt(porPersona)} €* (${numPersonas} personas)`,
    ].filter(Boolean).join('\n');
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  }

  return (
    <div className="w-full max-w-md mx-auto px-4 flex flex-col gap-5">
      <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Dividir a partes iguales</h2>

      {/* Personas */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700">
        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">Número de personas</label>
        <div className="flex items-center gap-4">
          <button
            onClick={() => setNumPersonas(p => Math.max(2, p - 1))}
            className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 text-xl font-bold flex items-center justify-center"
          >-</button>
          <span className="text-3xl font-black text-[#e84c1e] w-10 text-center">{numPersonas}</span>
          <button
            onClick={() => setNumPersonas(p => p + 1)}
            className="w-10 h-10 rounded-full bg-gray-100 dark:bg-gray-700 text-xl font-bold flex items-center justify-center"
          >+</button>
        </div>
      </div>

      {/* Propina */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col gap-3">
        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Propina: {propinaPct}%</label>
        <div className="flex gap-2 flex-wrap">
          {[0, 5, 10, 15, 20].map(pct => (
            <button
              key={pct}
              onClick={() => setPropinaPct(pct)}
              className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                propinaPct === pct
                  ? 'bg-[#e84c1e] text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
              }`}
            >{pct}%</button>
          ))}
          <input
            type="number"
            min={0}
            max={100}
            value={propinaPct}
            onChange={e => setPropinaPct(Math.min(100, Math.max(0, Number(e.target.value))))}
            className="w-16 px-2 py-1.5 rounded-full text-sm text-center border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 outline-none"
            placeholder="Otro"
          />
        </div>
      </div>

      {/* IVA */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Añadir IVA</label>
          <button
            onClick={() => setIncluirIVA(v => !v)}
            className={`w-12 h-6 rounded-full transition-colors relative ${incluirIVA ? 'bg-[#e84c1e]' : 'bg-gray-200 dark:bg-gray-600'}`}
          >
            <span className={`absolute top-0.5 w-5 h-5 bg-white rounded-full shadow transition-transform ${incluirIVA ? 'translate-x-6' : 'translate-x-0.5'}`} />
          </button>
        </div>
        {incluirIVA && (
          <div className="flex gap-2 flex-wrap">
            {[4, 10, 21].map(pct => (
              <button
                key={pct}
                onClick={() => setTasaIVA(pct)}
                className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                  tasaIVA === pct
                    ? 'bg-blue-500 text-white'
                    : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
                }`}
              >{pct}%</button>
            ))}
            <input
              type="number"
              min={0}
              max={100}
              value={tasaIVA}
              onChange={e => setTasaIVA(Number(e.target.value))}
              className="w-16 px-2 py-1.5 rounded-full text-sm text-center border border-gray-200 dark:border-gray-600 bg-white dark:bg-gray-700 text-gray-800 dark:text-gray-100 outline-none"
            />
          </div>
        )}
      </div>

      {/* Redondeo */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700">
        <label className="block text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">Redondeo</label>
        <div className="grid grid-cols-2 gap-2">
          {([['ninguno', 'Sin redondeo'], ['arriba', 'Siempre arriba'], ['abajo', 'Siempre abajo'], ['cercano', 'Al más cercano']] as [RoundingMode, string][]).map(([v, label]) => (
            <button
              key={v}
              onClick={() => setRedondeo(v)}
              className={`py-2 rounded-xl text-sm font-medium transition-colors ${
                redondeo === v
                  ? 'bg-[#e84c1e] text-white'
                  : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
              }`}
            >{label}</button>
          ))}
        </div>
      </div>

      {/* Result */}
      <div className="bg-[#e84c1e] rounded-2xl p-5 text-white shadow-lg">
        <p className="text-sm opacity-80 mb-1">Cada persona paga</p>
        <p className="text-5xl font-black">{fmt(porPersona)} €</p>
        <div className="mt-3 pt-3 border-t border-white/20 grid grid-cols-2 gap-1 text-xs opacity-80">
          <span>Subtotal: {fmt(subtotal)} €</span>
          {incluirIVA && <span>+ IVA {tasaIVA}%: {fmt(conIVA - subtotal)} €</span>}
          {propinaPct > 0 && <span>+ Propina {propinaPct}%: {fmt(conPropina - conIVA)} €</span>}
          <span>Total: {fmt(conPropina)} €</span>
        </div>
      </div>

      {/* Share */}
      <button
        onClick={shareWhatsApp}
        className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-2xl shadow-md transition-colors"
      >
        <Share size={18} />
        Compartir por WhatsApp
      </button>
    </div>
  );
}
