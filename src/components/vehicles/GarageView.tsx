import {
  ArrowRight,
  Car,
  CheckCircle2,
  Clock,
  Edit3,
  Plus,
  Trash2,
  Wrench,
} from 'lucide-react';
import type { ModEntry, Vehicle } from '../../types/models';
import { summarizeSpendByCurrency } from '../../utils/currency';

interface GarageViewProps {
  displayName: string;
  vehicles: Vehicle[];
  allEntries: ModEntry[];
  onSelectVehicle: (vehicleId: string) => void;
  onAddVehicle: () => void;
  onEditVehicle: (vehicle: Vehicle) => void;
  onRemoveVehicle: (vehicle: Vehicle) => void;
}

export function GarageView({
  displayName,
  vehicles,
  allEntries,
  onSelectVehicle,
  onAddVehicle,
  onEditVehicle,
  onRemoveVehicle,
}: GarageViewProps) {
  const totalSpend = summarizeSpendByCurrency(allEntries);
  const doneCount = allEntries.filter((e) => e.status === 'done').length;
  const inProgressCount = allEntries.filter((e) => e.status === 'in-progress').length;

  return (
    <div className="space-y-6">
      {/* Garage Hero Summary */}
      <section className="rounded-3xl border border-white/10 bg-gradient-to-br from-[#141a29] via-[#101521] to-[#0c101a] p-5 shadow-xl sm:p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-widest text-amber-400">
              Your Local Garage
            </p>
            <h2 className="mt-1 text-2xl font-extrabold tracking-tight text-white sm:text-3xl">
              Welcome back, {displayName}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              Select a vehicle to log repairs, track mods, parts &amp; garage receipts.
            </p>
          </div>
          <button
            type="button"
            onClick={onAddVehicle}
            className="inline-flex items-center justify-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400 active:scale-[0.98]"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Add Vehicle
          </button>
        </div>

        {/* Stats Strip */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <span className="text-xs text-slate-400">Vehicles</span>
            <p className="mt-1 text-xl font-bold text-white">{vehicles.length}</p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <span className="text-xs text-slate-400">Total Logs</span>
            <p className="mt-1 text-xl font-bold text-white">{allEntries.length}</p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <span className="text-xs text-slate-400">Done / Active</span>
            <p className="mt-1 text-xl font-bold text-white">
              <span className="text-emerald-400">{doneCount}</span>
              <span className="mx-1 text-slate-600">/</span>
              <span className="text-sky-400">{inProgressCount}</span>
            </p>
          </div>
          <div className="rounded-2xl border border-white/5 bg-white/[0.03] p-3.5">
            <span className="text-xs text-slate-400">Total Spend</span>
            <div className="mt-1 flex flex-wrap gap-x-2 gap-y-0.5 text-sm font-bold text-amber-300">
              {totalSpend.length > 0 ? (
                totalSpend.map((t) => <span key={t.currency}>{t.formatted}</span>)
              ) : (
                <span className="text-slate-500">—</span>
              )}
            </div>
          </div>
        </div>
      </section>

      {/* Vehicles Grid */}
      {vehicles.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-3xl border border-dashed border-white/15 bg-[#111520]/60 px-6 py-16 text-center">
          <div className="mb-4 flex h-16 w-16 items-center justify-center rounded-3xl bg-amber-500/10 text-amber-400">
            <Car className="h-8 w-8" />
          </div>
          <h3 className="text-lg font-bold text-white">Your garage is empty</h3>
          <p className="mt-1.5 max-w-sm text-sm text-slate-400">
            Add your first ride with a background picture, make, model, and year to start tracking
            modifications and repairs.
          </p>
          <button
            type="button"
            onClick={onAddVehicle}
            className="mt-6 inline-flex items-center gap-2 rounded-2xl bg-amber-500 px-5 py-3 text-sm font-bold text-slate-950 shadow-lg shadow-amber-500/20 transition hover:bg-amber-400"
          >
            <Plus className="h-4 w-4 stroke-[2.5]" />
            Set Up First Vehicle
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
          {vehicles.map((vehicle) => {
            const entries = allEntries.filter((e) => e.vehicleId === vehicle.id);
            const spend = summarizeSpendByCurrency(entries);
            const todo = entries.filter((e) => e.status === 'to-do').length;
            const active = entries.filter((e) => e.status === 'in-progress').length;
            const done = entries.filter((e) => e.status === 'done').length;

            return (
              <article
                key={vehicle.id}
                className="group relative overflow-hidden rounded-3xl border border-white/10 bg-[#111520] shadow-lg transition hover:border-amber-500/40"
              >
                {/* Background Image Header */}
                <div
                  onClick={() => onSelectVehicle(vehicle.id)}
                  className="relative h-48 cursor-pointer overflow-hidden bg-gradient-to-br from-slate-800 via-[#151c2c] to-[#0b0e16]"
                >
                  {vehicle.imageDataUrl ? (
                    <img
                      src={vehicle.imageDataUrl}
                      alt={vehicle.name}
                      className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
                    />
                  ) : (
                    <div className="flex h-full w-full items-center justify-center opacity-25">
                      <Car className="h-20 w-20 text-amber-400" />
                    </div>
                  )}
                  <div className="absolute inset-0 bg-gradient-to-t from-[#111520] via-[#111520]/45 to-black/25" />

                  {/* Action Buttons */}
                  <div
                    className="absolute right-3 top-3 flex items-center gap-1.5"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onEditVehicle(vehicle)}
                      className="rounded-xl bg-black/60 p-2 text-slate-200 backdrop-blur transition hover:bg-black/85 hover:text-amber-300"
                      title="Edit vehicle"
                      aria-label={`Edit ${vehicle.name}`}
                    >
                      <Edit3 className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => onRemoveVehicle(vehicle)}
                      className="rounded-xl bg-black/60 p-2 text-slate-200 backdrop-blur transition hover:bg-rose-600/90 hover:text-white"
                      title="Remove vehicle"
                      aria-label={`Remove ${vehicle.name}`}
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  {/* Year Pill */}
                  <div className="absolute left-3 top-3">
                    <span className="rounded-lg bg-black/60 px-2.5 py-1 text-xs font-bold text-amber-300 backdrop-blur">
                      {vehicle.year}
                    </span>
                  </div>

                  {/* Vehicle Title over scrim */}
                  <div className="absolute bottom-3 left-4 right-4">
                    <h3 className="truncate text-xl font-extrabold text-white">{vehicle.name}</h3>
                    <p className="truncate text-sm font-medium text-slate-300">
                      {vehicle.make} {vehicle.model}
                    </p>
                  </div>
                </div>

                {/* Card Footer */}
                <div
                  onClick={() => onSelectVehicle(vehicle.id)}
                  className="cursor-pointer space-y-3 p-4"
                >
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className="inline-flex items-center gap-1 rounded-lg bg-amber-500/10 px-2 py-1 font-medium text-amber-300">
                      <Clock className="h-3 w-3" /> {todo} To-Do
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-sky-500/10 px-2 py-1 font-medium text-sky-300">
                      <Wrench className="h-3 w-3" /> {active} In-Progress
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-500/10 px-2 py-1 font-medium text-emerald-300">
                      <CheckCircle2 className="h-3 w-3" /> {done} Done
                    </span>
                  </div>

                  <div className="flex items-center justify-between border-t border-white/5 pt-3">
                    <div>
                      <span className="block text-[11px] uppercase tracking-wider text-slate-500">
                        Build Spend
                      </span>
                      <div className="flex flex-wrap gap-x-2 text-sm font-bold text-slate-100">
                        {spend.length > 0 ? (
                          spend.map((s) => <span key={s.currency}>{s.formatted}</span>)
                        ) : (
                          <span className="text-slate-500">No logs yet</span>
                        )}
                      </div>
                    </div>

                    <span className="inline-flex items-center gap-1 rounded-xl bg-white/5 px-3 py-1.5 text-xs font-semibold text-amber-300 transition group-hover:bg-amber-500 group-hover:text-slate-950">
                      Open Build
                      <ArrowRight className="h-3.5 w-3.5" />
                    </span>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
