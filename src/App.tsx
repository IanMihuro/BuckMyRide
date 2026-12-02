import { Car, CheckCircle2, LogOut, Plus, Settings, User as UserIcon } from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { AuthScreen } from './components/auth/AuthScreen';
import { ConfirmDialog } from './components/common/ConfirmDialog';
import { AppFooter } from './components/layout/AppFooter';
import { ProfileSettingsModal } from './components/layout/ProfileSettingsModal';
import { ModFormModal } from './components/mods/ModFormModal';
import { SelectQuoteModal } from './components/mods/SelectQuoteModal';
import { VehicleDetailView } from './components/mods/VehicleDetailView';
import { GarageView } from './components/vehicles/GarageView';
import { VehicleFormModal } from './components/vehicles/VehicleFormModal';
import { AuthProvider, useAuth } from './context/AuthContext';
import { storageAdapter } from './storage/localAdapter';
import type {
  CreateModEntryInput,
  CreateVehicleInput,
  ModEntry,
  ModStatus,
  PriceQuote,
  Vehicle,
} from './types/models';
import { getUniqueGarages, getUniqueParts } from './utils/filters';

function BuckMyRideApp() {
  const { user, loading, signOut, deleteAccountAndData } = useAuth();

  const [vehicles, setVehicles] = useState<Vehicle[]>([]);
  const [entries, setEntries] = useState<ModEntry[]>([]);
  const [dataLoading, setDataLoading] = useState(false);
  const [selectedVehicleId, setSelectedVehicleId] = useState<string | null>(null);

  // Modals
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState<Vehicle | null>(null);
  const [modModalOpen, setModModalOpen] = useState(false);
  const [editingEntry, setEditingEntry] = useState<ModEntry | null>(null);
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Confirm dialogs & Quote selection
  const [vehicleToDelete, setVehicleToDelete] = useState<Vehicle | null>(null);
  const [entryToDelete, setEntryToDelete] = useState<ModEntry | null>(null);
  const [confirmDeleteAccount, setConfirmDeleteAccount] = useState(false);
  const [quoteSelection, setQuoteSelection] = useState<{
    entry: ModEntry;
    targetStatus: Exclude<ModStatus, 'to-do'>;
  } | null>(null);

  // Toast notification
  const [toast, setToast] = useState<string | null>(null);

  const notify = useCallback((message: string) => {
    setToast(message);
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  const loadUserData = useCallback(async () => {
    if (!user) {
      setVehicles([]);
      setEntries([]);
      setSelectedVehicleId(null);
      return;
    }
    setDataLoading(true);
    try {
      const [v, m] = await Promise.all([
        storageAdapter.listVehicles(user.id),
        storageAdapter.listModEntries(user.id),
      ]);
      setVehicles(v);
      setEntries(m);
    } finally {
      setDataLoading(false);
    }
  }, [user]);

  useEffect(() => {
    void loadUserData();
  }, [loadUserData]);

  const selectedVehicle = useMemo(
    () => vehicles.find((v) => v.id === selectedVehicleId) ?? null,
    [vehicles, selectedVehicleId]
  );

  const selectedVehicleEntries = useMemo(
    () =>
      selectedVehicle
        ? entries.filter((e) => e.vehicleId === selectedVehicle.id)
        : [],
    [entries, selectedVehicle]
  );

  const allKnownGarages = useMemo(() => getUniqueGarages(entries), [entries]);
  const allKnownParts = useMemo(() => getUniqueParts(entries), [entries]);

  // Vehicle Handlers
  const handleSaveVehicle = async (data: CreateVehicleInput) => {
    if (!user) return;
    if (editingVehicle) {
      const updated = await storageAdapter.updateVehicle(user.id, editingVehicle.id, data);
      setVehicles((prev) => prev.map((v) => (v.id === updated.id ? updated : v)));
      notify(`Updated ${updated.name}`);
    } else {
      const created = await storageAdapter.createVehicle(user.id, data);
      setVehicles((prev) => [created, ...prev]);
      setSelectedVehicleId(created.id);
      notify(`Added ${created.name} to your garage`);
    }
    setEditingVehicle(null);
  };

  const handleConfirmDeleteVehicle = async () => {
    if (!user || !vehicleToDelete) return;
    const target = vehicleToDelete;
    await storageAdapter.deleteVehicle(user.id, target.id);
    setVehicles((prev) => prev.filter((v) => v.id !== target.id));
    setEntries((prev) => prev.filter((e) => e.vehicleId !== target.id));
    if (selectedVehicleId === target.id) {
      setSelectedVehicleId(null);
    }
    setVehicleToDelete(null);
    notify(`Removed ${target.name} and its logs`);
  };

  // Mod / Repair Entry Handlers
  const handleSaveEntry = async (data: CreateModEntryInput) => {
    if (!user) return;
    if (editingEntry) {
      const updated = await storageAdapter.updateModEntry(user.id, editingEntry.id, data);
      setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
      notify(`Updated "${updated.title}"`);
    } else {
      const created = await storageAdapter.createModEntry(user.id, data);
      setEntries((prev) => [created, ...prev]);
      notify(`Saved "${created.title}"`);
    }
    setEditingEntry(null);
  };

  const handleStatusChange = async (entry: ModEntry, status: ModStatus) => {
    if (!user) return;
    const updated = await storageAdapter.updateModEntry(user.id, entry.id, { status });
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
  };

  const handleConfirmQuoteForStatus = async (
    entry: ModEntry,
    targetStatus: Exclude<ModStatus, 'to-do'>,
    quoteId: string
  ) => {
    if (!user) return;
    const updated = await storageAdapter.updateModEntry(user.id, entry.id, {
      status: targetStatus,
      selectedQuoteId: quoteId,
    });
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    setQuoteSelection(null);
    notify(`Locked in ${updated.garage} & marked ${targetStatus === 'done' ? 'Done' : 'In-Progress'}`);
  };

  const handleUpdateQuotes = async (entry: ModEntry, quotes: PriceQuote[]) => {
    if (!user) return;
    const updated = await storageAdapter.updateModEntry(user.id, entry.id, { quotes });
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    notify(quotes.length > (entry.quotes?.length ?? 0) ? 'Quote added' : 'Quote removed');
  };

  const handleSaveNotes = async (entry: ModEntry, notes: string) => {
    if (!user) return;
    const updated = await storageAdapter.updateModEntry(user.id, entry.id, { notes });
    setEntries((prev) => prev.map((e) => (e.id === updated.id ? updated : e)));
    notify('Notes saved');
  };

  const handleConfirmDeleteEntry = async () => {
    if (!user || !entryToDelete) return;
    const target = entryToDelete;
    await storageAdapter.deleteModEntry(user.id, target.id);
    setEntries((prev) => prev.filter((e) => e.id !== target.id));
    setEntryToDelete(null);
    notify(`Deleted "${target.title}"`);
  };

  const handleConfirmDeleteAccount = async () => {
    await deleteAccountAndData();
    setConfirmDeleteAccount(false);
    setSettingsOpen(false);
    setSelectedVehicleId(null);
    setVehicles([]);
    setEntries([]);
  };

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#090b10]">
        <div className="flex flex-col items-center gap-3">
          <div className="h-10 w-10 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
          <p className="text-sm font-medium text-slate-400">Starting BuckMyRide...</p>
        </div>
      </div>
    );
  }

  if (!user) {
    return <AuthScreen />;
  }

  return (
    <div className="automotive-bg flex min-h-screen flex-col pb-20 sm:pb-0">
      {/* Top Navigation Bar */}
      <header className="sticky top-0 z-30 border-b border-white/10 bg-[#090b10]/85 backdrop-blur-xl">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-3 sm:px-6">
          <button
            type="button"
            onClick={() => setSelectedVehicleId(null)}
            className="flex items-center gap-2.5 text-left"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-amber-500/30 bg-amber-500/15 text-amber-400">
              <Car className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-base font-extrabold tracking-tight text-white">
                Buck<span className="text-amber-400">My</span>Ride
              </h1>
              <span className="block text-[10px] font-semibold uppercase tracking-widest text-slate-500">
                {user.defaultCurrency} · Local Garage
              </span>
            </div>
          </button>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setSettingsOpen(true)}
              className="inline-flex items-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-slate-200 transition hover:border-amber-500/40 hover:text-white"
            >
              <Settings className="h-4 w-4 text-amber-400" />
              <span className="hidden sm:inline">{user.displayName}</span>
            </button>
            <button
              type="button"
              onClick={() => void signOut()}
              className="hidden items-center gap-1.5 rounded-xl border border-white/10 bg-white/[0.03] px-3 py-2 text-xs font-semibold text-slate-300 transition hover:border-white/25 hover:text-white sm:inline-flex"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="mx-auto w-full max-w-5xl flex-1 px-4 py-5 sm:px-6 sm:py-7">
        {dataLoading ? (
          <div className="flex items-center justify-center py-20">
            <div className="h-8 w-8 animate-spin rounded-full border-2 border-amber-500 border-t-transparent" />
          </div>
        ) : selectedVehicle ? (
          <VehicleDetailView
            key={selectedVehicle.id}
            vehicle={selectedVehicle}
            entries={selectedVehicleEntries}
            knownGarages={allKnownGarages}
            onBack={() => setSelectedVehicleId(null)}
            onEditVehicle={() => {
              setEditingVehicle(selectedVehicle);
              setVehicleModalOpen(true);
            }}
            onRemoveVehicle={() => setVehicleToDelete(selectedVehicle)}
            onAddEntry={() => {
              setEditingEntry(null);
              setModModalOpen(true);
            }}
            onEditEntry={(entry) => {
              setEditingEntry(entry);
              setModModalOpen(true);
            }}
            onDeleteEntry={(entry) => setEntryToDelete(entry)}
            onStatusChange={handleStatusChange}
            onRequestSelectQuote={(entry, targetStatus) =>
              setQuoteSelection({ entry, targetStatus })
            }
            onUpdateQuotes={handleUpdateQuotes}
            onSaveNotes={handleSaveNotes}
          />
        ) : (
          <GarageView
            displayName={user.displayName}
            vehicles={vehicles}
            allEntries={entries}
            onSelectVehicle={(id) => setSelectedVehicleId(id)}
            onAddVehicle={() => {
              setEditingVehicle(null);
              setVehicleModalOpen(true);
            }}
            onEditVehicle={(vehicle) => {
              setEditingVehicle(vehicle);
              setVehicleModalOpen(true);
            }}
            onRemoveVehicle={(vehicle) => setVehicleToDelete(vehicle)}
          />
        )}
      </main>

      {/* Site Footer */}
      <AppFooter />

      {/* Mobile Bottom Navigation Bar */}
      <nav
        aria-label="Mobile Navigation"
        className="safe-bottom fixed inset-x-0 bottom-0 z-30 border-t border-white/10 bg-[#0d111a]/95 px-4 pt-2 backdrop-blur-xl sm:hidden"
      >
        <div className="mx-auto grid max-w-md grid-cols-3 items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedVehicleId(null)}
            className={`flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold transition ${
              !selectedVehicle ? 'text-amber-400' : 'text-slate-400'
            }`}
          >
            <Car className="h-5 w-5" />
            Garage
          </button>

          <button
            type="button"
            onClick={() => {
              if (selectedVehicle) {
                setEditingEntry(null);
                setModModalOpen(true);
              } else {
                setEditingVehicle(null);
                setVehicleModalOpen(true);
              }
            }}
            className="flex flex-col items-center justify-center gap-0.5 rounded-2xl bg-amber-500 py-2 text-[11px] font-bold text-slate-950 shadow-lg shadow-amber-500/20"
          >
            <Plus className="h-5 w-5 stroke-[2.5]" />
            {selectedVehicle ? 'Add Log' : 'Add Ride'}
          </button>

          <button
            type="button"
            onClick={() => setSettingsOpen(true)}
            className="flex flex-col items-center gap-1 rounded-xl py-1.5 text-[11px] font-semibold text-slate-400 hover:text-white"
          >
            <UserIcon className="h-5 w-5" />
            Account
          </button>
        </div>
      </nav>

      {/* Modals */}
      <VehicleFormModal
        open={vehicleModalOpen}
        editingVehicle={editingVehicle}
        onClose={() => {
          setVehicleModalOpen(false);
          setEditingVehicle(null);
        }}
        onSubmit={handleSaveVehicle}
      />

      {selectedVehicle && (
        <ModFormModal
          open={modModalOpen}
          vehicleId={selectedVehicle.id}
          defaultCurrency={user.defaultCurrency}
          editingEntry={editingEntry}
          knownGarages={allKnownGarages}
          knownParts={allKnownParts}
          onClose={() => {
            setModModalOpen(false);
            setEditingEntry(null);
          }}
          onSubmit={handleSaveEntry}
        />
      )}

      <ProfileSettingsModal
        open={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        onDataImported={loadUserData}
        onRequestDeleteAccount={() => setConfirmDeleteAccount(true)}
        onNotify={notify}
      />

      <SelectQuoteModal
        open={Boolean(quoteSelection)}
        entry={quoteSelection?.entry ?? null}
        targetStatus={quoteSelection?.targetStatus ?? 'in-progress'}
        onConfirm={handleConfirmQuoteForStatus}
        onCancel={() => setQuoteSelection(null)}
      />

      {/* Confirmations */}
      <ConfirmDialog
        open={Boolean(vehicleToDelete)}
        title={`Remove ${vehicleToDelete?.name ?? 'vehicle'}?`}
        description="This permanently removes the vehicle, its background photo, and all saved repairs and modifications linked to it from this device."
        confirmLabel="Remove Vehicle"
        onConfirm={handleConfirmDeleteVehicle}
        onCancel={() => setVehicleToDelete(null)}
      />

      <ConfirmDialog
        open={Boolean(entryToDelete)}
        title={`Delete "${entryToDelete?.title ?? 'entry'}"?`}
        description="This repair/modification record will be permanently removed from your local garage."
        confirmLabel="Delete Entry"
        onConfirm={handleConfirmDeleteEntry}
        onCancel={() => setEntryToDelete(null)}
      />

      <ConfirmDialog
        open={confirmDeleteAccount}
        title="Delete Account & All Data?"
        description="This permanently erases your local BuckMyRide account, every vehicle, uploaded photo, and all repair/modification logs stored in this browser. Download a JSON backup first if you want to keep a copy."
        confirmLabel="Permanently Delete Everything"
        confirmWord="DELETE"
        onConfirm={handleConfirmDeleteAccount}
        onCancel={() => setConfirmDeleteAccount(false)}
      />

      {/* Toast */}
      {toast && (
        <div
          role="status"
          className="fixed bottom-24 left-1/2 z-50 flex -translate-x-1/2 items-center gap-2 rounded-2xl border border-emerald-500/30 bg-[#111520]/95 px-4 py-2.5 text-xs font-semibold text-emerald-300 shadow-2xl backdrop-blur sm:bottom-6"
        >
          <CheckCircle2 className="h-4 w-4 shrink-0" />
          <span>{toast}</span>
        </div>
      )}
    </div>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <BuckMyRideApp />
    </AuthProvider>
  );
}
