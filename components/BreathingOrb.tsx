"use client";

import { useEffect, useState } from "react";

type Phase = "idle" | "in" | "hold-full" | "out" | "hold-empty";

const SEQUENCE: { phase: Exclude<Phase, "idle">; label: string }[] = [
  { phase: "in", label: "Breathe in" },
  { phase: "hold-full", label: "Hold" },
  { phase: "out", label: "Breathe out" },
  { phase: "hold-empty", label: "Hold" },
];
const SECONDS = 4;

/** Guided box-breathing orb: 4s in, 4s hold, 4s out, 4s hold. */
export default function BreathingOrb({ size = "lg" }: { size?: "lg" | "sm" }) {
  const [running, setRunning] = useState(false);
  const [elapsed, setElapsed] = useState(0); // seconds since start

  useEffect(() => {
    if (!running) return;
    const t = setInterval(() => setElapsed((e) => e + 1), 1000);
    return () => clearInterval(t);
  }, [running]);

  const step = Math.floor(elapsed / SECONDS) % SEQUENCE.length;
  const count = SECONDS - (elapsed % SECONDS);
  const rounds = Math.floor(elapsed / (SECONDS * SEQUENCE.length));

  const phase: Phase = running ? SEQUENCE[step].phase : "idle";
  const label = running ? SEQUENCE[step].label : "Breathe with me";

  const toggle = () => {
    setElapsed(0);
    setRunning((r) => !r);
  };

  return (
    <div className={`orb-wrap orb-${size}`}>
      <div className="orb-stage" aria-hidden="true">
        <div className="orb-ring" />
        <div className={`orb orb-${phase}`} />
      </div>
      <div className="orb-caption" aria-live="polite">
        <p className="orb-label">{label}</p>
        <p className="orb-count">{running ? `${count}` : "Box breathing, 4 seconds each step"}</p>
      </div>
      <button type="button" className="btn btn-quiet" onClick={toggle}>
        {running
          ? rounds > 0
            ? `Stop (${rounds} ${rounds === 1 ? "round" : "rounds"} done)`
            : "Stop"
          : "Start breathing"}
      </button>
    </div>
  );
}
