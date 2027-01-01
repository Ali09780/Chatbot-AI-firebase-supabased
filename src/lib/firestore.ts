import "server-only";

import { adminDb } from "./firebase-admin";

export const usersCollection = adminDb.collection("users");

export const chatsCollection = adminDb.collection("chats");
