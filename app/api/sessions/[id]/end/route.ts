/**
 * POST /api/sessions/:id/end
 * Architecture: "User satisfied? -> Yes -> End Conversation -> Store Final Chat Session to Database".
 */
import { NextResponse } from "next/server";
import { requireUser } from "@/lib/auth";
import { getStore } from "@/lib/db";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const userId = await requireUser();
  if (!userId) return NextResponse.json({ error: "Please sign in." }, { status: 401 });
  const { id } = await params;
  const body = await req.json().catch(() => ({}));

  const satisfied = Boolean(body?.satisfied);
  const ratingNum = Number(body?.rating);
  const rating = Number.isInteger(ratingNum) && ratingNum >= 1 && ratingNum <= 5 ? ratingNum : null;
  const feedback = body?.feedback ? String(body.feedback).slice(0, 1000) : null;

  const session = await getStore().endSession(userId, id, satisfied, rating, feedback);
  if (!session) return NextResponse.json({ error: "Conversation not found." }, { status: 404 });
  return NextResponse.json({ session });
}
