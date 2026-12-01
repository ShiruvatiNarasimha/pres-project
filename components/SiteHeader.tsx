import Link from "next/link";
import { SignedIn, SignedOut, UserButton } from "@clerk/nextjs";
import Logo from "./Logo";

const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

export default function SiteHeader() {
  return (
    <header className="site-header">
      <Link href="/" className="brand" aria-label="Saathi home">
        <Logo />
        <span>Saathi</span>
      </Link>
      <nav className="site-nav">
        <Link href="/resources">Resources</Link>
        {DEMO_MODE ? (
          <Link href="/chat" className="btn btn-primary btn-sm">Open chat</Link>
        ) : (
          <>
            <SignedOut>
              <Link href="/sign-in">Sign in</Link>
              <Link href="/sign-up" className="btn btn-primary btn-sm">Create account</Link>
            </SignedOut>
            <SignedIn>
              <Link href="/chat" className="btn btn-primary btn-sm">Open chat</Link>
              <UserButton />
            </SignedIn>
          </>
        )}
      </nav>
    </header>
  );
}
