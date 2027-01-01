import "server-only";

const FIREBASE_API_KEY = process.env.FIREBASE_WEB_API_KEY;

if (!FIREBASE_API_KEY) {
  throw new Error("FIREBASE_WEB_API_KEY is missing");
}

const FIREBASE_AUTH_URL =
  "https://identitytoolkit.googleapis.com/v1/accounts";

export async function registerWithEmail(
  email: string,
  password: string
) {
  const response = await fetch(
    `${FIREBASE_AUTH_URL}:signUp?key=${FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Registration failed");
  }

  return data;
}

export async function loginWithEmail(
  email: string,
  password: string
) {
  const response = await fetch(
    `${FIREBASE_AUTH_URL}:signInWithPassword?key=${FIREBASE_API_KEY}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        email,
        password,
        returnSecureToken: true,
      }),
      cache: "no-store",
    }
  );

  const data = await response.json();

  if (!response.ok) {
    throw new Error(data.error?.message || "Login failed");
  }

  return data;
}