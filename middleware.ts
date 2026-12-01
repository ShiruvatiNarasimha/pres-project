/**
 * Clerk middleware: protects the chat page and makes the signed-in user
 * available to API routes. In demo mode (NEXT_PUBLIC_DEMO_MODE=true) login
 * is skipped entirely.
 */
import { clerkMiddleware, createRouteMatcher } from "@clerk/nextjs/server";
import { NextResponse } from "next/server";

const isProtectedRoute = createRouteMatcher(["/chat(.*)"]);
const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default DEMO_MODE
  ? () => NextResponse.next()
  : clerkMiddleware(async (auth, req) => {
      if (isProtectedRoute(req)) await auth.protect();
    });

export const config = {
  matcher: [
    // Skip Next.js internals and static files
    "/((?!_next|[^?]*\\.(?:html?|css|js(?!on)|jpe?g|webp|png|gif|svg|ttf|woff2?|ico|csv|docx?|xlsx?|zip|webmanifest)).*)",
    "/(api|trpc)(.*)",
  ],
};
