import { useEffect, useRef, useState } from 'react';
import { Check, Clock, X } from 'lucide-react';

interface TimeRangePickerProps {
  id?: string;
  value: string;
  onChange: (nextValue: string) => void;
}

const QUICK_HOURS = [
  '07',
  '08',
  '09',
  '10',
  '11',
  '12',
  '13',
  '14',
  '15',
  '16',
  '17',
  '18',
];

const QUICK_MINUTES = ['00', '15', '30', '45'];

const DURATION_OPTIONS = [
  { label: '60 mnt', minutes: 60 },
  { label: '90 mnt', minutes: 90 },
  { label: '120 mnt', minutes: 120 },
] as const;

const PRESET_RANGES = [
  '08:00 - 09:30',
  '09:00 - 10:30',
  '10:00 - 11:30',
  '13:00 - 14:30',
  '14:00 - 15:30',
  '16:00 - 17:30',
];

function toMinutes(hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  if (Number.isNaN(h) || Number.isNaN(m)) return 10 * 60;
  return Math.max(0, Math.min(23 * 60 + 59, h * 60 + m));
}

function fromMinutes(totalMins: number): string {
  const clamped = Math.max(0, Math.min(23 * 60 + 59, totalMins));
  const h = Math.floor(clamped / 60);
  const m = clamped % 60;
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

function parseTimeRange(value: string): { start: string; end: string } {
  const match = value.match(/(\d{2}:\d{2})\s*-\s*(\d{2}:\d{2})/);
  if (match) {
    return { start: match[1], end: match[2] };
  }
  return { start: '10:00', end: '11:30' };
}

export function TimeRangePicker({ id, value, onChange }: TimeRangePickerProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);

  const parsed = parseTimeRange(value);
  const [draftStart, setDraftStart] = useState(parsed.start);
  const [draftEnd, setDraftEnd] = useState(parsed.end);
  const [durationMins, setDurationMins] = useState<number | null>(90);

  useEffect(() => {
    if (!open) {
      const next = parseTimeRange(value);
      setDraftStart(next.start);
      setDraftEnd(next.end);
      const diff = toMinutes(next.end) - toMinutes(next.start);
      setDurationMins(diff === 60 || diff === 90 || diff === 120 ? diff : null);
    }
  }, [value, open]);

  useEffect(() => {
    if (!open) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setOpen(false);
      }
    };
    const handlePointerDown = (e: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('mousedown', handlePointerDown);
    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('mousedown', handlePointerDown);
    };
  }, [open]);

  const applyStartTime = (nextStart: string, activeDuration = durationMins) => {
    setDraftStart(nextStart);
    const startM = toMinutes(nextStart);
    const targetDuration = activeDuration ?? Math.max(30, toMinutes(draftEnd) - toMinutes(draftStart));
    const nextEnd = fromMinutes(startM + targetDuration);
    setDraftEnd(nextEnd);
  };

  const handleSelectHour = (hh: string) => {
    const [, currentMin = '00'] = draftStart.split(':');
    applyStartTime(`${hh}:${currentMin}`);
  };

  const handleSelectMinute = (mm: string) => {
    const [currentHour = '10'] = draftStart.split(':');
    applyStartTime(`${currentHour}:${mm}`);
  };

  const handleSelectDuration = (mins: number) => {
    setDurationMins(mins);
    const nextEnd = fromMinutes(toMinutes(draftStart) + mins);
    setDraftEnd(nextEnd);
  };

  const handleEndInputChange = (nextEnd: string) => {
    setDraftEnd(nextEnd);
    const diff = toMinutes(nextEnd) - toMinutes(draftStart);
    setDurationMins(diff === 60 || diff === 90 || diff === 120 ? diff : null);
  };

  const handleConfirm = () => {
    const startM = toMinutes(draftStart);
    const endM = toMinutes(draftEnd);
    const safeEnd = endM > startM ? draftEnd : fromMinutes(startM + 90);
    onChange(`${draftStart} - ${safeEnd}`);
    setOpen(false);
  };

  const handleSelectPreset = (range: string) => {
    onChange(range);
    setOpen(false);
  };

  const [startHour, startMinute] = draftStart.split(':');

  const pickerPanel = (
    <div className="space-y-3.5">
      {/* Header Preview */}
      <div className="flex items-center justify-between gap-2 pb-2.5 border-b border-slate-100">
        <div>
          <p className="text-[11px] font-medium text-slate-400">
            Rentang Jam Terpilih
          </p>
          <p className="text-sm font-bold font-mono tabular-nums text-[#0F5C5C]">
            {draftStart} - {draftEnd} WIB
          </p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Tutup pemilih jam"
          className="w-8 h-8 rounded-lg bg-slate-100 text-slate-600 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      {/* Auto Duration Selector */}
      <div className="space-y-1.5">
        <p className="text-[11px] font-semibold text-slate-600">
          Durasi Otomatis
        </p>
        <div className="grid grid-cols-3 gap-1.5">
          {DURATION_OPTIONS.map((opt) => (
            <button
              key={opt.minutes}
              type="button"
              onClick={() => handleSelectDuration(opt.minutes)}
              className={`min-h-[34px] px-2 rounded-lg text-xs font-semibold border transition-colors cursor-pointer ${
                durationMins === opt.minutes
                  ? 'bg-[#0F5C5C] text-white border-[#0F5C5C]'
                  : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
              }`}
            >
              {opt.label}
            </button>
          ))}
        </div>
      </div>

      {/* Quick Start Hour & Minute Grid */}
      <div className="space-y-2">
        <p className="text-[11px] font-semibold text-slate-600">
          Pilih Jam Mulai
        </p>
        <div className="grid grid-cols-6 gap-1">
          {QUICK_HOURS.map((hh) => (
            <button
              key={hh}
              type="button"
              onClick={() => handleSelectHour(hh)}
              className={`min-h-[32px] rounded-lg text-xs font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                startHour === hh
                  ? 'bg-[#0F5C5C] text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-[#EBF5F5] hover:text-[#0F5C5C]'
              }`}
            >
              {hh}
            </button>
          ))}
        </div>
        <div className="grid grid-cols-4 gap-1">
          {QUICK_MINUTES.map((mm) => (
            <button
              key={mm}
              type="button"
              onClick={() => handleSelectMinute(mm)}
              className={`min-h-[32px] rounded-lg text-xs font-mono tabular-nums font-semibold transition-colors cursor-pointer ${
                startMinute === mm
                  ? 'bg-slate-900 text-white'
                  : 'bg-slate-50 text-slate-700 hover:bg-slate-100'
              }`}
            >
              :{mm}
            </button>
          ))}
        </div>
      </div>

      {/* Fine-tune Native Time Inputs */}
      <div className="grid grid-cols-2 gap-2.5 pt-1">
        <div className="space-y-1">
          <label className="block text-[11px] font-medium text-slate-500">
            Mulai
          </label>
          <input
            type="time"
            value={draftStart}
            onChange={(e) => {
              if (e.target.value) applyStartTime(e.target.value);
            }}
            className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-mono tabular-nums bg-slate-50 focus:bg-white focus:border-[#0F5C5C] focus:outline-none"
          />
        </div>
        <div className="space-y-1">
          <label className="block text-[11px] font-medium text-slate-500">
            Selesai
          </label>
          <input
            type="time"
            value={draftEnd}
            onChange={(e) => {
              if (e.target.value) handleEndInputChange(e.target.value);
            }}
            className="w-full min-h-[36px] px-2.5 rounded-lg border border-slate-200 text-xs font-mono tabular-nums bg-slate-50 focus:bg-white focus:border-[#0F5C5C] focus:outline-none"
          />
        </div>
      </div>

      {/* Quick Presets */}
      <div className="space-y-1.5 pt-1 border-t border-slate-100">
        <p className="text-[11px] font-semibold text-slate-500">
          Slot Populer (1 Klik)
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {PRESET_RANGES.map((range) => (
            <button
              key={range}
              type="button"
              onClick={() => handleSelectPreset(range)}
              className={`min-h-[32px] px-2 rounded-lg border text-[11px] font-mono tabular-nums font-medium transition-colors cursor-pointer ${
                value === range
                  ? 'border-[#0F5C5C] bg-[#EBF5F5] text-[#0F5C5C] font-semibold'
                  : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {range}
            </button>
          ))}
        </div>
      </div>

      {/* Apply Button */}
      <button
        type="button"
        onClick={handleConfirm}
        className="w-full min-h-[40px] px-4 py-2 rounded-xl bg-[#0F5C5C] text-white text-xs font-semibold hover:bg-[#0B4747] inline-flex items-center justify-center gap-1.5 cursor-pointer"
      >
        <Check className="w-3.5 h-3.5" />
        Terapkan Jam
      </button>
    </div>
  );

  return (
    <div ref={containerRef} className="relative">
      <button
        id={id}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className={`w-full min-h-[40px] px-3 rounded-xl border text-xs font-mono tabular-nums flex items-center justify-between gap-2 bg-white transition-colors cursor-pointer ${
          open
            ? 'border-[#0F5C5C] ring-2 ring-[#0F5C5C]/15 text-slate-900'
            : 'border-slate-200 text-slate-900 hover:border-slate-300'
        }`}
      >
        <span className="truncate">{value || '10:00 - 11:30'}</span>
        <Clock className="w-3.5 h-3.5 text-slate-500 shrink-0" />
      </button>

      {open && (
        <>
          {/* Mobile Pop-up Modal Backdrop */}
          <div
            onClick={() => setOpen(false)}
            className="sm:hidden fixed inset-0 z-40 bg-black/40 backdrop-blur-[1px]"
          />

          {/* Popover on Desktop, Bottom/Center Pop-up on Mobile */}
          <div
            role="dialog"
            aria-label="Pemilih Jam WIB"
            className="fixed inset-x-4 bottom-20 z-50 sm:inset-auto sm:absolute sm:top-full sm:left-0 sm:mt-2 sm:w-[340px] bg-white border border-slate-200 rounded-2xl shadow-xl p-4"
          >
            {pickerPanel}
          </div>
        </>
      )}
    </div>
  );
}
