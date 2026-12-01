import Link from "next/link";
import SiteHeader from "@/components/SiteHeader";
import BreathingOrb from "@/components/BreathingOrb";

export default function Home() {
  return (
    <>
      <SiteHeader />
      <main>
        <section className="hero">
          <div className="hero-copy">
            <h1>Talk it through, any time of day.</h1>
            <p className="lede">
              Saathi is a supportive chatbot for stress, anxiety, loneliness, sleep and exam pressure. It listens,
              suggests small things that help, and points you to real people when you need more than a chat.
            </p>
            <div className="hero-actions">
              <Link href="/chat" className="btn btn-primary">Start a conversation</Link>
              <Link href="/resources" className="btn btn-ghost">Browse self-care resources</Link>
            </div>
            <p className="fine-print">
              Saathi is an AI, not a therapist. It can't diagnose or prescribe. If you are in danger, call
              Tele-MANAS on <a href="tel:14416">14416</a> or emergency services on <a href="tel:112">112</a>.
            </p>
          </div>
          <div className="hero-orb">
            <BreathingOrb />
          </div>
        </section>

        <section className="how">
          <h2>What happens when you message Saathi</h2>
          <ol className="how-steps">
            <li>
              <h3>It reads how you feel</h3>
              <p>Your message is checked for the topic (stress, sleep, studies...) and your mood, so the reply fits.</p>
            </li>
            <li>
              <h3>It checks you're safe</h3>
              <p>If a message mentions self-harm, Saathi stops and shares helpline numbers straight away.</p>
            </li>
            <li>
              <h3>It replies with care</h3>
              <p>Google Gemini writes a short, kind reply with one practical thing you can try right now.</p>
            </li>
            <li>
              <h3>It gives you something to keep</h3>
              <p>Breathing exercises, tips and trusted articles appear under the reply. Your chats are saved for later.</p>
            </li>
          </ol>
        </section>

        <section className="help-band" aria-labelledby="help-title">
          <div>
            <h2 id="help-title">Need to talk to a person right now?</h2>
            <p>These lines are free and confidential.</p>
          </div>
          <div className="help-lines">
            <a href="tel:14416" className="help-line">
              <span className="help-num">14416</span>
              <span>Tele-MANAS, 24x7, many Indian languages</span>
            </a>
            <a href="tel:+919999666555" className="help-line">
              <span className="help-num">9999 666 555</span>
              <span>Vandrevala Foundation, 24x7</span>
            </a>
            <a href="tel:112" className="help-line">
              <span className="help-num">112</span>
              <span>Emergency services</span>
            </a>
          </div>
        </section>
      </main>
      <footer className="site-footer">
        <p>Mini Project CSE7102, School of Computer Science and Engineering, Presidency University, Bengaluru.</p>
        <p>Built by Shiruvati Narasimha, Abhishek and Arjun under the supervision of Mr. Muthugurunathan G.</p>
      </footer>
    </>
  );
}
