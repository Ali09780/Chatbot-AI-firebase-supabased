import assert from "node:assert/strict";
import test from "node:test";

import { deleteApp, initializeApp } from "firebase-admin/app";
import {
  GeoPoint,
  Timestamp,
  getFirestore,
} from "firebase-admin/firestore";

import { normalizeFirestoreValue } from "./migrate-firestore-to-supabase.mjs";

test("normalizes Firestore values into JSON-compatible nested data", async (t) => {
  const app = initializeApp(
    { projectId: "firestore-migration-test" },
    `firestore-migration-test-${process.pid}`
  );
  const firestore = getFirestore(app);
  t.after(async () => {
    await firestore.terminate();
    await deleteApp(app);
  });

  const timestamp = new Timestamp(1, 0);
  const reference = firestore.doc("users/user-1");
  const input = {
    createdAt: timestamp,
    location: new GeoPoint(12.5, -122.1),
    owner: reference,
    payload: Buffer.from("data"),
    nested: [undefined, { count: 2 }],
  };

  assert.deepEqual(normalizeFirestoreValue(input), {
    createdAt: timestamp.toDate().toISOString(),
    location: { latitude: 12.5, longitude: -122.1 },
    owner: { firestoreReference: "users/user-1" },
    payload: { firestoreBytesBase64: "ZGF0YQ==" },
    nested: [null, { count: 2 }],
  });
});
