import type { TicketItem } from './types';

let _idCounter = 0;
function genId() {
  return `item-${Date.now()}-${++_idCounter}`;
}

function parseSpanishNumber(s: string): number {
  // Strip whitespace, currency symbols, colons
  const c = s.trim().replace(/[€$£\s:]/g, '');
  if (!c) return NaN;
  // European thousands: "1.234,50" → strip dots, comma→dot
  if (/^\d{1,3}(\.\d{3})+(,\d{1,2})?$/.test(c)) {
    return parseFloat(c.replace(/\./g, '').replace(',', '.'));
  }
  // Spanish decimal comma: "11,10" or "3,00"
  if (/^\d+,\d{1,2}$/.test(c)) {
    return parseFloat(c.replace(',', '.'));
  }
  return parseFloat(c.replace(',', '.'));
}

// Lines that are purely separators
const SKIP_RE = /^[-=*_·•:\/|]{2,}$|^\s*$/;

// Total detection – covers "Total iva incl.", "TOTAL A PAGAR", "Importe total", plain "TOTAL"
const TOTAL_RE = /total\s+iva\s+incl|importe\s+total|total\s+a\s+pagar|total\s+factura|total\s+ticket|\btotal\b/i;

// IVA/VAT breakdown lines – skip, not items
const IVA_LINE_RE = /^i\.?v\.?a\.?[\s\(%]|^iva\s*[\(\d%]/i;

// Header/footer lines that are never items
const HEADER_RE = /^(propina|descuento\s*\d|servicio|mesa\s*[\d:nº]|fecha|hora\b|ticket\s*(proforma|nº|num|n[uú]m)?|factura|(muchas\s+)?gracias|bienvenid|tlf|tel[eé]fono|cif\b|nif\b|www\.|http|n[ºoó°]?\s*(comanda|ticket|mesa|pedido|factura|orden)|n[uú]mero\s+de|reci[bv]|cambio|efectivo|entregado|tarjeta|visa|mastercard|amex|atendido|camarero|mesero|cubiertos?|comensales?|personas?\s+\d|subtotal|sub\s*total|forma\s+de\s+pago|pago\s+con|copie|duplicado|proforma)/i;

// Price at end of line: digits + comma/dot + 2 decimals, optional € suffix
const END_PRICE_RE = /(\d+[.,]\d{2})\s*[€$£]?\s*$/;

export function parseTicketText(rawText: string): {
  items: TicketItem[];
  totalDetectado: number | null;
} {
  // Normalise: collapse multiple spaces, trim each line
  const lines = rawText
    .split('\n')
    .map(l => l.replace(/\t/g, ' ').replace(/ {2,}/g, ' ').trim())
    .filter(l => l.length > 0);

  const items: TicketItem[] = [];
  let totalDetectado: number | null = null;

  for (const line of lines) {
    if (SKIP_RE.test(line)) continue;
    if (IVA_LINE_RE.test(line)) continue;

    // ── Total detection (before HEADER_RE so "Total iva incl." is caught) ──
    if (TOTAL_RE.test(line)) {
      const m = line.match(END_PRICE_RE);
      if (m) {
        const v = parseSpanishNumber(m[1]);
        if (v > 0) totalDetectado = v;
      }
      continue;
    }

    if (HEADER_RE.test(line)) continue;

    // ── Pattern A: "QTY [x] DESCRIPTION  PRICE" ──
    // e.g. "1 TORINESE 11,10"   "3x COCA COLA 0,33L 4,50"
    const mA = line.match(/^(\d{1,3})\s*[xX×]?\s+(.+?)\s+(\d+[.,]\d{2})\s*[€$£]?\s*$/);
    if (mA) {
      const cantidad = parseInt(mA[1], 10);
      const descripcion = mA[2].trim();
      const totalLinea = parseSpanishNumber(mA[3]);
      if (
        cantidad > 0 && cantidad <= 99 &&
        totalLinea > 0 && totalLinea < 10000 &&
        descripcion.length > 0 &&
        !/^\d+$/.test(descripcion)
      ) {
        items.push({
          id: genId(),
          cantidad,
          descripcion,
          precioUnitario: parseFloat((totalLinea / cantidad).toFixed(4)),
          totalLinea,
        });
        continue;
      }
    }

    // ── Pattern B: "DESCRIPTION  PRICE" (qty implicit = 1) ──
    const mB = line.match(/^(.+?)\s+(\d+[.,]\d{2})\s*[€$£]?\s*$/);
    if (mB) {
      const descripcion = mB[1].trim();
      const totalLinea = parseSpanishNumber(mB[2]);
      if (
        totalLinea > 0 && totalLinea < 10000 &&
        descripcion.length > 1 &&
        !/^\d+$/.test(descripcion) &&
        !/^\d+[.,]\d+$/.test(descripcion) // skip if description is itself a number
      ) {
        items.push({
          id: genId(),
          cantidad: 1,
          descripcion,
          precioUnitario: totalLinea,
          totalLinea,
        });
      }
    }
  }

  return { items, totalDetectado };
}
