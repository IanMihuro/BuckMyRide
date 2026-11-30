import { Camera, Car, ImageOff, Upload, X } from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { compressVehicleImage } from '../../storage/imageUtils';
import type { CreateVehicleInput, Vehicle } from '../../types/models';

interface VehicleFormModalProps {
  open: boolean;
  editingVehicle?: Vehicle | null;
  onClose: () => void;
  onSubmit: (data: CreateVehicleInput) => Promise<void>;
}

const CURRENT_YEAR = new Date().getFullYear();

export function VehicleFormModal({
  open,
  editingVehicle,
  onClose,
  onSubmit,
}: VehicleFormModalProps) {
  const [name, setName] = useState('');
  const [make, setMake] = useState('');
  const [model, setModel] = useState('');
  const [year, setYear] = useState(String(CURRENT_YEAR));
  const [imageDataUrl, setImageDataUrl] = useState<string | null>(null);
  const [compressing, setCompressing] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!open) return;
    if (editingVehicle) {
      setName(editingVehicle.name);
      setMake(editingVehicle.make);
      setModel(editingVehicle.model);
      setYear(String(editingVehicle.year));
      setImageDataUrl(editingVehicle.imageDataUrl);
    } else {
      setName('');
      setMake('');
      setModel('');
      setYear(String(CURRENT_YEAR));
      setImageDataUrl(null);
    }
    setError(null);
  }, [open, editingVehicle]);

  if (!open) return null;

  const handleFileChange = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    setCompressing(true);
    try {
      const compressed = await compressVehicleImage(file);
      setImageDataUrl(compressed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to process image.');
    } finally {
      setCompressing(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsedYear = Number(year);
    if (!name.trim() || !make.trim() || !model.trim()) {
      setError('Please fill in vehicle name, make, and model.');
      return;
    }
    if (!Number.isInteger(parsedYear) || parsedYear < 1900 || parsedYear > CURRENT_YEAR + 2) {
      setError(`Please enter a valid year between 1900 and ${CURRENT_YEAR + 2}.`);
      return;
    }

    setSubmitting(true);
    try {
      await onSubmit({
        name: name.trim(),
        make: make.trim(),
        model: model.trim(),
        year: parsedYear,
        imageDataUrl,
      });
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not save vehicle.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-sm sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
    >
      <div className="max-h-[92vh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-white/10 bg-[#111520] shadow-2xl sm:rounded-3xl">
        {/* Header */}
        <div className="sticky top-0 z-10 flex items-center justify-between border-b border-white/10 bg-[#111520]/95 px-5 py-4 backdrop-blur-md">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">
                {editingVehicle ? 'Edit Vehicle' : 'Add New Vehicle'}
              </h2>
              <p className="text-xs text-slate-400">
                Set a background photo &amp; specs for your ride
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 p-5">
          {/* Background Picture Upload */}
          <div>
            <label className="mb-2 block text-xs font-semibold uppercase tracking-wider text-slate-400">
              Vehicle Background Picture
            </label>
            <div className="group relative overflow-hidden rounded-2xl border border-dashed border-white/15 bg-[#090b10]">
              {imageDataUrl ? (
                <div className="relative h-48 w-full">
                  <img
                    src={imageDataUrl}
                    alt="Vehicle background preview"
                    className="h-full w-full object-cover"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-[#090b10]/90 via-transparent to-black/30" />
                  <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between gap-2">
                    <span className="truncate text-xs font-semibold text-white drop-shadow">
                      {name.trim() || `${year} ${make} ${model}`.trim() || 'Background Preview'}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="inline-flex items-center gap-1.5 rounded-lg bg-black/70 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-black/90"
                      >
                        <Camera className="h-3.5 w-3.5" />
                        Change
                      </button>
                      <button
                        type="button"
                        onClick={() => setImageDataUrl(null)}
                        className="inline-flex items-center gap-1 rounded-lg bg-rose-500/80 px-2.5 py-1.5 text-xs font-medium text-white backdrop-blur hover:bg-rose-500"
                        aria-label="Remove picture"
                      >
                        <ImageOff className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex h-40 w-full flex-col items-center justify-center gap-2 px-4 text-center transition hover:bg-white/[0.02]"
                >
                  <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-amber-500/10 text-amber-400">
                    <Upload className="h-5 w-5" />
                  </div>
                  <div className="text-sm font-semibold text-slate-200">
                    {compressing ? 'Optimizing photo...' : 'Upload vehicle picture'}
                  </div>
                  <p className="text-xs text-slate-500">
                    Tap to choose from gallery or camera · Auto-optimized for local storage
                  </p>
                </button>
              )}

              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => {
                  void handleFileChange(e.target.files?.[0]);
                  e.target.value = '';
                }}
                className="hidden"
              />
            </div>
          </div>

          {/* Vehicle Details */}
          <div>
            <label
              htmlFor="veh-name"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Vehicle Name / Nickname *
            </label>
            <input
              id="veh-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Daily Forester, Track Miata, Project E46"
              className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20"
            />
          </div>

          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label
                htmlFor="veh-make"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Make *
              </label>
              <input
                id="veh-make"
                type="text"
                required
                value={make}
                onChange={(e) => setMake(e.target.value)}
                placeholder="e.g. Subaru, Toyota, BMW"
                className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>

            <div>
              <label
                htmlFor="veh-model"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Model *
              </label>
              <input
                id="veh-model"
                type="text"
                required
                value={model}
                onChange={(e) => setModel(e.target.value)}
                placeholder="e.g. Impreza WRX, GT86"
                className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20"
              />
            </div>
          </div>

          <div>
            <label
              htmlFor="veh-year"
              className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
            >
              Year *
            </label>
            <input
              id="veh-year"
              type="number"
              required
              min={1900}
              max={CURRENT_YEAR + 2}
              value={year}
              onChange={(e) => setYear(e.target.value)}
              className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none transition focus:border-amber-500/70 focus:ring-2 focus:ring-amber-500/20 sm:w-40"
            />
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
              {error}
            </div>
          )}

          <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-white/10 px-4 py-2.5 text-sm font-medium text-slate-300 transition hover:bg-white/5 hover:text-white"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || compressing}
              className="rounded-xl bg-amber-500 px-5 py-2.5 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 disabled:opacity-50"
            >
              {submitting
                ? 'Saving...'
                : editingVehicle
                  ? 'Save Changes'
                  : 'Add to Garage'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
