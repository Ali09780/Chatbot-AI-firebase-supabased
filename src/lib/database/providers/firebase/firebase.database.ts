import "server-only";

import {
  DocumentReference,
  FieldPath,
  GeoPoint,
  Timestamp,
  type Query,
  type WhereFilterOp,
} from "firebase-admin/firestore";
import type { ZodType } from "zod";

import { AbstractDatabase } from "@/lib/database/abstract/database.abstract";
import { DatabaseError } from "@/lib/database/database.errors";
import type {
  DatabaseFilter,
  FindOptions,
} from "@/lib/database/database.types";
import { adminDb } from "@/lib/firebase-admin";

const fieldNames: Record<string, string> = {
  created_at: "createdAt",
  message_count: "messageCount",
  photo_url: "photoURL",
  updated_at: "updatedAt",
};

const legacyDefaults: Record<string, unknown> = {
  created_at: new Date(0).toISOString(),
  email: null,
  message_count: 0,
  metadata: {},
  name: null,
  permissions: {},
  photo_url: null,
  preview: "",
  provider: "password",
  role: "user",
  status: "active",
  title: "New chat",
};

const firestoreOperators: Record<
  Exclude<DatabaseFilter<object>["operator"], "like" | "ilike">,
  WhereFilterOp
> = {
  eq: "==",
  neq: "!=",
  gt: ">",
  gte: ">=",
  lt: "<",
  lte: "<=",
  in: "in",
  is: "==",
};

function toFirestoreField(field: string): string {
  return fieldNames[field] ?? field;
}

function fromFirestoreField(field: string): string {
  return (
    Object.entries(fieldNames).find(([, firestoreName]) => firestoreName === field)?.[0] ??
    field
  );
}

function normalizeFirestoreValue(value: unknown): unknown {
  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }
  if (value instanceof Date) {
    return value.toISOString();
  }
  if (value instanceof GeoPoint) {
    return { latitude: value.latitude, longitude: value.longitude };
  }
  if (value instanceof DocumentReference) {
    return { firestoreReference: value.path };
  }
  if (Buffer.isBuffer(value)) {
    return value.toString("base64");
  }
  if (Array.isArray(value)) {
    return value.map(normalizeFirestoreValue);
  }
  if (typeof value === "bigint") {
    return value.toString();
  }
  if (value && typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        normalizeFirestoreValue(child),
      ])
    );
  }
  return value;
}

function toFirestoreRow<T>(
  value: object,
  idColumn: keyof T & string
): Record<string, unknown> {
  return Object.fromEntries(
    Object.entries(value)
      .filter(([key, child]) => child !== undefined && !(key === "id" && idColumn === "id"))
      .map(([key, child]) => {
        const firestoreKey = toFirestoreField(key);
        if (
          (key === "created_at" || key === "updated_at") &&
          typeof child === "string"
        ) {
          const date = new Date(child);
          if (Number.isNaN(date.getTime())) {
            throw new RangeError(`${key} must be a valid date string.`);
          }
          return [firestoreKey, Timestamp.fromDate(date)];
        }
        return [firestoreKey, child];
      })
  );
}

function toRecordData<T>(
  data: Record<string, unknown>,
  documentId: string,
  idColumn: keyof T & string
): Record<string, unknown> {
  const record = Object.fromEntries(
    Object.entries(data).map(([key, value]) => [
      fromFirestoreField(key),
      normalizeFirestoreValue(value),
    ])
  );

  if (record[idColumn] === undefined) {
    record[idColumn] = documentId;
  }
  for (const [key, value] of Object.entries(legacyDefaults)) {
    if (record[key] === undefined) {
      record[key] = value;
    }
  }
  if (record.updated_at === undefined) {
    record.updated_at = record.created_at;
  }
  for (const key of ["created_at", "updated_at"]) {
    const value = record[key];
    if (
      typeof value !== "string" ||
      Number.isNaN(Date.parse(value))
    ) {
      record[key] = new Date(0).toISOString();
    }
  }

  const roles = new Set(["user", "admin", "superadmin"]);
  if (typeof record.role !== "string" || !roles.has(record.role)) {
    record.role = "user";
  }
  if (typeof record.status !== "string") {
    record.status = "active";
  }
  if (typeof record.provider !== "string") {
    record.provider = "password";
  }
  if (
    record.metadata === null ||
    typeof record.metadata !== "object" ||
    Array.isArray(record.metadata)
  ) {
    record.metadata =
      record.metadata === undefined || record.metadata === null
        ? {}
        : { legacyMetadata: record.metadata };
  }

  return record;
}

function documentIdField<T>(
  field: keyof T & string,
  idColumn: keyof T & string
): string | FieldPath {
  return field === idColumn ? FieldPath.documentId() : toFirestoreField(field);
}

function patternMatches(value: unknown, pattern: string, insensitive: boolean) {
  if (typeof value !== "string") {
    return false;
  }
  const regexPattern = pattern
    .replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
    .replace(/%/g, ".*")
    .replace(/_/g, ".");
  return new RegExp(`^${regexPattern}$`, insensitive ? "i" : "").test(value);
}

function filterMatches<T>(record: T, filter: DatabaseFilter<T>): boolean {
  const actual = Reflect.get(record as object, filter.field) as unknown;

  switch (filter.operator) {
    case "eq":
      return actual === filter.value;
    case "neq":
      return actual !== null && actual !== undefined && actual !== filter.value;
    case "gt":
    case "gte":
    case "lt":
    case "lte": {
      if (
        (typeof actual !== "string" && typeof actual !== "number") ||
        typeof actual !== typeof filter.value
      ) {
        return false;
      }
      if (filter.operator === "gt") return actual > filter.value;
      if (filter.operator === "gte") return actual >= filter.value;
      if (filter.operator === "lt") return actual < filter.value;
      return actual <= filter.value;
    }
    case "in":
      return filter.value.includes(
        actual as Exclude<(typeof filter.value)[number], null>
      );
    case "is":
      return actual === filter.value;
    case "like":
      return patternMatches(actual, filter.value, false);
    case "ilike":
      return patternMatches(actual, filter.value, true);
  }
}

function compareValues(left: unknown, right: unknown): number {
  if (left === right) return 0;
  if (left === null || left === undefined) return 1;
  if (right === null || right === undefined) return -1;
  if (typeof left === "number" && typeof right === "number") {
    return left - right;
  }
  return String(left).localeCompare(String(right));
}

export function toFirebaseDatabaseError(
  operation: string,
  error: unknown
): DatabaseError {
  if (error instanceof DatabaseError) {
    return error;
  }
  const code =
    typeof error === "object" && error !== null && "code" in error
      ? String(error.code)
      : undefined;
  const message =
    error instanceof Error ? error.message : "An unknown Firestore error occurred.";

  return new DatabaseError(
    operation,
    message,
    code === "6" || code === "already-exists" ? "23505" : code
  );
}

async function runFirestoreOperation<T>(
  operation: string,
  callback: () => Promise<T>
): Promise<T> {
  try {
    return await callback();
  } catch (error) {
    throw toFirebaseDatabaseError(operation, error);
  }
}

export class FirebaseDatabase<T> extends AbstractDatabase<T> {
  constructor(
    private readonly collectionName: string,
    private readonly idColumn: keyof T & string,
    private readonly recordSchema: ZodType<T>
  ) {
    super();
  }

  private get collection() {
    return adminDb.collection(this.collectionName);
  }

  private parseRecord(
    data: Record<string, unknown>,
    documentId: string,
    operation: string
  ): T {
    const result = this.recordSchema.safeParse(
      toRecordData(data, documentId, this.idColumn)
    );
    if (!result.success) {
      throw new DatabaseError(
        operation,
        `Firestore returned an invalid record: ${result.error.message}`,
        "INVALID_DATABASE_RECORD"
      );
    }
    return result.data;
  }

  create(data: Partial<T>): Promise<T> {
    return runFirestoreOperation(`Create ${this.collectionName} record`, async () => {
      const row = toFirestoreRow(data, this.idColumn);
      const id = Reflect.get(data as object, this.idColumn);
      const document =
        typeof id === "string" && id.length > 0
          ? this.collection.doc(id)
          : this.collection.doc();
      await document.create(row);
      const snapshot = await document.get();
      return this.parseRecord(
        snapshot.data() ?? {},
        snapshot.id,
        `Create ${this.collectionName} record`
      );
    });
  }

  findById(id: string): Promise<T | null> {
    return runFirestoreOperation(`Find ${this.collectionName} record`, async () => {
      const snapshot = await this.collection.doc(id).get();
      return snapshot.exists
        ? this.parseRecord(
            snapshot.data() ?? {},
            snapshot.id,
            `Find ${this.collectionName} record`
          )
        : null;
    });
  }

  findOne(filters: readonly DatabaseFilter<T>[]): Promise<T | null> {
    const primaryKeyFilter = filters.find(
      (filter) =>
        filter.field === this.idColumn &&
        filter.operator === "eq" &&
        typeof filter.value === "string"
    );
    const primaryKey =
      primaryKeyFilter?.operator === "eq" &&
      typeof primaryKeyFilter.value === "string"
        ? primaryKeyFilter.value
        : null;
    if (primaryKey !== null) {
      return runFirestoreOperation(
        `Find ${this.collectionName} record`,
        async () => {
          const snapshot = await this.collection.doc(primaryKey).get();
          if (!snapshot.exists) {
            return null;
          }
          const record = this.parseRecord(
            snapshot.data() ?? {},
            snapshot.id,
            `Find ${this.collectionName} record`
          );
          return filters.every((filter) => filterMatches(record, filter))
            ? record
            : null;
        }
      );
    }
    return this.findAll({ filters, limit: 1 }).then(
      (records) => records[0] ?? null
    );
  }

  findAll(options: FindOptions<T> = {}): Promise<T[]> {
    return runFirestoreOperation(`Find ${this.collectionName} records`, async () => {
      const { filters = [], orderBy, ascending = true, limit } = options;
      if (limit !== undefined && (!Number.isInteger(limit) || limit < 0)) {
        throw new RangeError("Database query limit must be a non-negative integer.");
      }
      if (limit === 0) {
        return [];
      }
      if (filters.some((filter) => filter.operator === "in" && !filter.value.length)) {
        return [];
      }

      let query: Query = this.collection;
      for (const filter of filters) {
        if (filter.operator === "like" || filter.operator === "ilike") {
          continue;
        }
        if (filter.operator === "is" && filter.value === null) {
          continue;
        }
        query = query.where(
          documentIdField(filter.field, this.idColumn),
          firestoreOperators[filter.operator],
          filter.value
        );
      }
      const canApplyLimit =
        limit !== undefined &&
        !orderBy &&
        filters.every(
          (filter) =>
            filter.operator !== "like" &&
            filter.operator !== "ilike" &&
            !(filter.operator === "is" && filter.value === null)
        );
      if (canApplyLimit) {
        query = query.limit(limit);
      }

      const snapshot = await query.get();
      let records = snapshot.docs.map((document) =>
        this.parseRecord(
          document.data(),
          document.id,
          `Find ${this.collectionName} records`
        )
      );

      records = records.filter((record) =>
        filters.every((filter) => filterMatches(record, filter))
      );
      if (orderBy) {
        records.sort((left, right) => {
          const result = compareValues(
            Reflect.get(left as object, orderBy),
            Reflect.get(right as object, orderBy)
          );
          return ascending ? result : -result;
        });
      }
      return limit === undefined ? records : records.slice(0, limit);
    });
  }

  update(id: string, data: Partial<T>): Promise<T | null> {
    return runFirestoreOperation(`Update ${this.collectionName} record`, async () => {
      const document = this.collection.doc(id);
      const snapshot = await document.get();
      if (!snapshot.exists) {
        return null;
      }

      const updates = toFirestoreRow(data, this.idColumn);
      if (Object.keys(updates).length > 0) {
        await document.update(updates);
      }
      const updated = await document.get();
      return updated.exists
        ? this.parseRecord(
            updated.data() ?? {},
            updated.id,
            `Update ${this.collectionName} record`
          )
        : null;
    });
  }

  delete(id: string): Promise<boolean> {
    return runFirestoreOperation(`Delete ${this.collectionName} record`, async () => {
      const document = this.collection.doc(id);
      const snapshot = await document.get();
      if (!snapshot.exists) {
        return false;
      }
      await document.delete();
      return true;
    });
  }

  exists(id: string): Promise<boolean> {
    return runFirestoreOperation(`Check ${this.collectionName} record`, async () => {
      const snapshot = await this.collection.doc(id).get();
      return snapshot.exists;
    });
  }
}
