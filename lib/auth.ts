/**
 * User authentication (architecture: "User Authentication (Clerk)" ->
 * "Save User Data to Database").
 */
import { auth, currentUser } from "@clerk/nextjs/server";
import { getStore } from "./db";

export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";
const DEMO_USER = { id: "demo-user", email: "demo@saathi.local", name: "Demo student" };

/** Returns the signed-in user's id (and saves the user to the DB), or null. */
export async function requireUser(): Promise<string | null> {
  const store = getStore();

  if (DEMO_MODE) {
    await store.upsertUser(DEMO_USER.id, DEMO_USER.email, DEMO_USER.name);
    return DEMO_USER.id;
  }

  const { userId } = await auth();
  if (!userId) return null;

  const user = await currentUser();
  const email = user?.primaryEmailAddress?.emailAddress ?? null;
  const name = [user?.firstName, user?.lastName].filter(Boolean).join(" ") || user?.username || null;
  await store.upsertUser(userId, email, name);
  return userId;
}
