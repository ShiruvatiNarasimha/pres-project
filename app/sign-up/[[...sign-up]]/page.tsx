import { SignUp } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";

export default function SignUpPage() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") redirect("/chat");
  return (
    <>
      <SiteHeader />
      <main className="auth-page">
        <SignUp forceRedirectUrl="/chat" signInUrl="/sign-in" />
      </main>
    </>
  );
}
