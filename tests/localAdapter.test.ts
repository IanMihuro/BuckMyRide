import 'fake-indexeddb/auto';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { BuckMyRideDB } from '../src/storage/db';
import { LocalIndexedDBAdapter } from '../src/storage/localAdapter';

describe('LocalIndexedDBAdapter', () => {
  let db: BuckMyRideDB;
  let adapter: LocalIndexedDBAdapter;

  beforeEach(() => {
    db = new BuckMyRideDB(`BuckMyRideTest_${Math.random().toString(36).slice(2)}`);
    adapter = new LocalIndexedDBAdapter(db, 'test_session_key');
  });

  afterEach(async () => {
    await db.delete();
  });

  it('supports sign up, duplicate email protection, sign out, and sign in', async () => {
    const user = await adapter.signUp({
      displayName: 'Ian',
      email: 'Ian@Example.com',
      password: 'password123',
      defaultCurrency: 'KES',
    });

    expect(user.email).toBe('ian@example.com');
    expect(user.defaultCurrency).toBe('KES');

    // Duplicate email rejected
    await expect(
      adapter.signUp({
        displayName: 'Duplicate',
        email: 'ian@example.com',
        password: 'password123',
        defaultCurrency: 'USD',
      })
    ).rejects.toThrow(/already exists/i);

    expect((await adapter.getCurrentUser())?.id).toBe(user.id);

    await adapter.signOut();
    expect(await adapter.getCurrentUser()).toBeNull();

    // Wrong password rejected
    await expect(
      adapter.signIn({ email: 'ian@example.com', password: 'wrongpassword' })
    ).rejects.toThrow(/incorrect password/i);

    // Valid sign in succeeds
    const signedIn = await adapter.signIn({
      email: 'ian@example.com',
      password: 'password123',
    });
    expect(signedIn.id).toBe(user.id);
  });

  it('creates vehicles and cascades deletion to linked mod entries', async () => {
    const user = await adapter.signUp({
      displayName: 'Driver',
      email: 'driver@buckmyride.app',
      password: 'secret123',
      defaultCurrency: 'USD',
    });

    const car = await adapter.createVehicle(user.id, {
      name: 'Track Miata',
      make: 'Mazda',
      model: 'MX-5',
      year: 2019,
      imageDataUrl: 'data:image/webp;base64,AAAA',
    });

    const mod = await adapter.createModEntry(user.id, {
      vehicleId: car.id,
      title: 'Coilovers',
      kind: 'modification',
      status: 'in-progress',
      price: 1200,
      currency: 'USD',
      garage: 'Apex Garage',
      parts: ['BC Racing BR', 'End Links'],
      notes: 'Corner balance after install',
      date: '2026-11-30',
    });

    expect(mod.parts).toEqual(['BC Racing BR', 'End Links']);

    const updated = await adapter.updateModEntry(user.id, mod.id, {
      status: 'done',
      notes: 'Aligned and corner balanced!',
    });
    expect(updated.status).toBe('done');
    expect(updated.notes).toBe('Aligned and corner balanced!');

    await adapter.deleteVehicle(user.id, car.id);
    expect(await adapter.listVehicles(user.id)).toHaveLength(0);
    expect(await adapter.listModEntries(user.id)).toHaveLength(0);
  });

  it('deletes account and cascades wipe of all vehicles and entries', async () => {
    const user = await adapter.signUp({
      displayName: 'Temp User',
      email: 'temp@buckmyride.app',
      password: 'password123',
      defaultCurrency: 'KES',
    });

    const car = await adapter.createVehicle(user.id, {
      name: 'Forester XT',
      make: 'Subaru',
      model: 'Forester',
      year: 2016,
      imageDataUrl: null,
    });

    await adapter.createModEntry(user.id, {
      vehicleId: car.id,
      title: 'Brake Service',
      kind: 'repair',
      status: 'done',
      price: 25000,
      currency: 'KES',
      garage: 'Nairobi Auto Works',
      parts: ['Brembo Pads', 'Dot 4 Fluid'],
      notes: 'Front + rear',
      date: '2026-11-28',
    });

    await adapter.deleteAccountAndData(user.id);

    expect(await adapter.getCurrentUser()).toBeNull();
    expect(await db.users.count()).toBe(0);
    expect(await db.vehicles.count()).toBe(0);
    expect(await db.modEntries.count()).toBe(0);
  });

  it('exports and imports user data cleanly', async () => {
    const user = await adapter.signUp({
      displayName: 'Backup Tester',
      email: 'backup@buckmyride.app',
      password: 'password123',
      defaultCurrency: 'USD',
    });

    const car = await adapter.createVehicle(user.id, {
      name: 'Civic Type R',
      make: 'Honda',
      model: 'Civic',
      year: 2021,
      imageDataUrl: null,
    });

    await adapter.createModEntry(user.id, {
      vehicleId: car.id,
      title: 'Cold Air Intake',
      kind: 'modification',
      status: 'to-do',
      price: 380,
      currency: 'USD',
      garage: 'DIY',
      parts: ['PRL HVI'],
      notes: 'Order filter cleaner too',
      date: '2026-11-29',
    });

    const exported = await adapter.exportUserData(user.id);
    expect(exported.app).toBe('BuckMyRide');
    expect(exported.vehicles).toHaveLength(1);
    expect(exported.modEntries).toHaveLength(1);

    // Merge import duplicates under remapped IDs without crashing
    const result = await adapter.importUserData(user.id, exported, 'merge');
    expect(result.vehiclesImported).toBe(1);
    expect(result.entriesImported).toBe(1);
    expect(await adapter.listVehicles(user.id)).toHaveLength(2);
    expect(await adapter.listModEntries(user.id)).toHaveLength(2);
  });

  it('compares multiple vendor quotes on To-Do items and requires selecting one for In-Progress / Done', async () => {
    const user = await adapter.signUp({
      displayName: 'Quote Tester',
      email: 'quotes@buckmyride.app',
      password: 'password123',
      defaultCurrency: 'KES',
    });

    const car = await adapter.createVehicle(user.id, {
      name: 'WRX',
      make: 'Subaru',
      model: 'Impreza',
      year: 2018,
      imageDataUrl: null,
    });

    const todo = await adapter.createModEntry(user.id, {
      vehicleId: car.id,
      title: 'Exhaust System',
      kind: 'modification',
      status: 'to-do',
      price: 0,
      currency: 'KES',
      garage: '',
      parts: ['Catback Exhaust'],
      notes: 'Comparing local fabricators',
      date: '2026-11-30',
      quotes: [
        { id: 'q1', vendor: 'Nairobi Exhaust Hub', price: 45000, currency: 'KES', note: 'Stainless' },
        { id: 'q2', vendor: 'Westlands Tuning', price: 38000, currency: 'KES', note: 'Includes tips' },
      ],
    });

    expect(todo.quotes).toHaveLength(2);
    expect(todo.selectedQuoteId).toBeNull();
    // Uses lowest quote as estimate while in To-Do
    expect(todo.price).toBe(38000);
    expect(todo.currency).toBe('KES');

    // Moving to In-Progress without selecting a vendor quote must fail
    await expect(
      adapter.updateModEntry(user.id, todo.id, { status: 'in-progress' })
    ).rejects.toThrow(/select one of your listed vendor/i);

    // Moving to In-Progress WITH a selected quote locks in vendor, price, and currency
    const inProgress = await adapter.updateModEntry(user.id, todo.id, {
      status: 'in-progress',
      selectedQuoteId: 'q1',
    });

    expect(inProgress.status).toBe('in-progress');
    expect(inProgress.selectedQuoteId).toBe('q1');
    expect(inProgress.garage).toBe('Nairobi Exhaust Hub');
    expect(inProgress.price).toBe(45000);
    expect(inProgress.currency).toBe('KES');

    // Moving from In-Progress to Done preserves the chosen vendor quote
    const done = await adapter.updateModEntry(user.id, todo.id, { status: 'done' });
    expect(done.status).toBe('done');
    expect(done.selectedQuoteId).toBe('q1');
    expect(done.garage).toBe('Nairobi Exhaust Hub');
    expect(done.price).toBe(45000);
  });

  it('stores item category (part, labour, other) and preserves explicit budget with quotes', async () => {
    const user = await adapter.signUp({
      displayName: 'Category Tester',
      email: 'category@buckmyride.app',
      password: 'password123',
      defaultCurrency: 'USD',
    });

    const car = await adapter.createVehicle(user.id, {
      name: 'GTI',
      make: 'Volkswagen',
      model: 'Golf GTI',
      year: 2020,
      imageDataUrl: null,
    });

    const labourEntry = await adapter.createModEntry(user.id, {
      vehicleId: car.id,
      title: 'Dyno Tune Session',
      kind: 'modification',
      category: 'labour',
      status: 'to-do',
      price: 500,
      currency: 'USD',
      garage: '',
      parts: [],
      notes: 'Custom stage 2 map',
      date: '2026-12-02',
      quotes: [
        { id: 'q1', vendor: 'EuroTune', price: 650, currency: 'USD' },
        { id: 'q2', vendor: 'BoostLab', price: 580, currency: 'USD' },
      ],
    });

    expect(labourEntry.category).toBe('labour');
    // Explicit target budget (500) is preserved even when quotes are added
    expect(labourEntry.price).toBe(500);

    const updated = await adapter.updateModEntry(user.id, labourEntry.id, {
      category: 'part',
      price: 0,
    });
    expect(updated.category).toBe('part');
    // Clearing price back to 0 falls back to lowest quote estimate (580)
    expect(updated.price).toBe(580);

    const exported = await adapter.exportUserData(user.id);
    expect(exported.modEntries[0].category).toBe('part');
  });
});
