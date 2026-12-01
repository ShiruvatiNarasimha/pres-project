import type { Metadata } from "next";
import ChatApp from "@/components/ChatApp";

export const metadata: Metadata = { title: "Chat with Saathi" };

export default function ChatPage() {
  return <ChatApp demo={process.env.NEXT_PUBLIC_DEMO_MODE === "true"} />;
}
