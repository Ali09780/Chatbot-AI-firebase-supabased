import "server-only";

import type { ZodType } from "zod";

import { AbstractDatabase } from "@/lib/database/abstract/database.abstract";
import { DatabaseError } from "@/lib/database/database.errors";
import type {
  DatabaseFilter,
  FindOptions,
} from "@/lib/database/database.types";
import { getSupabaseAdmin } from "@/lib/supabase-admin";

type SupabaseErrorLike = {
  code?: string;
  message: string;
};

function toDatabaseRow(value: object): Record<string, unknown> {
  return Object.fromEntries(Object.entries(value));
}

export function toDatabaseError(
  operation: string,
  error: SupabaseErrorLike
) {
  return new DatabaseError(operation, error.message, error.code);
}

export class SupabaseDatabase<T> extends AbstractDatabase<T> {
  constructor(
    private readonly tableName: string,
    private readonly idColumn: keyof T & string,
    private readonly recordSchema: ZodType<T>
  ) {
    super();
  }

  private get client() {
    return getSupabaseAdmin();
  }

  private parseRecord(value: unknown, operation: string): T {
    const result = this.recordSchema.safeParse(value);
    if (!result.success) {
      throw new DatabaseError(
        operation,
        `Supabase returned an invalid record: ${result.error.message}`,
        "INVALID_DATABASE_RECORD"
      );
    }
    return result.data;
  }

  async create(data: Partial<T>): Promise<T> {
    const { data: record, error } = await this.client
      .from(this.tableName)
      .insert(toDatabaseRow(data))
      .select("*")
      .single();

    if (error) {
      throw toDatabaseError(`Create ${this.tableName} record`, error);
    }

    return this.parseRecord(record, `Create ${this.tableName} record`);
  }

  async findById(id: string): Promise<T | null> {
    return this.findOne([
      { field: this.idColumn, operator: "eq", value: id },
    ]);
  }

  async findOne(filters: readonly DatabaseFilter<T>[]): Promise<T | null> {
    const records = await this.findAll({ filters, limit: 1 });
    return records[0] ?? null;
  }

  async findAll(options: FindOptions<T> = {}): Promise<T[]> {
    const { filters = [], orderBy, ascending = true, limit } = options;

    if (limit !== undefined && (!Number.isInteger(limit) || limit < 0)) {
      throw new RangeError("Database query limit must be a non-negative integer.");
    }
    if (limit === 0) {
      return [];
    }

    const pageSize = Math.min(limit ?? 1_000, 1_000);
    const records: T[] = [];
    let offset = 0;

    while (true) {
      const remaining = limit === undefined ? pageSize : limit - records.length;
      const currentPageSize = Math.min(pageSize, remaining);
      let query = this.client.from(this.tableName).select("*");

      for (const filter of filters) {
        const column: string = filter.field;
        switch (filter.operator) {
          case "eq":
            query = query.eq(column, filter.value);
            break;
          case "neq":
            query = query.neq(column, filter.value);
            break;
          case "gt":
            query = query.gt(column, filter.value);
            break;
          case "gte":
            query = query.gte(column, filter.value);
            break;
          case "lt":
            query = query.lt(column, filter.value);
            break;
          case "lte":
            query = query.lte(column, filter.value);
            break;
          case "like":
            query = query.like(column, filter.value);
            break;
          case "ilike":
            query = query.ilike(column, filter.value);
            break;
          case "in":
            query = query.in(column, [...filter.value]);
            break;
          case "is":
            query = query.is(column, filter.value);
            break;
        }
      }

      query = query
        .order(orderBy ?? this.idColumn, { ascending })
        .range(offset, offset + currentPageSize - 1);

      const { data, error } = await query;
      if (error) {
        throw toDatabaseError(`Find ${this.tableName} records`, error);
      }

      const rows: unknown = data;
      if (!Array.isArray(rows)) {
        throw new DatabaseError(
          `Find ${this.tableName} records`,
          "Supabase returned an invalid result set.",
          "INVALID_DATABASE_RESULT"
        );
      }

      const page = rows.map((row) =>
        this.parseRecord(row, `Find ${this.tableName} records`)
      );
      records.push(...page);

      if (page.length < currentPageSize || records.length >= (limit ?? Infinity)) {
        break;
      }
      offset += page.length;
    }

    return records;
  }

  async update(id: string, data: Partial<T>): Promise<T | null> {
    const idColumn: string = this.idColumn;
    const { data: record, error } = await this.client
      .from(this.tableName)
      .update(toDatabaseRow(data))
      .eq(idColumn, id)
      .select("*")
      .maybeSingle();

    if (error) {
      throw toDatabaseError(`Update ${this.tableName} record`, error);
    }

    return record === null
      ? null
      : this.parseRecord(record, `Update ${this.tableName} record`);
  }

  async delete(id: string): Promise<boolean> {
    const idColumn: string = this.idColumn;
    const { data, error } = await this.client
      .from(this.tableName)
      .delete()
      .eq(idColumn, id)
      .select(idColumn)
      .maybeSingle();

    if (error) {
      throw toDatabaseError(`Delete ${this.tableName} record`, error);
    }

    return data !== null;
  }

  async exists(id: string): Promise<boolean> {
    const idColumn: string = this.idColumn;
    const { data, error } = await this.client
      .from(this.tableName)
      .select(idColumn)
      .eq(idColumn, id)
      .maybeSingle();

    if (error) {
      throw toDatabaseError(`Check ${this.tableName} record`, error);
    }

    return data !== null;
  }
}
