import { useState } from 'react';
import { Columns2, MoveHorizontal } from 'lucide-react';
import { ResilientImage } from './ResilientImage.tsx';

interface BeforeAfterViewerProps {
  beforePhotos: string[];
  afterPhotos: string[];
  orderCode: string;
}

export function BeforeAfterViewer({
  beforePhotos,
  afterPhotos,
  orderCode,
}: BeforeAfterViewerProps) {
  const [mode, setMode] = useState<'slider' | 'side'>('slider');
  const [sliderPos, setSliderPos] = useState(50);
  const [activeIndex, setActiveIndex] = useState(0);

  if (beforePhotos.length === 0 || afterPhotos.length === 0) {
    return null;
  }

  const pairCount = Math.max(beforePhotos.length, afterPhotos.length);
  const currentBefore = beforePhotos[Math.min(activeIndex, beforePhotos.length - 1)];
  const currentAfter = afterPhotos[Math.min(activeIndex, afterPhotos.length - 1)];

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h4 className="text-sm font-semibold text-slate-900">
            Bukti Foto Sebelum &amp; Sesudah
          </h4>
          <p className="text-xs text-slate-500">
            Hanya dapat dilihat oleh pemilik pesanan {orderCode} dan admin.
          </p>
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
          <button
            type="button"
            onClick={() => setMode('slider')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
              mode === 'slider'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <MoveHorizontal className="w-3.5 h-3.5" />
            Geser Banding
          </button>
          <button
            type="button"
            onClick={() => setMode('side')}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 min-h-[34px] ${
              mode === 'side'
                ? 'bg-white text-slate-900 shadow-sm'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Columns2 className="w-3.5 h-3.5" />
            Berdampingan
          </button>
        </div>
      </div>

      {pairCount > 1 && (
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          {Array.from({ length: pairCount }).map((_, idx) => (
            <button
              key={idx}
              type="button"
              onClick={() => setActiveIndex(idx)}
              className={`px-3 py-1.5 text-xs font-medium rounded-lg border transition-colors whitespace-nowrap shrink-0 ${
                activeIndex === idx
                  ? 'border-[#0F5C5C] bg-[#EBF5F5] text-[#0F5C5C]'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              Foto #{idx + 1}
            </button>
          ))}
        </div>
      )}

      {mode === 'slider' ? (
        <div className="space-y-2">
          <div className="relative w-full aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100 select-none">
            {/* After image (full base) */}
            <ResilientImage
              src={currentAfter}
              alt={`Kondisi sesudah dibersihkan pesanan ${orderCode}`}
              className="absolute inset-0 w-full h-full object-cover"
            />
            {/* Before image (clipped left side) */}
            <div
              className="absolute inset-0 overflow-hidden"
              style={{ clipPath: `inset(0 ${100 - sliderPos}% 0 0)` }}
            >
              <ResilientImage
                src={currentBefore}
                alt={`Kondisi sebelum dibersihkan pesanan ${orderCode}`}
                className="w-full h-full object-cover"
              />
            </div>

            {/* Subtle label scrims */}
            <div className="pointer-events-none absolute top-3 left-3 px-2.5 py-1 rounded-md bg-slate-900/75 text-white text-xs font-medium">
              Sebelum
            </div>
            <div className="pointer-events-none absolute top-3 right-3 px-2.5 py-1 rounded-md bg-[#0F5C5C]/90 text-white text-xs font-medium">
              Sesudah
            </div>

            {/* Divider line */}
            <div
              className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-[0_0_8px_rgba(0,0,0,0.45)]"
              style={{ left: `${sliderPos}%` }}
            >
              <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-white text-slate-900 shadow-md border border-slate-200 flex items-center justify-center">
                <MoveHorizontal className="w-4 h-4 text-[#0F5C5C]" />
              </div>
            </div>

            {/* Accessible range input overlay */}
            <input
              type="range"
              min={0}
              max={100}
              value={sliderPos}
              onChange={(e) => setSliderPos(Number(e.target.value))}
              aria-label="Geser perbandingan foto sebelum dan sesudah"
              className="absolute inset-0 w-full h-full opacity-0 cursor-ew-resize"
            />
          </div>
          <p className="text-xs text-slate-500 text-center">
            Geser ke kiri atau kanan untuk membandingkan kondisi sebelum dan sesudah dibersihkan.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="space-y-1.5">
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <ResilientImage
                src={currentBefore}
                alt={`Kondisi sebelum dibersihkan pesanan ${orderCode}`}
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs font-medium text-slate-600">
              Sebelum dibersihkan
            </p>
          </div>
          <div className="space-y-1.5">
            <div className="aspect-[4/3] rounded-xl overflow-hidden border border-slate-200 bg-slate-100">
              <ResilientImage
                src={currentAfter}
                alt={`Kondisi sesudah dibersihkan pesanan ${orderCode}`}
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-xs font-medium text-[#0F5C5C]">
              Sesudah dibersihkan
            </p>
          </div>
        </div>
      )}
    </div>
  );
}
