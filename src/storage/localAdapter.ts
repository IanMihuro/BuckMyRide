import type {
  AccountExportPayload,
  CreateModEntryInput,
  CreateVehicleInput,
  CurrencyCode,
  EntryCategory,
  ModEntry,
  PriceQuote,
  SignInInput,
  SignUpInput,
  StorageAdapter,
  StoredUser,
  UpdateModEntryInput,
  UpdateVehicleInput,
  UserProfile,
  Vehicle,
} from '../types/models';
import { getLowestQuoteEstimate } from '../utils/quotes';
import { generateId, generateSalt, hashPassword, verifyPassword } from './crypto';
import { BuckMyRideDB, defaultDb } from './db';

const SESSION_KEY = 'buckmyride_session_user_id';

function sanitizeQuotes(raw: PriceQuote[] | undefined, fallbackCurrency: CurrencyCode): PriceQuote[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .map((q) => ({
      id: q.id?.trim() || generateId(),
      vendor: String(q.vendor ?? '').trim(),
      price: Number.isFinite(Number(q.price)) ? Math.max(0, Number(q.price)) : 0,
      currency: q.currency || fallbackCurrency,
      note: q.note ? String(q.note).trim() : undefined,
    }))
    .filter((q) => q.vendor.length > 0);
}

function normalizeCategory(raw: unknown): EntryCategory {
  if (raw === 'part' || raw === 'labour' || raw === 'other') {
    return raw;
  }
  return 'other';
}

function normalizeEntry(entry: ModEntry): ModEntry {
  return {
    ...entry,
    category: normalizeCategory(entry.category),
    quotes: Array.isArray(entry.quotes) ? entry.quotes : [],
    selectedQuoteId: entry.selectedQuoteId ?? null,
  };
}

function toPublicProfile(user: StoredUser): UserProfile {
  return {
    id: user.id,
    email: user.email,
    displayName: user.displayName,
    defaultCurrency: user.defaultCurrency,
    createdAt: user.createdAt,
  };
}

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

export class LocalIndexedDBAdapter implements StorageAdapter {
  readonly mode = 'local' as const;
  private db: BuckMyRideDB;
  private sessionStorageKey: string;
  private memorySessionUserId: string | null = null;

  constructor(db: BuckMyRideDB = defaultDb, sessionStorageKey = SESSION_KEY) {
    this.db = db;
    this.sessionStorageKey = sessionStorageKey;
  }

  private getSessionUserId(): string | null {
    if (typeof window !== 'undefined' && window.localStorage) {
      return window.localStorage.getItem(this.sessionStorageKey);
    }
    return this.memorySessionUserId;
  }

  private setSessionUserId(userId: string | null): void {
    this.memorySessionUserId = userId;
    if (typeof window !== 'undefined' && window.localStorage) {
      if (userId) {
        window.localStorage.setItem(this.sessionStorageKey, userId);
      } else {
        window.localStorage.removeItem(this.sessionStorageKey);
      }
    }
  }

  async signUp(input: SignUpInput): Promise<UserProfile> {
    const email = normalizeEmail(input.email);
    const displayName = input.displayName.trim();

    if (!displayName) {
      throw new Error('Please enter your name or handle.');
    }
    if (!email || !email.includes('@')) {
      throw new Error('Please enter a valid email address.');
    }
    if (input.password.length < 6) {
      throw new Error('Password must be at least 6 characters.');
    }

    const existing = await this.db.users.where('email').equals(email).first();
    if (existing) {
      throw new Error('An account with this email already exists on this device.');
    }

    const salt = generateSalt();
    const passwordHash = await hashPassword(input.password, salt);
    const now = new Date().toISOString();

    const user: StoredUser = {
      id: generateId(),
      email,
      displayName,
      defaultCurrency: input.defaultCurrency,
      passwordHash,
      salt,
      createdAt: now,
    };

    await this.db.users.add(user);
    this.setSessionUserId(user.id);
    return toPublicProfile(user);
  }

  async signIn(input: SignInInput): Promise<UserProfile> {
    const email = normalizeEmail(input.email);
    const user = await this.db.users.where('email').equals(email).first();

    if (!user) {
      throw new Error('No local account found with that email.');
    }

    const valid = await verifyPassword(input.password, user.salt, user.passwordHash);
    if (!valid) {
      throw new Error('Incorrect password. Please try again.');
    }

    this.setSessionUserId(user.id);
    return toPublicProfile(user);
  }

  async signOut(): Promise<void> {
    this.setSessionUserId(null);
  }

  async getCurrentUser(): Promise<UserProfile | null> {
    const userId = this.getSessionUserId();
    if (!userId) return null;

    const user = await this.db.users.get(userId);
    if (!user) {
      this.setSessionUserId(null);
      return null;
    }

    return toPublicProfile(user);
  }

  async updateUserProfile(
    userId: string,
    patch: Partial<Pick<UserProfile, 'displayName' | 'defaultCurrency'>>
  ): Promise<UserProfile> {
    const existing = await this.db.users.get(userId);
    if (!existing) {
      throw new Error('Account not found.');
    }

    const updated: StoredUser = {
      ...existing,
      displayName: patch.displayName?.trim() || existing.displayName,
      defaultCurrency: patch.defaultCurrency ?? existing.defaultCurrency,
    };

    await this.db.users.put(updated);
    return toPublicProfile(updated);
  }

  async deleteAccountAndData(userId: string): Promise<void> {
    await this.db.transaction('rw', [this.db.users, this.db.vehicles, this.db.modEntries], async () => {
      await this.db.modEntries.where('userId').equals(userId).delete();
      await this.db.vehicles.where('userId').equals(userId).delete();
      await this.db.users.delete(userId);
    });

    if (this.getSessionUserId() === userId) {
      this.setSessionUserId(null);
    }
  }

  async listVehicles(userId: string): Promise<Vehicle[]> {
    const vehicles = await this.db.vehicles.where('userId').equals(userId).toArray();
    return vehicles.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  async getVehicle(userId: string, vehicleId: string): Promise<Vehicle | null> {
    const vehicle = await this.db.vehicles.get(vehicleId);
    if (!vehicle || vehicle.userId !== userId) return null;
    return vehicle;
  }

  async createVehicle(userId: string, input: CreateVehicleInput): Promise<Vehicle> {
    const now = new Date().toISOString();
    const vehicle: Vehicle = {
      id: generateId(),
      userId,
      name: input.name.trim(),
      make: input.make.trim(),
      model: input.model.trim(),
      year: Number(input.year),
      imageDataUrl: input.imageDataUrl,
      createdAt: now,
      updatedAt: now,
    };

    await this.db.vehicles.add(vehicle);
    return vehicle;
  }

  async updateVehicle(
    userId: string,
    vehicleId: string,
    patch: UpdateVehicleInput
  ): Promise<Vehicle> {
    const existing = await this.getVehicle(userId, vehicleId);
    if (!existing) {
      throw new Error('Vehicle not found.');
    }

    const updated: Vehicle = {
      ...existing,
      name: patch.name !== undefined ? patch.name.trim() : existing.name,
      make: patch.make !== undefined ? patch.make.trim() : existing.make,
      model: patch.model !== undefined ? patch.model.trim() : existing.model,
      year: patch.year !== undefined ? Number(patch.year) : existing.year,
      imageDataUrl: patch.imageDataUrl !== undefined ? patch.imageDataUrl : existing.imageDataUrl,
      updatedAt: new Date().toISOString(),
    };

    await this.db.vehicles.put(updated);
    return updated;
  }

  async deleteVehicle(userId: string, vehicleId: string): Promise<void> {
    const existing = await this.getVehicle(userId, vehicleId);
    if (!existing) return;

    await this.db.transaction('rw', [this.db.vehicles, this.db.modEntries], async () => {
      await this.db.modEntries
        .where('vehicleId')
        .equals(vehicleId)
        .and((e) => e.userId === userId)
        .delete();
      await this.db.vehicles.delete(vehicleId);
    });
  }

  async listModEntries(userId: string, vehicleId?: string): Promise<ModEntry[]> {
    let entries: ModEntry[];
    if (vehicleId) {
      entries = await this.db.modEntries
        .where('vehicleId')
        .equals(vehicleId)
        .and((e) => e.userId === userId)
        .toArray();
    } else {
      entries = await this.db.modEntries.where('userId').equals(userId).toArray();
    }

    return entries
      .map(normalizeEntry)
      .sort(
        (a, b) => b.date.localeCompare(a.date) || b.createdAt.localeCompare(a.createdAt)
      );
  }

  async createModEntry(userId: string, input: CreateModEntryInput): Promise<ModEntry> {
    const vehicle = await this.getVehicle(userId, input.vehicleId);
    if (!vehicle) {
      throw new Error('Selected vehicle was not found.');
    }

    const now = new Date().toISOString();
    const quotes = sanitizeQuotes(input.quotes, input.currency);
    let selectedQuoteId = input.selectedQuoteId ?? null;
    let price = Number.isFinite(input.price) ? Math.max(0, input.price) : 0;
    let currency = input.currency;
    let garage = input.garage.trim();

    if (quotes.length > 0) {
      if (input.status === 'to-do') {
        selectedQuoteId = null;
        if (price === 0) {
          const estimate = getLowestQuoteEstimate(quotes, currency);
          if (estimate) {
            price = estimate.price;
            currency = estimate.currency;
          }
        }
      } else {
        const chosen = quotes.find((q) => q.id === selectedQuoteId);
        if (!chosen) {
          throw new Error(
            'Please select one of your listed vendor/price quotes before setting status to In-Progress or Done.'
          );
        }
        selectedQuoteId = chosen.id;
        price = chosen.price;
        currency = chosen.currency;
        garage = chosen.vendor;
      }
    } else {
      selectedQuoteId = null;
    }

    const entry: ModEntry = {
      id: generateId(),
      vehicleId: input.vehicleId,
      userId,
      title: input.title.trim(),
      kind: input.kind,
      category: normalizeCategory(input.category),
      status: input.status,
      price,
      currency,
      garage,
      parts: input.parts.map((p) => p.trim()).filter(Boolean),
      notes: input.notes.trim(),
      date: input.date || now.slice(0, 10),
      quotes,
      selectedQuoteId,
      createdAt: now,
      updatedAt: now,
    };

    await this.db.modEntries.add(entry);
    return entry;
  }

  async updateModEntry(
    userId: string,
    entryId: string,
    patch: UpdateModEntryInput
  ): Promise<ModEntry> {
    const rawExisting = await this.db.modEntries.get(entryId);
    if (!rawExisting || rawExisting.userId !== userId) {
      throw new Error('Entry not found.');
    }
    const existing = normalizeEntry(rawExisting);

    const nextStatus = patch.status ?? existing.status;
    let nextCurrency = patch.currency ?? existing.currency;
    const nextQuotes =
      patch.quotes !== undefined
        ? sanitizeQuotes(patch.quotes, nextCurrency)
        : existing.quotes;
    let nextSelectedQuoteId =
      patch.selectedQuoteId !== undefined
        ? patch.selectedQuoteId
        : existing.selectedQuoteId;
    let nextPrice =
      patch.price !== undefined && Number.isFinite(patch.price)
        ? Math.max(0, patch.price)
        : existing.price;
    let nextGarage =
      patch.garage !== undefined ? patch.garage.trim() : existing.garage;

    if (nextQuotes.length > 0) {
      if (nextStatus === 'to-do') {
        nextSelectedQuoteId = null;
        const estimate = getLowestQuoteEstimate(nextQuotes, nextCurrency);
        if (estimate) {
          const prevEstimate =
            existing.quotes.length > 0
              ? getLowestQuoteEstimate(existing.quotes, existing.currency)
              : null;
          const wasAutoEstimated =
            patch.price === undefined &&
            (existing.price === 0 ||
              (prevEstimate !== null &&
                existing.price === prevEstimate.price &&
                existing.currency === prevEstimate.currency));

          if (nextPrice === 0 || wasAutoEstimated) {
            nextPrice = estimate.price;
            nextCurrency = estimate.currency;
          }
        }
      } else {
        const chosen = nextQuotes.find((q) => q.id === nextSelectedQuoteId);
        if (!chosen) {
          throw new Error(
            'Please select one of your listed vendor/price quotes before setting status to In-Progress or Done.'
          );
        }
        nextSelectedQuoteId = chosen.id;
        nextPrice = chosen.price;
        nextCurrency = chosen.currency;
        nextGarage = chosen.vendor;
      }
    } else {
      nextSelectedQuoteId = null;
    }

    const updated: ModEntry = {
      ...existing,
      title: patch.title !== undefined ? patch.title.trim() : existing.title,
      kind: patch.kind ?? existing.kind,
      category:
        patch.category !== undefined ? normalizeCategory(patch.category) : existing.category,
      status: nextStatus,
      price: nextPrice,
      currency: nextCurrency,
      garage: nextGarage,
      parts:
        patch.parts !== undefined
          ? patch.parts.map((p) => p.trim()).filter(Boolean)
          : existing.parts,
      notes: patch.notes !== undefined ? patch.notes.trim() : existing.notes,
      date: patch.date ?? existing.date,
      quotes: nextQuotes,
      selectedQuoteId: nextSelectedQuoteId,
      updatedAt: new Date().toISOString(),
    };

    await this.db.modEntries.put(updated);
    return updated;
  }

  async deleteModEntry(userId: string, entryId: string): Promise<void> {
    const existing = await this.db.modEntries.get(entryId);
    if (!existing || existing.userId !== userId) return;
    await this.db.modEntries.delete(entryId);
  }

  async exportUserData(userId: string): Promise<AccountExportPayload> {
    const user = await this.db.users.get(userId);
    if (!user) {
      throw new Error('Account not found.');
    }

    const [vehicles, modEntries] = await Promise.all([
      this.listVehicles(userId),
      this.listModEntries(userId),
    ]);

    return {
      version: 1,
      app: 'BuckMyRide',
      exportedAt: new Date().toISOString(),
      user: {
        displayName: user.displayName,
        email: user.email,
        defaultCurrency: user.defaultCurrency,
      },
      vehicles,
      modEntries,
    };
  }

  async importUserData(
    userId: string,
    payload: AccountExportPayload,
    mode: 'merge' | 'replace'
  ): Promise<{ vehiclesImported: number; entriesImported: number }> {
    if (!payload || payload.app !== 'BuckMyRide' || !Array.isArray(payload.vehicles)) {
      throw new Error('Invalid BuckMyRide backup file.');
    }

    const now = new Date().toISOString();
    // Remap IDs so importing from another device or friend never collides with existing IDs
    const vehicleIdMap = new Map<string, string>();

    const sanitizedVehicles: Vehicle[] = payload.vehicles.map((v) => {
      const newId = mode === 'replace' ? v.id || generateId() : generateId();
      vehicleIdMap.set(v.id, newId);
      return {
        id: newId,
        userId,
        name: String(v.name || 'Imported Vehicle').trim(),
        make: String(v.make || '').trim(),
        model: String(v.model || '').trim(),
        year: Number(v.year) || new Date().getFullYear(),
        imageDataUrl: typeof v.imageDataUrl === 'string' ? v.imageDataUrl : null,
        createdAt: v.createdAt || now,
        updatedAt: now,
      };
    });

    const sanitizedEntries: ModEntry[] = (payload.modEntries ?? [])
      .filter((e) => vehicleIdMap.has(e.vehicleId))
      .map((e) => {
        const entryCurrency = e.currency || 'USD';
        const rawQuotes = sanitizeQuotes(e.quotes, entryCurrency);
        const quoteIdMap = new Map<string, string>();
        const remappedQuotes = rawQuotes.map((q) => {
          const nextQId = mode === 'replace' ? q.id : generateId();
          quoteIdMap.set(q.id, nextQId);
          return { ...q, id: nextQId };
        });
        const remappedSelectedId =
          e.selectedQuoteId && quoteIdMap.has(e.selectedQuoteId)
            ? quoteIdMap.get(e.selectedQuoteId)!
            : null;

        return {
          id: mode === 'replace' ? e.id || generateId() : generateId(),
          vehicleId: vehicleIdMap.get(e.vehicleId)!,
          userId,
          title: String(e.title || 'Untitled Entry').trim(),
          kind: e.kind === 'repair' ? 'repair' : 'modification',
          category: normalizeCategory(e.category),
          status:
            e.status === 'done' || e.status === 'in-progress' || e.status === 'to-do'
              ? e.status
              : 'to-do',
          price: Number.isFinite(Number(e.price)) ? Math.max(0, Number(e.price)) : 0,
          currency: entryCurrency,
          garage: String(e.garage || '').trim(),
          parts: Array.isArray(e.parts)
            ? e.parts.map((p) => String(p).trim()).filter(Boolean)
            : [],
          notes: String(e.notes || '').trim(),
          date: e.date || now.slice(0, 10),
          quotes: remappedQuotes,
          selectedQuoteId: remappedSelectedId,
          createdAt: e.createdAt || now,
          updatedAt: now,
        };
      });

    await this.db.transaction('rw', [this.db.vehicles, this.db.modEntries], async () => {
      if (mode === 'replace') {
        await this.db.modEntries.where('userId').equals(userId).delete();
        await this.db.vehicles.where('userId').equals(userId).delete();
      }
      if (sanitizedVehicles.length > 0) {
        await this.db.vehicles.bulkPut(sanitizedVehicles);
      }
      if (sanitizedEntries.length > 0) {
        await this.db.modEntries.bulkPut(sanitizedEntries);
      }
    });

    return {
      vehiclesImported: sanitizedVehicles.length,
      entriesImported: sanitizedEntries.length,
    };
  }
}

export const storageAdapter: StorageAdapter = new LocalIndexedDBAdapter();
