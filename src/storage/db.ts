import Dexie, { type EntityTable } from 'dexie';
import type { ModEntry, StoredUser, Vehicle } from '../types/models';

export class BuckMyRideDB extends Dexie {
  users!: EntityTable<StoredUser, 'id'>;
  vehicles!: EntityTable<Vehicle, 'id'>;
  modEntries!: EntityTable<ModEntry, 'id'>;

  constructor(dbName = 'BuckMyRideDB') {
    super(dbName);
    this.version(1).stores({
      users: 'id, &email, createdAt',
      vehicles: 'id, userId, createdAt, updatedAt',
      modEntries: 'id, vehicleId, userId, status, kind, date, price, createdAt',
    });
  }
}

export const defaultDb = new BuckMyRideDB();
