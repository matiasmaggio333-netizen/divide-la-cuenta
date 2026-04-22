export interface TicketItem {
  id: string;
  cantidad: number;
  descripcion: string;
  precioUnitario: number;
  totalLinea: number;
}

export interface Person {
  id: string;
  nombre: string;
}

export interface ItemAssignment {
  personId: string;
  itemId: string;
  cantidad: number;
}

export type SplitMode = 'equal' | 'byPerson';
export type RoundingMode = 'ninguno' | 'arriba' | 'abajo' | 'cercano';
export type AppStep = 'home' | 'table' | 'split';

export interface HistoryEntry {
  id: string;
  mesaId: string;
  timestamp: number;
  items: TicketItem[];
  totalDetectado: number | null;
  splitMode: SplitMode;
}
