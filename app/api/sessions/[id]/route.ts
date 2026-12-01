/** GET /api/sessions/:id (messages)  |  DELETE /api/sessions/:id */
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getStore } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

type Ctx = { params: Promise<{ id: string }> };

export async function GET(_req: Request, { params }: Ctx) {
  const userId = await requireUser();
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { id } = await params;
  const store = getStore();
  const session = await store.getSession(userId, id);
  if (!session) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  const messages = await store.getMessages(id);
  return NextResponse.json({ session, messages });
}

export async function DELETE(_req: Request, { params }: Ctx) {
  const userId = await requireUser();
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { id } = await params;
  await getStore().deleteSession(userId, id);
  return NextResponse.json({ ok: true });
}
