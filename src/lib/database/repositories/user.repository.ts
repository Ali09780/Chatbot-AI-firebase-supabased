import type { Role } from "@/lib/dashboard-data";

import { createUserDatabase } from "@/lib/database/database.factory";
import { DatabaseError } from "@/lib/database/database.errors";
import type {
  UserProfileRecord,
} from "@/lib/database/database.types";

export type AuthProfileInput = {
  uid: string;
  email: string | null;
  name: string | null;
  provider: "password" | "google";
  photoURL?: string | null;
};

const users = createUserDatabase();

export class UserRepository {
  findById(uid: string): Promise<UserProfileRecord | null> {
    return users.findById(uid);
  }

  async resolveAuthProfile(input: AuthProfileInput): Promise<UserProfileRecord> {
    const existing = await users.findById(input.uid);

    if (existing) {
      return this.updateAuthProfile(existing, input);
    }

    const now = new Date().toISOString();
    try {
      return await users.create({
        uid: input.uid,
        email: input.email,
        name: input.name,
        photo_url: input.photoURL ?? null,
        role: "user" satisfies Role,
        status: "active",
        provider: input.provider,
        permissions: {},
        metadata: {},
        created_at: now,
        updated_at: now,
      });
    } catch (error) {
      if (!(error instanceof DatabaseError) || error.code !== "23505") {
        throw error;
      }

      const racedProfile = await users.findById(input.uid);
      if (!racedProfile) {
        throw error;
      }
      return this.updateAuthProfile(racedProfile, input);
    }
  }

  private async updateAuthProfile(
    existing: UserProfileRecord,
    input: AuthProfileInput
  ): Promise<UserProfileRecord> {
    const updated = await users.update(input.uid, {
      email: input.email ?? existing.email,
      name: input.name ?? existing.name,
      photo_url: input.photoURL ?? existing.photo_url,
      provider:
        input.provider === "google"
          ? "google"
          : existing.provider || input.provider,
      updated_at: new Date().toISOString(),
    });

    if (!updated) {
      throw new Error("User profile disappeared during authentication.");
    }
    return updated;
  }

  create(input: UserProfileRecord): Promise<UserProfileRecord> {
    return users.create(input);
  }
}

export const userRepository = new UserRepository();
