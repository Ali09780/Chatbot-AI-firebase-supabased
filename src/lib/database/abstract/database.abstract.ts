import type { DatabaseFilter, FindOptions } from "../database.types";

/**
 * Database-independent contract for record persistence and queries.
 */
export abstract class AbstractDatabase<T> {
  /** Insert a record and return the persisted record, including generated fields. */
  abstract create(data: Partial<T>): Promise<T>;

  /** Find one record by the provider's configured primary key. */
  abstract findById(id: string): Promise<T | null>;

  /** Find one record matching every supplied condition. */
  abstract findOne(filters: readonly DatabaseFilter<T>[]): Promise<T | null>;

  /** Find all records matching the optional conditions and ordering. */
  abstract findAll(options?: FindOptions<T>): Promise<T[]>;

  /** Update a record by its configured primary key; return null if it is missing. */
  abstract update(id: string, data: Partial<T>): Promise<T | null>;

  /** Delete a record by its configured primary key; return whether it existed. */
  abstract delete(id: string): Promise<boolean>;

  /** Check whether a record exists by its configured primary key. */
  abstract exists(id: string): Promise<boolean>;
}
