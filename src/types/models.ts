export type CurrencyCode =
  | 'USD'
  | 'KES'
  | 'GBP'
  | 'EUR'
  | 'CAD'
  | 'AUD'
  | 'JPY'
  | 'ZAR'
  | 'UGX'
  | 'TZS'
  | 'NGN'
  | 'AED';

export type ModStatus = 'to-do' | 'in-progress' | 'done';

export type EntryKind = 'modification' | 'repair';

export type EntryCategory = 'part' | 'labour' | 'other';

export interface UserProfile {
  id: string;
  email: string;
  displayName: string;
  defaultCurrency: CurrencyCode;
  createdAt: string;
}

export interface StoredUser extends UserProfile {
  passwordHash: string;
  salt: string;
}

export interface Vehicle {
  id: string;
  userId: string;
  name: string;
  make: string;
  model: string;
  year: number;
  imageDataUrl: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface PriceQuote {
  id: string;
  vendor: string;
  price: number;
  currency: CurrencyCode;
  note?: string;
}

export interface ModEntry {
  id: string;
  vehicleId: string;
  userId: string;
  title: string;
  kind: EntryKind;
  category: EntryCategory;
  status: ModStatus;
  price: number;
  currency: CurrencyCode;
  garage: string;
  parts: string[];
  notes: string;
  date: string; // YYYY-MM-DD
  quotes: PriceQuote[];
  selectedQuoteId: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface CreateVehicleInput {
  name: string;
  make: string;
  model: string;
  year: number;
  imageDataUrl: string | null;
}

export interface UpdateVehicleInput {
  name?: string;
  make?: string;
  model?: string;
  year?: number;
  imageDataUrl?: string | null;
}

export interface CreateModEntryInput {
  vehicleId: string;
  title: string;
  kind: EntryKind;
  category?: EntryCategory;
  status: ModStatus;
  price: number;
  currency: CurrencyCode;
  garage: string;
  parts: string[];
  notes: string;
  date: string;
  quotes?: PriceQuote[];
  selectedQuoteId?: string | null;
}

export interface UpdateModEntryInput {
  title?: string;
  kind?: EntryKind;
  category?: EntryCategory;
  status?: ModStatus;
  price?: number;
  currency?: CurrencyCode;
  garage?: string;
  parts?: string[];
  notes?: string;
  date?: string;
  quotes?: PriceQuote[];
  selectedQuoteId?: string | null;
}

export type SortOption = 'date-desc' | 'date-asc' | 'price-desc' | 'price-asc';

export interface ModFilterState {
  status: ModStatus | 'all';
  kind: EntryKind | 'all';
  category: EntryCategory | 'all';
  minPrice: string;
  maxPrice: string;
  currency: CurrencyCode | 'all';
  garage: string;
  partQuery: string;
  searchQuery: string;
  sortBy: SortOption;
}

export interface AccountExportPayload {
  version: 1;
  app: 'BuckMyRide';
  exportedAt: string;
  user: {
    displayName: string;
    email: string;
    defaultCurrency: CurrencyCode;
  };
  vehicles: Vehicle[];
  modEntries: ModEntry[];
}

export interface SignUpInput {
  displayName: string;
  email: string;
  password: string;
  defaultCurrency: CurrencyCode;
}

export interface SignInInput {
  email: string;
  password: string;
}

/**
 * Cloud-ready persistence contract.
 * V1 is implemented by LocalIndexedDBAdapter (Dexie + Web Crypto).
 * Future cloud sync (Supabase / Firebase) can implement this same interface.
 */
export interface StorageAdapter {
  readonly mode: 'local' | 'cloud';

  // Auth & Account
  signUp(input: SignUpInput): Promise<UserProfile>;
  signIn(input: SignInInput): Promise<UserProfile>;
  signOut(): Promise<void>;
  getCurrentUser(): Promise<UserProfile | null>;
  updateUserProfile(
    userId: string,
    patch: Partial<Pick<UserProfile, 'displayName' | 'defaultCurrency'>>
  ): Promise<UserProfile>;
  deleteAccountAndData(userId: string): Promise<void>;

  // Vehicles
  listVehicles(userId: string): Promise<Vehicle[]>;
  getVehicle(userId: string, vehicleId: string): Promise<Vehicle | null>;
  createVehicle(userId: string, input: CreateVehicleInput): Promise<Vehicle>;
  updateVehicle(userId: string, vehicleId: string, patch: UpdateVehicleInput): Promise<Vehicle>;
  deleteVehicle(userId: string, vehicleId: string): Promise<void>;

  // Repairs & Modifications
  listModEntries(userId: string, vehicleId?: string): Promise<ModEntry[]>;
  createModEntry(userId: string, input: CreateModEntryInput): Promise<ModEntry>;
  updateModEntry(userId: string, entryId: string, patch: UpdateModEntryInput): Promise<ModEntry>;
  deleteModEntry(userId: string, entryId: string): Promise<void>;

  // Portability (Backup / Restore / Share)
  exportUserData(userId: string): Promise<AccountExportPayload>;
  importUserData(
    userId: string,
    payload: AccountExportPayload,
    mode: 'merge' | 'replace'
  ): Promise<{ vehiclesImported: number; entriesImported: number }>;
}
