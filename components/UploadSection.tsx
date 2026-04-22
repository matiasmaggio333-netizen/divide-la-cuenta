'use client';

import { useRef, useState } from 'react';
import { Camera, FileText } from 'lucide-react';
import { parseTicketText } from '@/lib/parseTicket';
import type { TicketItem } from '@/lib/types';

interface UploadSectionProps {
  onItemsParsed: (items: TicketItem[], total: number | null) => void;
}

const MIN_TEXT_CHARS = 20; // below this → treat PDF as scanned

export function UploadSection({ onItemsParsed }: UploadSectionProps) {
  const photoRef = useRef<HTMLInputElement>(null);
  const pdfRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState<string | null>(null);
  const [progress, setProgress] = useState<number | null>(null); // 0–100
  const [loading, setLoading] = useState(false);

  // ── Photo: OCR directly with tesseract.js ──
  async function handlePhoto(file: File) {
    setLoading(true);
    setProgress(null);
    setStatus('Procesando imagen con OCR…');
    try {
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('spa');
      const { data: { text } } = await worker.recognize(file);
      await worker.terminate();
      const { items, totalDetectado } = parseTicketText(text);
      onItemsParsed(items, totalDetectado);
    } catch {
      setStatus('Error al procesar la imagen. Edita los ítems manualmente.');
      onItemsParsed([], null);
    } finally {
      setLoading(false);
    }
  }

  // ── PDF: extract text; if too short → render pages to canvas → OCR ──
  async function handlePdf(file: File) {
    setLoading(true);
    setProgress(null);
    setStatus('Leyendo PDF…');
    try {
      const pdfjs = await import('pdfjs-dist');
      pdfjs.GlobalWorkerOptions.workerSrc = '/pdf.worker.min.mjs';

      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjs.getDocument({ data: new Uint8Array(arrayBuffer) }).promise;

      // ── Step 1: try native text extraction ──
      let nativeText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const content = await page.getTextContent();
        nativeText += content.items.map(it => ('str' in it ? it.str : '')).join(' ') + '\n';
      }

      const meaningfulChars = nativeText.replace(/\s/g, '').length;

      if (meaningfulChars >= MIN_TEXT_CHARS) {
        // PDF with real selectable text → parse directly
        const { items, totalDetectado } = parseTicketText(nativeText);
        onItemsParsed(items, totalDetectado);
        return;
      }

      // ── Step 2: scanned PDF → render each page to canvas → OCR ──
      setStatus('PDF escaneado detectado. Iniciando OCR…');
      const { createWorker } = await import('tesseract.js');
      const worker = await createWorker('spa');

      let ocrText = '';
      for (let i = 1; i <= pdf.numPages; i++) {
        setStatus(`Procesando ticket escaneado… (página ${i} de ${pdf.numPages})`);
        setProgress(Math.round(((i - 1) / pdf.numPages) * 100));

        const page = await pdf.getPage(i);
        // Scale 2× improves OCR accuracy on typical ticket-sized PDFs
        const viewport = page.getViewport({ scale: 2.0 });
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(viewport.width);
        canvas.height = Math.round(viewport.height);
        await page.render({ canvas, viewport }).promise;

        // Pass the canvas directly to tesseract (avoids an extra base64 encode)
        const { data: { text } } = await worker.recognize(canvas);
        ocrText += text + '\n';
      }

      await worker.terminate();
      setProgress(100);

      const { items, totalDetectado } = parseTicketText(ocrText);
      onItemsParsed(items, totalDetectado);
    } catch (err) {
      console.error('[PDF processing error]', err);
      setStatus('Error al procesar el PDF. Edita los ítems manualmente.');
      onItemsParsed([], null);
    } finally {
      setLoading(false);
      setProgress(null);
    }
  }

  function onPhotoChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handlePhoto(file);
    e.target.value = '';
  }

  function onPdfChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (file) handlePdf(file);
    e.target.value = '';
  }

  return (
    <div className="w-full max-w-md mx-auto px-4 flex flex-col gap-4">
      <h2 className="text-center text-xl font-bold text-gray-800 dark:text-gray-100">
        ¿Cómo quieres subir el ticket?
      </h2>

      {/* Photo card */}
      <button
        onClick={() => photoRef.current?.click()}
        disabled={loading}
        className="flex items-center gap-4 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 rounded-2xl p-5 shadow-sm hover:border-[#e84c1e] active:scale-[0.98] transition-all disabled:opacity-60"
      >
        <div className="flex-shrink-0 bg-[#e84c1e]/10 rounded-xl p-3">
          <Camera className="text-[#e84c1e]" size={28} />
        </div>
        <div className="text-left">
          <p className="font-bold text-gray-800 dark:text-gray-100">Subir foto del ticket</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Escanéala con OCR automático</p>
        </div>
      </button>
      <input
        ref={photoRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={onPhotoChange}
      />

      {/* PDF card */}
      <button
        onClick={() => pdfRef.current?.click()}
        disabled={loading}
        className="flex items-center gap-4 bg-white dark:bg-gray-800 border-2 border-gray-200 dark:border-gray-700 rounded-2xl p-5 shadow-sm hover:border-[#e84c1e] active:scale-[0.98] transition-all disabled:opacity-60"
      >
        <div className="flex-shrink-0 bg-blue-500/10 rounded-xl p-3">
          <FileText className="text-blue-500" size={28} />
        </div>
        <div className="text-left">
          <p className="font-bold text-gray-800 dark:text-gray-100">Subir ticket en PDF</p>
          <p className="text-sm text-gray-500 dark:text-gray-400">Extrae los datos automáticamente</p>
        </div>
      </button>
      <input
        ref={pdfRef}
        type="file"
        accept="application/pdf"
        className="hidden"
        onChange={onPdfChange}
      />

      {/* Manual entry */}
      <button
        onClick={() => onItemsParsed([], null)}
        disabled={loading}
        className="text-sm text-gray-500 dark:text-gray-400 underline underline-offset-2 mt-1 disabled:opacity-50"
      >
        Introducir ítems a mano
      </button>

      {/* Progress / status */}
      {loading && (
        <div className="flex flex-col items-center gap-3 py-4">
          <div className="w-8 h-8 border-4 border-[#e84c1e] border-t-transparent rounded-full animate-spin" />
          <p className="text-sm text-gray-600 dark:text-gray-300 text-center">{status}</p>
          {progress !== null && (
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-2">
              <div
                className="bg-[#e84c1e] h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
          )}
        </div>
      )}
      {!loading && status && (
        <p className="text-sm text-center text-amber-600 dark:text-amber-400">{status}</p>
      )}
    </div>
  );
}
