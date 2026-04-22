'use client';

import { useState } from 'react';
import { Plus, Trash, Share, Users } from 'lucide-react';
import type { TicketItem, Person, ItemAssignment } from '@/lib/types';

interface SplitByPersonProps {
  items: TicketItem[];
}

function fmt(n: number) { return n.toFixed(2).replace('.', ','); }
function genId() { return `p-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`; }

export function SplitByPerson({ items }: SplitByPersonProps) {
  const [personas, setPersonas] = useState<Person[]>([
    { id: genId(), nombre: 'Persona 1' },
    { id: genId(), nombre: 'Persona 2' },
  ]);
  const [assignments, setAssignments] = useState<ItemAssignment[]>([]);
  const [propinaPct, setPropinaPct] = useState(0);
  const [showConfirm, setShowConfirm] = useState(false);
  const [result, setResult] = useState<{ person: Person; total: number }[] | null>(null);

  function addPersona() {
    const n = personas.length + 1;
    setPersonas(prev => [...prev, { id: genId(), nombre: `Persona ${n}` }]);
  }

  function removePersona(id: string) {
    setPersonas(prev => prev.filter(p => p.id !== id));
    setAssignments(prev => prev.filter(a => a.personId !== id));
  }

  function renamePersona(id: string, nombre: string) {
    setPersonas(prev => prev.map(p => p.id === id ? { ...p, nombre } : p));
  }

  function getAssigned(itemId: string, personId: string): number {
    return assignments.find(a => a.itemId === itemId && a.personId === personId)?.cantidad ?? 0;
  }

  function totalAssigned(itemId: string): number {
    return assignments.filter(a => a.itemId === itemId).reduce((s, a) => s + a.cantidad, 0);
  }

  function setAssignment(personId: string, itemId: string, cantidad: number) {
    const item = items.find(it => it.id === itemId)!;
    const alreadyOthers = assignments
      .filter(a => a.itemId === itemId && a.personId !== personId)
      .reduce((s, a) => s + a.cantidad, 0);
    const maxForPerson = Math.max(0, item.cantidad - alreadyOthers);
    const clamped = Math.min(Math.max(0, cantidad), maxForPerson);
    setAssignments(prev => {
      const filtered = prev.filter(a => !(a.itemId === itemId && a.personId === personId));
      if (clamped > 0) return [...filtered, { personId, itemId, cantidad: clamped }];
      return filtered;
    });
  }

  const pendientes = items.filter(it => totalAssigned(it.id) < it.cantidad);
  const pendienteTotal = pendientes.reduce((s, it) => s + (it.precioUnitario * (it.cantidad - totalAssigned(it.id))), 0);

  function calcPersonTotal(personId: string): number {
    return assignments
      .filter(a => a.personId === personId)
      .reduce((s, a) => {
        const it = items.find(i => i.id === a.itemId);
        return s + (it ? it.precioUnitario * a.cantidad : 0);
      }, 0);
  }

  function handleFinalizar() {
    if (pendientes.length > 0) {
      setShowConfirm(true);
    } else {
      computeResult();
    }
  }

  function computeResult() {
    const totals = personas.map(p => ({
      person: p,
      total: parseFloat((calcPersonTotal(p.id) * (1 + propinaPct / 100)).toFixed(2)),
    }));
    setResult(totals);
    setShowConfirm(false);
  }

  function shareWhatsApp() {
    if (!result) return;
    const lines = result.map(r => `  • ${r.person.nombre}: ${fmt(r.total)} €`).join('\n');
    const msg = `🍽 *Divide la cuenta*\n\n*Lo que paga cada uno:*\n${lines}${propinaPct > 0 ? `\n_(incluye propina ${propinaPct}%)_` : ''}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, '_blank');
  }

  if (result) {
    return (
      <div className="w-full max-w-md mx-auto px-4 flex flex-col gap-4">
        <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Resultado</h2>
        {result.map(r => (
          <div key={r.person.id} className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <div className="w-9 h-9 rounded-full bg-[#e84c1e]/10 flex items-center justify-center">
                <Users size={18} className="text-[#e84c1e]" />
              </div>
              <span className="font-semibold text-gray-800 dark:text-gray-100">{r.person.nombre}</span>
            </div>
            <span className="text-2xl font-black text-[#e84c1e]">{fmt(r.total)} €</span>
          </div>
        ))}
        <button
          onClick={shareWhatsApp}
          className="flex items-center justify-center gap-2 bg-green-500 hover:bg-green-600 text-white font-bold py-4 rounded-2xl shadow-md transition-colors mt-2"
        >
          <Share size={18} />
          Compartir por WhatsApp
        </button>
        <button onClick={() => setResult(null)} className="text-sm text-gray-500 dark:text-gray-400 underline self-center">
          Volver a editar
        </button>
      </div>
    );
  }

  return (
    <div className="w-full max-w-lg mx-auto px-4 flex flex-col gap-5">
      <h2 className="text-xl font-bold text-gray-800 dark:text-gray-100">Cada uno paga lo que ha consumido</h2>

      {/* Personas */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col gap-3">
        <div className="flex items-center justify-between">
          <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Personas</label>
          <button onClick={addPersona} className="flex items-center gap-1 text-sm text-[#e84c1e] font-semibold">
            <Plus size={14} /> Añadir
          </button>
        </div>
        {personas.map(p => (
          <div key={p.id} className="flex items-center gap-2">
            <input
              value={p.nombre}
              onChange={e => renamePersona(p.id, e.target.value)}
              className="flex-1 bg-gray-50 dark:bg-gray-700 rounded-xl px-3 py-2 text-sm outline-none text-gray-800 dark:text-gray-100 border border-gray-200 dark:border-gray-600"
            />
            {personas.length > 2 && (
              <button onClick={() => removePersona(p.id)} className="text-red-400 hover:text-red-600">
                <Trash size={16} />
              </button>
            )}
          </div>
        ))}
      </div>

      {/* Pending block — always visible */}
      {pendientes.length > 0 && (
        <div className="bg-amber-50 dark:bg-amber-900/30 border border-amber-200 dark:border-amber-700 rounded-2xl p-4">
          <p className="text-sm font-bold text-amber-700 dark:text-amber-300 mb-2">
            Productos pendientes por asignar ({fmt(pendienteTotal)} €)
          </p>
          <ul className="flex flex-col gap-1">
            {pendientes.map(it => {
              const sin = it.cantidad - totalAssigned(it.id);
              return (
                <li key={it.id} className="text-xs text-amber-700 dark:text-amber-300 flex justify-between">
                  <span>{it.descripcion}</span>
                  <span className="font-semibold">{sin}× {fmt(it.precioUnitario)} €</span>
                </li>
              );
            })}
          </ul>
        </div>
      )}

      {/* Item assignment table */}
      <div className="flex flex-col gap-3">
        {items.map(it => (
          <div key={it.id} className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700">
            <div className="flex justify-between items-start mb-3">
              <div>
                <p className="font-semibold text-gray-800 dark:text-gray-100 text-sm">{it.descripcion}</p>
                <p className="text-xs text-gray-500 dark:text-gray-400">
                  {it.cantidad}× {fmt(it.precioUnitario)} € = {fmt(it.totalLinea)} €
                </p>
              </div>
              <span className={`text-xs font-bold px-2 py-0.5 rounded-full ${
                totalAssigned(it.id) >= it.cantidad
                  ? 'bg-green-100 dark:bg-green-900/40 text-green-700 dark:text-green-300'
                  : 'bg-amber-100 dark:bg-amber-900/40 text-amber-700 dark:text-amber-300'
              }`}>
                {totalAssigned(it.id)}/{it.cantidad}
              </span>
            </div>
            <div className="grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(personas.length, 3)}, 1fr)` }}>
              {personas.map(p => (
                <div key={p.id} className="flex flex-col items-center gap-1">
                  <span className="text-xs text-gray-500 dark:text-gray-400 truncate w-full text-center">{p.nombre}</span>
                  <div className="flex items-center gap-1">
                    <button
                      onClick={() => setAssignment(p.id, it.id, getAssigned(it.id, p.id) - 1)}
                      className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-700 text-sm font-bold flex items-center justify-center"
                    >−</button>
                    <span className="w-6 text-center text-sm font-bold text-gray-800 dark:text-gray-100">
                      {getAssigned(it.id, p.id)}
                    </span>
                    <button
                      onClick={() => setAssignment(p.id, it.id, getAssigned(it.id, p.id) + 1)}
                      className="w-7 h-7 rounded-full bg-gray-100 dark:bg-gray-700 text-sm font-bold flex items-center justify-center"
                    >+</button>
                  </div>
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>

      {/* Propina */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700 flex flex-col gap-3">
        <label className="text-sm font-semibold text-gray-700 dark:text-gray-200">Propina: {propinaPct}%</label>
        <div className="flex gap-2 flex-wrap">
          {[0, 5, 10, 15].map(pct => (
            <button
              key={pct}
              onClick={() => setPropinaPct(pct)}
              className={`px-3 py-1.5 rounded-full text-sm font-semibold transition-colors ${
                propinaPct === pct ? 'bg-[#e84c1e] text-white' : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200'
              }`}
            >{pct}%</button>
          ))}
        </div>
      </div>

      {/* Per person summary */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl p-4 shadow-sm border border-gray-100 dark:border-gray-700">
        <p className="text-sm font-semibold text-gray-700 dark:text-gray-200 mb-3">Resumen por persona</p>
        <div className="flex flex-col gap-2">
          {personas.map(p => (
            <div key={p.id} className="flex justify-between text-sm">
              <span className="text-gray-700 dark:text-gray-200">{p.nombre}</span>
              <span className="font-bold text-[#e84c1e]">
                {fmt(calcPersonTotal(p.id) * (1 + propinaPct / 100))} €
              </span>
            </div>
          ))}
        </div>
      </div>

      <button
        onClick={handleFinalizar}
        className="w-full bg-[#e84c1e] hover:bg-[#d04018] active:bg-[#b83510] text-white font-bold py-4 rounded-2xl shadow-md transition-colors"
      >
        Finalizar reparto
      </button>

      {/* Confirm modal for pending items */}
      {showConfirm && (
        <div className="fixed inset-0 bg-black/60 flex items-end justify-center z-50 p-4">
          <div className="bg-white dark:bg-gray-800 rounded-3xl p-6 w-full max-w-sm flex flex-col gap-4 shadow-xl">
            <h3 className="font-bold text-lg text-gray-800 dark:text-gray-100">Quedan ítems sin asignar</h3>
            <p className="text-sm text-gray-600 dark:text-gray-300">
              Hay {pendientes.length} producto(s) por un total de {fmt(pendienteTotal)} € que no están asignados a nadie.
              ¿Continuar igualmente?
            </p>
            <div className="flex gap-3">
              <button onClick={() => setShowConfirm(false)} className="flex-1 py-3 rounded-xl bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-200 font-semibold">
                Volver
              </button>
              <button onClick={computeResult} className="flex-1 py-3 rounded-xl bg-[#e84c1e] text-white font-semibold">
                Continuar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
