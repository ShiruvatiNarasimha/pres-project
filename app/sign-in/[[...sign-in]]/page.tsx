import { SignIn } from "@clerk/nextjs";
import { redirect } from "next/navigation";
import SiteHeader from "@/components/SiteHeader";

export default function SignInPage() {
  if (process.env.NEXT_PUBLIC_DEMO_MODE === "true") redirect("/chat");
  return (
    <>
      <SiteHeader />
      <main className="auth-page">
        <SignIn forceRedirectUrl="/chat" signUpUrl="/sign-up" />
      </main>
    </>
  );
}
