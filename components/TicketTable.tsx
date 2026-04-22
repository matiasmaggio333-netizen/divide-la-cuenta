'use client';

import { Plus, Trash } from 'lucide-react';
import type { TicketItem } from '@/lib/types';

interface TicketTableProps {
  items: TicketItem[];
  totalDetectado: number | null;
  onChange: (items: TicketItem[]) => void;
  onContinue: () => void;
}

let _counter = 0;
function newItem(): TicketItem {
  return {
    id: `item-new-${Date.now()}-${++_counter}`,
    cantidad: 1,
    descripcion: '',
    precioUnitario: 0,
    totalLinea: 0,
  };
}

function fmt(n: number) {
  return n.toFixed(2).replace('.', ',');
}

export function TicketTable({ items, totalDetectado, onChange, onContinue }: TicketTableProps) {
  function update(id: string, field: keyof TicketItem, raw: string) {
    const next = items.map(it => {
      if (it.id !== id) return it;
      if (field === 'descripcion') return { ...it, descripcion: raw };
      const n = parseFloat(raw.replace(',', '.')) || 0;
      if (field === 'cantidad') {
        return { ...it, cantidad: n, totalLinea: parseFloat((n * it.precioUnitario).toFixed(2)) };
      }
      if (field === 'precioUnitario') {
        return { ...it, precioUnitario: n, totalLinea: parseFloat((it.cantidad * n).toFixed(2)) };
      }
      if (field === 'totalLinea') {
        return { ...it, totalLinea: n, precioUnitario: it.cantidad > 0 ? parseFloat((n / it.cantidad).toFixed(2)) : 0 };
      }
      return it;
    });
    onChange(next);
  }

  function remove(id: string) {
    onChange(items.filter(it => it.id !== id));
  }

  function add() {
    onChange([...items, newItem()]);
  }

  const subtotal = items.reduce((s, it) => s + it.totalLinea, 0);

  return (
    <div className="w-full max-w-lg mx-auto px-4 flex flex-col gap-4">
      <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Revisa los ítems</h2>

      {items.length === 0 && (
        <p className="text-sm text-gray-500 dark:text-gray-400 italic">
          No se detectaron ítems. Añádelos manualmente.
        </p>
      )}

      <div className="flex flex-col gap-2">
        {/* Header */}
        {items.length > 0 && (
          <div className="grid grid-cols-[2fr_1fr_1fr_auto] gap-1 text-xs font-semibold text-gray-500 dark:text-gray-400 px-1">
            <span>Descripción</span>
            <span className="text-center">Cant.</span>
            <span className="text-right">Total</span>
            <span />
          </div>
        )}

        {items.map(it => (
          <div key={it.id} className="grid grid-cols-[2fr_1fr_1fr_auto] gap-1 items-center bg-white dark:bg-gray-800 rounded-xl px-2 py-2 shadow-sm border border-gray-100 dark:border-gray-700">
            <input
              value={it.descripcion}
              onChange={e => update(it.id, 'descripcion', e.target.value)}
              placeholder="Descripción"
              className="text-sm bg-transparent outline-none text-gray-800 dark:text-gray-100 placeholder-gray-400 w-full"
            />
            <input
              type="number"
              value={it.cantidad}
              min={1}
              onChange={e => update(it.id, 'cantidad', e.target.value)}
              className="text-sm text-center bg-gray-50 dark:bg-gray-700 rounded-lg px-1 py-1 outline-none text-gray-800 dark:text-gray-100 w-full"
            />
            <input
              type="number"
              value={it.totalLinea}
              step={0.01}
              min={0}
              onChange={e => update(it.id, 'totalLinea', e.target.value)}
              className="text-sm text-right bg-gray-50 dark:bg-gray-700 rounded-lg px-1 py-1 outline-none text-gray-800 dark:text-gray-100 w-full"
            />
            <button onClick={() => remove(it.id)} className="text-red-400 hover:text-red-600 pl-1">
              <Trash size={16} />
            </button>
          </div>
        ))}
      </div>

      <button
        onClick={add}
        className="flex items-center gap-2 text-sm text-[#e84c1e] font-semibold self-start"
      >
        <Plus size={16} />
        Añadir ítem
      </button>

      {/* Totals */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 flex flex-col gap-1 shadow-sm border border-gray-100 dark:border-gray-700">
        <div className="flex justify-between text-sm text-gray-600 dark:text-gray-300">
          <span>Subtotal calculado</span>
          <span className="font-semibold">{fmt(subtotal)} €</span>
        </div>
        {totalDetectado !== null && (
          <div className="flex justify-between text-sm text-gray-500 dark:text-gray-400">
            <span>Total detectado en ticket</span>
            <span>{fmt(totalDetectado)} €</span>
          </div>
        )}
        {totalDetectado !== null && Math.abs(totalDetectado - subtotal) > 0.05 && (
          <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
            ⚠ Diferencia de {fmt(Math.abs(totalDetectado - subtotal))} € — revisa los ítems
          </p>
        )}
      </div>

      <button
        onClick={onContinue}
        disabled={items.length === 0}
        className="w-full bg-[#e84c1e] hover:bg-[#d04018] active:bg-[#b83510] text-white font-bold py-4 rounded-2xl shadow-md transition-colors disabled:opacity-50"
      >
        Continuar con el reparto
      </button>
    </div>
  );
}
