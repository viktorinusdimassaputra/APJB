import { useEffect, useState } from 'react';
import { AnimatePresence, motion } from 'motion/react';
import {
  ChevronLeft,
  ChevronRight,
  Lock,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import { ResilientImage } from './ResilientImage.tsx';

interface PrivateZonePhotosProps {
  photos: string[];
  editable?: boolean;
  uploading?: boolean;
  onAddPhotos?: (dataUrls: string[]) => Promise<void> | void;
  onRemovePhoto?: (index: number) => Promise<void> | void;
  emptyLabel?: string;
  compact?: boolean;
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
    reader.readAsDataURL(file);
  });
}

export async function compressPrivatePhoto(file: File): Promise<string> {
  const rawUrl = await readFileAsDataUrl(file);
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const maxDim = 1024;
      const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
      const width = Math.max(1, Math.round(img.width * scale));
      const height = Math.max(1, Math.round(img.height * scale));
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(rawUrl);
        return;
      }
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => resolve(rawUrl);
    img.src = rawUrl;
  });
}

export function PrivateZonePhotos({
  photos,
  editable = false,
  uploading = false,
  onAddPhotos,
  onRemovePhoto,
  emptyLabel,
  compact = false,
}: PrivateZonePhotosProps) {
  const [previewIndex, setPreviewIndex] = useState<number | null>(null);
  const [localError, setLocalError] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);

  const isBusy = uploading || compressing;

  useEffect(() => {
    if (previewIndex === null) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setPreviewIndex(null);
      } else if (e.key === 'ArrowRight' && photos.length > 1) {
        setPreviewIndex((prev) =>
          prev === null ? null : (prev + 1) % photos.length,
        );
      } else if (e.key === 'ArrowLeft' && photos.length > 1) {
        setPreviewIndex((prev) =>
          prev === null ? null : (prev - 1 + photos.length) % photos.length,
        );
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [previewIndex, photos.length]);

  useEffect(() => {
    if (previewIndex !== null && previewIndex >= photos.length) {
      setPreviewIndex(photos.length > 0 ? photos.length - 1 : null);
    }
  }, [photos.length, previewIndex]);

  const handleFilesSelected = async (fileList: FileList | null) => {
    if (!fileList || !onAddPhotos) return;
    setLocalError(null);

    const files = Array.from(fileList).filter((f) => f.type.startsWith('image/'));
    if (files.length === 0) {
      setLocalError('Pilih file gambar yang valid (JPG, PNG, atau WebP).');
      return;
    }

    setCompressing(true);
    try {
      const dataUrls = await Promise.all(
        files.map((file) => compressPrivatePhoto(file)),
      );
      await onAddPhotos(dataUrls);
    } catch (err) {
      setLocalError(
        err instanceof Error ? err.message : 'Gagal memproses foto gambar.',
      );
    } finally {
      setCompressing(false);
    }
  };

  if (photos.length === 0 && !editable) {
    if (!emptyLabel) return null;
    return <p className="text-xs text-slate-400">{emptyLabel}</p>;
  }

  const gridCols = compact
    ? 'grid-cols-3 sm:grid-cols-4'
    : 'grid-cols-2 sm:grid-cols-3';

  return (
    <div className="space-y-2">
      <div className={`grid ${gridCols} gap-2`}>
        {photos.map((src, idx) => (
          <div
            key={`${idx}-${src.slice(-16)}`}
            className="relative aspect-[4/3] rounded-xl overflow-hidden bg-slate-100 border border-slate-200 group"
          >
            <button
              type="button"
              onClick={() => setPreviewIndex(idx)}
              aria-label={`Lihat foto barang privat ${idx + 1}`}
              className="w-full h-full block cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#0F5C5C]"
            >
              <ResilientImage
                src={src}
                alt={`Foto barang zona privat ${idx + 1}`}
                className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
              />
            </button>

            <span className="pointer-events-none absolute bottom-1.5 left-1.5 px-1.5 py-0.5 rounded bg-slate-900/70 text-white text-[10px] font-mono tabular-nums font-semibold">
              #{idx + 1}
            </span>

            {editable && onRemovePhoto && (
              <button
                type="button"
                disabled={isBusy}
                onClick={(e) => {
                  e.stopPropagation();
                  onRemovePhoto(idx);
                }}
                aria-label={`Hapus foto barang privat ${idx + 1}`}
                className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-slate-900/75 text-white flex items-center justify-center hover:bg-red-700 disabled:opacity-50 cursor-pointer transition-colors"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        ))}

        {editable && onAddPhotos && (
          <label
            className={`aspect-[4/3] flex flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-amber-300 bg-amber-50/50 hover:bg-amber-50 text-xs font-medium text-amber-900 transition-colors cursor-pointer ${
              isBusy ? 'opacity-60 pointer-events-none' : ''
            }`}
          >
            <Upload className="w-4 h-4 text-amber-700" />
            <span>{isBusy ? 'Memuat...' : 'Unggah'}</span>
            <input
              type="file"
              accept="image/*"
              multiple
              disabled={isBusy}
              className="sr-only"
              onChange={async (e) => {
                await handleFilesSelected(e.target.files);
                e.target.value = '';
              }}
            />
          </label>
        )}
      </div>

      {localError && (
        <p role="alert" className="text-xs font-medium text-red-700">
          {localError}
        </p>
      )}

      {/* Lightbox Preview Modal */}
      <AnimatePresence>
        {previewIndex !== null && photos[previewIndex] && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setPreviewIndex(null)}
              className="absolute inset-0 bg-black/80 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
              role="dialog"
              aria-modal="true"
              aria-label={`Pratinjau foto zona privat ${previewIndex + 1}`}
              className="relative z-10 w-full max-w-2xl bg-white rounded-3xl overflow-hidden shadow-2xl"
            >
              <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-slate-100">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-900">
                  <Lock className="w-3.5 h-3.5 text-amber-600" />
                  <span>Foto Barang Zona Privat</span>
                  <span aria-hidden="true" className="text-slate-300">
                    ·
                  </span>
                  <span className="font-mono tabular-nums text-slate-500 font-medium">
                    {previewIndex + 1} / {photos.length}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => setPreviewIndex(null)}
                  aria-label="Tutup pratinjau foto"
                  className="w-8 h-8 rounded-full bg-slate-100 text-slate-700 flex items-center justify-center hover:bg-slate-200 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="relative bg-slate-950 aspect-[4/3] flex items-center justify-center">
                <ResilientImage
                  src={photos[previewIndex]}
                  alt={`Foto barang zona privat ${previewIndex + 1}`}
                  className="w-full h-full object-contain"
                />

                {photos.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewIndex(
                          (previewIndex - 1 + photos.length) % photos.length,
                        )
                      }
                      aria-label="Foto sebelumnya"
                      className="absolute left-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow hover:bg-white cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        setPreviewIndex((previewIndex + 1) % photos.length)
                      }
                      aria-label="Foto berikutnya"
                      className="absolute right-3 top-1/2 -translate-y-1/2 w-10 h-10 rounded-full bg-white/90 text-slate-900 flex items-center justify-center shadow hover:bg-white cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>

              <div className="px-4 py-2.5 bg-amber-50/70 border-t border-amber-100 text-xs text-amber-900">
                Barang atau area pada foto ini tidak boleh disentuh atau dipindahkan petugas.
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
