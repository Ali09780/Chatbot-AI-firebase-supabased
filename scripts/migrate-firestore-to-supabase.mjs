import "dotenv/config";

import { cert, getApps, initializeApp } from "firebase-admin/app";
import { getAuth } from "firebase-admin/auth";
import {
  DocumentReference,
  GeoPoint,
  getFirestore,
  Timestamp,
} from "firebase-admin/firestore";
import { createClient } from "@supabase/supabase-js";

function requiredEnvironmentVariable(name) {
import {
  cert,
  deleteApp,
  getApps,
  initializeApp,
} from "firebase-admin/app";
import {
  DocumentReference,
  FieldPath,
  GeoPoint,
  Timestamp,
  getFirestore,
} from "firebase-admin/firestore";
import { createClient } from "@supabase/supabase-js";
import { resolve } from "node:path";
import { pathToFileURL } from "node:url";

const TABLE_NAME = "firestore_documents";
const PAGE_SIZE = 250;
const UPSERT_BATCH_SIZE = 250;

export function normalizeFirestoreValue(value) {
  if (value === null || value === undefined) {
    return null;
  }

  if (value instanceof Timestamp) {
    return value.toDate().toISOString();
  }

  if (value instanceof GeoPoint) {
    return {
      latitude: value.latitude,
      longitude: value.longitude,
    };
  }

  if (value instanceof DocumentReference) {
    return { firestoreReference: value.path };
  }

  if (value instanceof Date) {
    return value.toISOString();
  }

  if (Buffer.isBuffer(value) || value instanceof Uint8Array) {
    return {
      firestoreBytesBase64: Buffer.from(value).toString("base64"),
    };
  }

  if (
    typeof value === "object" &&
    typeof value.toBase64 === "function"
  ) {
    return { firestoreBytesBase64: value.toBase64() };
  }

  if (typeof value === "bigint") {
    return { firestoreInteger: value.toString() };
  }

  if (typeof value === "number" && !Number.isFinite(value)) {
    return { firestoreNumber: String(value) };
  }

  if (Array.isArray(value)) {
    return value.map(normalizeFirestoreValue);
  }

  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [
        key,
        normalizeFirestoreValue(child),
      ])
    );
  }

  if (typeof value === "function" || typeof value === "symbol") {
    throw new TypeError(`Unsupported Firestore value: ${typeof value}`);
  }

  return value;
}

function requiredEnv(name) {
  const value = process.env[name]?.trim();
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}

function createFirebaseApp() {
  const existing = getApps()[0];
  if (existing) return existing;

  return initializeApp({
    credential: cert({
      projectId: requiredEnvironmentVariable("FIREBASE_PROJECT_ID"),
      clientEmail: requiredEnvironmentVariable("FIREBASE_CLIENT_EMAIL"),
      privateKey: requiredEnvironmentVariable("FIREBASE_PRIVATE_KEY").replace(
        /\\n/g,
        "\n"
      ),
    }),
  });
}

function normalize(value) {
  if (value === null || value === undefined) return null;
  if (value instanceof Timestamp) return value.toDate().toISOString();
  if (value instanceof Date) return value.toISOString();
  if (value instanceof GeoPoint) {
    return { latitude: value.latitude, longitude: value.longitude };
  }
  if (value instanceof DocumentReference) {
    return { firestoreReference: value.path };
  }
  if (Buffer.isBuffer(value)) return value.toString("base64");
  if (Array.isArray(value)) return value.map(normalize);
  if (typeof value === "object") {
    return Object.fromEntries(
      Object.entries(value).map(([key, child]) => [key, normalize(child)])
    );
  }
  if (typeof value === "bigint") return value.toString();
  return value;
}

function timestampToIso(value, fallback) {
  const normalized = normalize(value);
  if (typeof normalized === "string" && !Number.isNaN(Date.parse(normalized))) {
    return normalized;
  }
  return fallback;
}

function toUserRecord(document) {
  const data = document.data();
  const knownFields = new Set([
    "uid",
    "email",
    "name",
    "photoURL",
    "photoUrl",
    "role",
    "status",
    "provider",
    "permissions",
    "metadata",
    "createdAt",
    "updatedAt",
  ]);
  const normalizedMetadata = normalize(data.metadata ?? {});
  const metadataObject =
    normalizedMetadata &&
    typeof normalizedMetadata === "object" &&
    !Array.isArray(normalizedMetadata)
      ? normalizedMetadata
      : { legacyMetadata: normalizedMetadata };
  const metadata = {
    ...metadataObject,
    ...Object.fromEntries(
      Object.entries(data)
        .filter(([key]) => !knownFields.has(key))
        .map(([key, value]) => [key, normalize(value)])
    ),
  };

  return {
    uid: document.id,
    email: data.email ?? null,
    name: data.name ?? null,
    photo_url: data.photoURL ?? data.photoUrl ?? null,
    role: ["user", "admin", "superadmin"].includes(data.role)
      ? data.role
      : "user",
    status: typeof data.status === "string" ? data.status : "active",
    provider: typeof data.provider === "string" ? data.provider : "password",
    permissions: normalize(data.permissions ?? {}),
    metadata,
    created_at: timestampToIso(data.createdAt, new Date(0).toISOString()),
    updated_at: timestampToIso(
      data.updatedAt,
      timestampToIso(data.createdAt, new Date(0).toISOString())
    ),
  };
}

async function collectMigrationData(firestore, firebaseAuth) {
  const usersSnapshot = await firestore.collection("users").get();
  const usersById = new Map(
    usersSnapshot.docs.map((document) => [document.id, toUserRecord(document)])
  );

  const chatsSnapshot = await firestore.collection("chats").get();
  const chats = [];
  const messages = [];

  for (const document of chatsSnapshot.docs) {
    const data = document.data();
    if (typeof data.uid !== "string" || !data.uid) {
      throw new Error(`Chat ${document.id} has no valid owner uid.`);
    }

    if (!usersById.has(data.uid)) {
      const firebaseUser = await firebaseAuth.getUser(data.uid);
      const createdAt = new Date(0).toISOString();
      usersById.set(data.uid, {
        uid: data.uid,
        email: firebaseUser.email ?? null,
        name: firebaseUser.displayName ?? null,
        photo_url: firebaseUser.photoURL ?? null,
        role: "user",
        status: firebaseUser.disabled ? "disabled" : "active",
        provider: "password",
        permissions: {},
        metadata: { migratedProfileFromFirebaseAuth: true },
        created_at: createdAt,
        updated_at: createdAt,
      });
    }

    const messageSnapshot = await document.ref.collection("messages").get();
    const orderedMessages = messageSnapshot.docs
      .map((messageDocument, fallbackOrder) => {
        const message = messageDocument.data();
        const parsedId = Number(messageDocument.id);
        const order =
          Number.isSafeInteger(message.order) && message.order >= 0
            ? message.order
            : Number.isSafeInteger(parsedId) && parsedId >= 0
              ? parsedId
              : fallbackOrder;
        return {
          document: messageDocument,
          data: message,
          order,
        };
      })
      .sort((left, right) => left.order - right.order);

    const seenOrders = new Set();
    for (const item of orderedMessages) {
      const role = item.data.role;
      if (role !== "user" && role !== "assistant") {
        throw new Error(
          `Message ${document.id}/${item.document.id} has unsupported role data.`
        );
      }
      if (typeof item.data.content !== "string") {
        throw new Error(
          `Message ${document.id}/${item.document.id} has no string content.`
        );
      }
      if (seenOrders.has(item.order)) {
        throw new Error(
          `Chat ${document.id} has duplicate message order ${item.order}.`
        );
      }
      seenOrders.add(item.order);
      messages.push({
        id: item.document.id,
        chat_id: document.id,
        message_order: item.order,
        role,
        content: item.data.content,
        created_at: timestampToIso(
          item.data.createdAt,
          new Date(0).toISOString()
        ),
      });
    }

    const latestMessage = orderedMessages.at(-1)?.data;
    const messageCount = Math.max(
      Number.isSafeInteger(data.messageCount) && data.messageCount >= 0
        ? data.messageCount
        : 0,
      orderedMessages.length
        ? orderedMessages.at(-1).order + 1
        : 0
    );

    chats.push({
      id: document.id,
      uid: data.uid,
      title: typeof data.title === "string" ? data.title : "New chat",
      preview:
        typeof data.preview === "string"
          ? data.preview
          : typeof latestMessage?.content === "string"
            ? latestMessage.content.slice(0, 200)
            : "",
      message_count: messageCount,
      created_at: timestampToIso(data.createdAt, new Date(0).toISOString()),
      updated_at: timestampToIso(
        data.updatedAt,
        timestampToIso(data.createdAt, new Date(0).toISOString())
      ),
    });
  }

  return {
    users: [...usersById.values()],
    chats,
    messages,
  };
}

async function upsertBatches(client, table, rows, conflictColumn) {
  const batchSize = 500;
  for (let index = 0; index < rows.length; index += batchSize) {
    const { error } = await client
      .from(table)
      .upsert(rows.slice(index, index + batchSize), {
        onConflict: conflictColumn,
      });
    if (error) {
      throw new Error(`Supabase ${table} import failed: ${error.message}`);
    }
  }
}

async function main() {
  const apply = process.argv.includes("--apply");
  const app = createFirebaseApp();
  const firestore = getFirestore(app);
  const firebaseAuth = getAuth(app);
  const data = await collectMigrationData(firestore, firebaseAuth);

  console.log(
    `${apply ? "Applying migration" : "Dry run"}: ` +
      `${data.users.length} users, ${data.chats.length} chats, ` +
      `${data.messages.length} messages.`
  );

  if (!apply) {
    console.log("No Supabase data was changed. Add --apply to write these records.");
    return;
  }

  const supabase = createClient(
    requiredEnvironmentVariable("NEXT_PUBLIC_SUPABASE_URL"),
    requiredEnvironmentVariable("SUPABASE_SECRET_KEY"),
    {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
      },
    }
  );

  await upsertBatches(supabase, "users", data.users, "uid");
  await upsertBatches(supabase, "chats", data.chats, "id");
  await upsertBatches(supabase, "messages", data.messages, "chat_id,id");

  console.log("Firestore application data imported successfully.");
}

main().catch((error) => {
  console.error("Firestore migration failed:", error);
  process.exitCode = 1;
});
function parseMode(args) {
  const supportedFlags = new Set(["--apply", "--dry-run", "--help"]);
  const unknownFlags = args.filter((argument) => !supportedFlags.has(argument));

  if (unknownFlags.length > 0) {
    throw new Error(`Unknown option: ${unknownFlags.join(", ")}`);
  }

  if (args.includes("--apply") && args.includes("--dry-run")) {
    throw new Error("Use either --apply or --dry-run, not both.");
  }

  return {
    apply: args.includes("--apply"),
    help: args.includes("--help"),
  };
}

function printUsage() {
  console.log(
    [
      "Usage:",
      "  npm run migrate:firestore-to-supabase -- --dry-run",
      "  npm run migrate:firestore-to-supabase -- --apply",
      "",
      "The default is a dry run. --apply upserts documents into Supabase.",
    ].join("\n")
  );
}

async function migrate() {
  const { apply, help } = parseMode(process.argv.slice(2));
  if (help) {
    printUsage();
    return;
  }

  const projectId = requiredEnv("FIREBASE_PROJECT_ID");
  const clientEmail = requiredEnv("FIREBASE_CLIENT_EMAIL");
  const privateKey = requiredEnv("FIREBASE_PRIVATE_KEY").replace(/\\n/g, "\n");

  const firebaseApp =
    getApps().find((app) => app.name === "[DEFAULT]") ??
    initializeApp({
      credential: cert({ projectId, clientEmail, privateKey }),
    });
  const firestore = getFirestore(firebaseApp);

  try {
    const supabase = apply
      ? createClient(
          requiredEnv("NEXT_PUBLIC_SUPABASE_URL"),
          requiredEnv("SUPABASE_SECRET_KEY"),
          {
            auth: {
              autoRefreshToken: false,
              persistSession: false,
            },
          }
        )
      : null;

    let pendingRows = [];
    let documentsScanned = 0;
    let documentsUpserted = 0;
    const collectionPaths = new Set();
    const collectionCounts = new Map();

    async function flushBatch() {
      if (!apply || pendingRows.length === 0) {
        return;
      }

      const batch = pendingRows;
      const { error } = await supabase
        .from(TABLE_NAME)
        .upsert(batch, { onConflict: "path" });

      if (error) {
        throw new Error(
          `Supabase insertion failed for ${batch.length} documents: ${error.message}`
        );
      }

      documentsUpserted += batch.length;
      pendingRows = [];
      console.log(`Upserted ${documentsUpserted} documents so far.`);
    }

    async function migrateCollection(collectionRef) {
      collectionPaths.add(collectionRef.path);
      let cursor;

      while (true) {
        let query = collectionRef
          .orderBy(FieldPath.documentId())
          .limit(PAGE_SIZE);

        if (cursor) {
          query = query.startAfter(cursor);
        }

        const snapshot = await query.get();
        if (snapshot.empty) {
          break;
        }

        for (const doc of snapshot.docs) {
          const row = {
            path: doc.ref.path,
            collection_name: collectionRef.id,
            document_id: doc.id,
            parent_path: doc.ref.parent.parent?.path ?? null,
            data: normalizeFirestoreValue(doc.data()),
            migrated_at: new Date().toISOString(),
          };

          documentsScanned += 1;
          collectionCounts.set(
            collectionRef.id,
            (collectionCounts.get(collectionRef.id) ?? 0) + 1
          );

          if (apply) {
            pendingRows.push(row);
            if (pendingRows.length >= UPSERT_BATCH_SIZE) {
              await flushBatch();
            }
          }

          const subcollections = await doc.ref.listCollections();
          for (const subcollection of subcollections) {
            await migrateCollection(subcollection);
          }
        }

        cursor = snapshot.docs[snapshot.docs.length - 1];
        if (snapshot.size < PAGE_SIZE) {
          break;
        }
      }
    }

    console.log(
      apply
        ? "Starting Firestore migration to Supabase..."
        : "Starting Firestore migration dry run; no Supabase writes will be made..."
    );

    const collections = await firestore.listCollections();
    for (const collection of collections) {
      console.log(`Scanning collection: ${collection.path}`);
      await migrateCollection(collection);
    }

    await flushBatch();

    console.log(`Scanned ${documentsScanned} documents.`);
    console.log(`Found ${collectionPaths.size} collection paths.`);
    for (const [name, count] of [...collectionCounts].sort(([a], [b]) =>
      a.localeCompare(b)
    )) {
      console.log(`${name}: ${count}`);
    }

    if (apply) {
      console.log(`Migration completed; upserted ${documentsUpserted} documents.`);
    } else {
      console.log(
        "Dry run complete. Review the counts, then rerun with --apply to write to Supabase."
      );
    }
  } finally {
    try {
      await firestore.terminate();
    } finally {
      await deleteApp(firebaseApp);
    }
  }
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  migrate().catch((error) => {
    console.error("Firestore migration failed:", error);
    process.exitCode = 1;
  });
}
