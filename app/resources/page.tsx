import type { Metadata } from "next";
import SiteHeader from "@/components/SiteHeader";
import BreathingOrb from "@/components/BreathingOrb";
import ResourceCard from "@/components/ResourceCard";
import { RESOURCES } from "@/lib/resources";

export const metadata: Metadata = { title: "Self-care resources" };

export default function ResourcesPage() {
  const exercises = RESOURCES.filter((r) => r.type === "exercise");
  const tips = RESOURCES.filter((r) => r.type === "tip");
  const articles = RESOURCES.filter((r) => r.type === "article");
  const helplines = RESOURCES.filter((r) => r.type === "helpline");

  return (
    <>
      <SiteHeader />
      <main className="resources-page">
        <header className="page-intro">
          <h1>Self-care resources</h1>
          <p className="lede">
            Short exercises you can do anywhere, everyday habits that help, trusted reading, and people you can call.
          </p>
        </header>

        <section className="res-section res-helplines" aria-labelledby="h-help">
          <h2 id="h-help">Talk to someone now</h2>
          <div className="res-grid">
            {helplines.map((r) => <ResourceCard key={r.id} resource={r} />)}
          </div>
        </section>

        <section className="res-section res-breathe" aria-labelledby="h-breathe">
          <div>
            <h2 id="h-breathe">Two minutes of breathing</h2>
            <p>Follow the circle: in as it grows, hold, out as it shrinks, hold. Four rounds is enough to feel a difference.</p>
          </div>
          <BreathingOrb size="sm" />
        </section>

        <section className="res-section" aria-labelledby="h-ex">
          <h2 id="h-ex">Guided exercises</h2>
          <div className="res-grid">
            {exercises.map((r) => <ResourceCard key={r.id} resource={r} defaultOpen />)}
          </div>
        </section>

        <section className="res-section" aria-labelledby="h-tips">
          <h2 id="h-tips">Everyday tips</h2>
          <div className="res-grid">
            {tips.map((r) => <ResourceCard key={r.id} resource={r} />)}
          </div>
        </section>

        <section className="res-section" aria-labelledby="h-read">
          <h2 id="h-read">Further reading</h2>
          <div className="res-grid">
            {articles.map((r) => <ResourceCard key={r.id} resource={r} />)}
          </div>
        </section>
      </main>
    </>
  );
}
