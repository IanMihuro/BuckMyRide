import {
  Check,
  Download,
  HardDrive,
  LogOut,
  Trash2,
  Upload,
  User,
  X,
} from 'lucide-react';
import React, { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import { storageAdapter } from '../../storage/localAdapter';
import type { AccountExportPayload, CurrencyCode } from '../../types/models';
import { CurrencySelect } from '../common/CurrencySelect';

interface ProfileSettingsModalProps {
  open: boolean;
  onClose: () => void;
  onDataImported: () => Promise<void>;
  onRequestDeleteAccount: () => void;
  onNotify: (message: string) => void;
}

export function ProfileSettingsModal({
  open,
  onClose,
  onDataImported,
  onRequestDeleteAccount,
  onNotify,
}: ProfileSettingsModalProps) {
  const { user, updateProfile, signOut } = useAuth();
  const [displayName, setDisplayName] = useState(user?.displayName ?? '');
  const [defaultCurrency, setDefaultCurrency] = useState<CurrencyCode>(
    user?.defaultCurrency ?? 'USD'
  );
  const [saving, setSaving] = useState(false);
  const [importMode, setImportMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open && user) {
      setDisplayName(user.displayName);
      setDefaultCurrency(user.defaultCurrency);
      setError(null);
    }
  }, [open, user]);

  if (!open || !user) return null;

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    try {
      await updateProfile({ displayName, defaultCurrency });
      onNotify('Account preferences saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleExport = async () => {
    try {
      const payload = await storageAdapter.exportUserData(user.id);
      const blob = new Blob([JSON.stringify(payload, null, 2)], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `buckmyride-backup-${new Date().toISOString().slice(0, 10)}.json`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      onNotify('Backup JSON downloaded.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Export failed.');
    }
  };

  const handleImportFile = async (file: File | undefined) => {
    if (!file) return;
    setError(null);
    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as AccountExportPayload;
      const result = await storageAdapter.importUserData(user.id, parsed, importMode);
      await onDataImported();
      onNotify(
        `Imported ${result.vehiclesImported} vehicle(s) and ${result.entriesImported} log(s).`
      );
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not import JSON backup.');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    onClose();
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
              <User className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-white">Account &amp; Local Data</h2>
              <p className="text-xs text-slate-400">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl p-2 text-slate-400 transition hover:bg-white/5 hover:text-white"
            aria-label="Close settings"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <div className="space-y-6 p-5">
          {/* Profile Form */}
          <form onSubmit={handleSaveProfile} className="space-y-4">
            <div>
              <label
                htmlFor="settings-name"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Driver Name
              </label>
              <input
                id="settings-name"
                type="text"
                required
                value={displayName}
                onChange={(e) => setDisplayName(e.target.value)}
                className="w-full rounded-xl border border-white/10 bg-[#090b10] px-3.5 py-2.5 text-sm text-white outline-none focus:border-amber-500/70"
              />
            </div>

            <div>
              <label
                htmlFor="settings-currency"
                className="mb-1.5 block text-xs font-semibold uppercase tracking-wider text-slate-400"
              >
                Default Currency
              </label>
              <CurrencySelect
                id="settings-currency"
                value={defaultCurrency}
                onChange={setDefaultCurrency}
              />
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-amber-500 py-2.5 text-sm font-bold text-slate-950 transition hover:bg-amber-400 disabled:opacity-50"
            >
              <Check className="h-4 w-4" />
              {saving ? 'Saving...' : 'Save Preferences'}
            </button>
          </form>

          {/* Local Backup & Portability */}
          <div className="space-y-3 rounded-2xl border border-white/10 bg-[#090b10]/70 p-4">
            <div className="flex items-center gap-2">
              <HardDrive className="h-4 w-4 text-amber-400" />
              <h3 className="text-sm font-bold text-white">Local Backup &amp; Sharing (JSON)</h3>
            </div>
            <p className="text-xs leading-relaxed text-slate-400">
              All vehicles, photos, and repair logs are stored locally in IndexedDB. Export a JSON
              file to back up your garage, move to another device, or share your build with friends.
            </p>

            <div className="flex items-center gap-2 text-xs">
              <span className="text-slate-400">Import mode:</span>
              <button
                type="button"
                onClick={() => setImportMode('merge')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  importMode === 'merge'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                Merge
              </button>
              <button
                type="button"
                onClick={() => setImportMode('replace')}
                className={`rounded-lg px-2.5 py-1 font-semibold transition ${
                  importMode === 'replace'
                    ? 'bg-amber-500/20 text-amber-200'
                    : 'bg-white/5 text-slate-400 hover:text-white'
                }`}
              >
                Replace Existing
              </button>
            </div>

            <div className="grid grid-cols-2 gap-2 pt-1">
              <button
                type="button"
                onClick={() => void handleExport()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-white transition hover:border-amber-500/40 hover:bg-amber-500/10"
              >
                <Download className="h-4 w-4 text-amber-400" />
                Export JSON
              </button>
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold text-white transition hover:border-sky-500/40 hover:bg-sky-500/10"
              >
                <Upload className="h-4 w-4 text-sky-400" />
                Import JSON
              </button>
              <input
                ref={fileInputRef}
                type="file"
                accept="application/json,.json"
                className="hidden"
                onChange={(e) => {
                  void handleImportFile(e.target.files?.[0]);
                  e.target.value = '';
                }}
              />
            </div>
          </div>

          {error && (
            <div className="rounded-xl border border-rose-500/30 bg-rose-500/10 px-3.5 py-2.5 text-xs font-medium text-rose-300">
              {error}
            </div>
          )}

          {/* Session & Danger Zone */}
          <div className="space-y-2.5 border-t border-white/10 pt-4">
            <button
              type="button"
              onClick={() => void handleSignOut()}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.03] py-2.5 text-sm font-semibold text-slate-200 transition hover:bg-white/10"
            >
              <LogOut className="h-4 w-4" />
              Sign Out
            </button>

            <button
              type="button"
              onClick={onRequestDeleteAccount}
              className="flex w-full items-center justify-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 py-2.5 text-sm font-semibold text-rose-300 transition hover:bg-rose-600 hover:text-white"
            >
              <Trash2 className="h-4 w-4" />
              Delete Account &amp; All Local Data
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
