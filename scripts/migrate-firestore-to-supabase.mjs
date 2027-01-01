import "dotenv/config";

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
