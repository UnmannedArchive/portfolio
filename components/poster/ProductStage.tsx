"use client";

import dynamic from "next/dynamic";
import { useState } from "react";
import type { DriftFinish } from "@/components/stage/models/Drift";
import type { SignName } from "@/components/stage/models/Hand";
import s from "./site.module.css";

const Viewer = dynamic(() => import("@/components/stage/Viewer"), { ssr: false });
const Drift = dynamic(() => import("@/components/stage/models/Drift").then((m) => m.Drift), { ssr: false });
const Portal = dynamic(() => import("@/components/stage/models/Portal").then((m) => m.Portal), { ssr: false });
const Hand = dynamic(() => import("@/components/stage/models/Hand").then((m) => m.Hand), { ssr: false });
const FeedomPhone = dynamic(() => import("@/components/stage/models/FeedomPhone"), { ssr: false });
const Molecule = dynamic(() => import("@/components/stage/models/Molecule").then((m) => m.Molecule), { ssr: false });

const SIGNS: SignName[] = ["yes", "no", "who", "drink", "hot", "now", "white", "wrong"];
const FINISHES: { id: DriftFinish; name: string; color: string }[] = [
  { id: "tide", name: "Tide", color: "#1d3d86" },
  { id: "mist", name: "Mist", color: "#7fb4f0" },
  { id: "foam", name: "Foam", color: "#eceeea" },
];

function Choice<T extends string | number>({ label, options, value, onChange }: { label: string; options: { id: T; name: string }[]; value: T; onChange: (v: T) => void }) {
  return (
    <div className={s.choice} role="group" aria-label={label}>
      {options.map((o) => (
        <button key={o.id} type="button" aria-pressed={o.id === value} onClick={() => onChange(o.id)}>
          {o.name}
        </button>
      ))}
    </div>
  );
}

function DriftStage() {
  const [open, setOpen] = useState(false);
  const [finish, setFinish] = useState<DriftFinish>("tide");
  return (
    <>
      <div className={s.viewer}>
        <Viewer label="3D model of the Drift earpiece" yaw={open ? 1.12 : 0.4} bottom={-2} scale={open ? 0.72 : 0.94} onFloor>
          <Drift open={open ? 1 : 0} finish={finish} labels={open} />
        </Viewer>
      </div>
      {open && (
        <p className={s.parts}>Skin pad, heart rate sensor, bone conduction driver, haptic motor, Bluetooth board, battery, shells, and a silicone hook with a wire core.</p>
      )}
      <div className={s.controls}>
        <button type="button" className={s.action} onClick={() => setOpen(!open)}>
          {open ? "Put it back together" : "Take it apart"}
        </button>
        <div className={s.swatches} role="group" aria-label="Finish">
          {FINISHES.map((f) => (
            <button key={f.id} type="button" aria-pressed={f.id === finish} onClick={() => setFinish(f.id)}>
              <i style={{ background: f.color }} />
              {f.name}
            </button>
          ))}
        </div>
      </div>
    </>
  );
}

function ClassportStage() {
  const [open, setOpen] = useState(true);
  return (
    <>
      <div className={s.viewer}>
        <Viewer label="3D model of the Classport portal" yaw={-0.32} bottom={-1.5} scale={1.12}>
          <Portal open={open ? 1 : 0} />
        </Viewer>
      </div>
      <div className={s.controls}>
        <button type="button" className={s.action} onClick={() => setOpen(!open)}>
          {open ? "Close the portal" : "Open the portal"}
        </button>
      </div>
    </>
  );
}

function SignStage() {
  const [sign, setSign] = useState<SignName>("yes");
  return (
    <>
      <div className={s.viewer}>
        <Viewer label={`3D hand signing ${sign}`} yaw={0.3} bottom={-1.34} scale={1.05} onFloor>
          <Hand sign={sign} />
        </Viewer>
      </div>
      <div className={s.controls}>
        <Choice label="Sign" options={SIGNS.map((id) => ({ id, name: id }))} value={sign} onChange={setSign} />
      </div>
    </>
  );
}

function FeedomStage() {
  const [screen, setScreen] = useState(0);
  return (
    <>
      <div className={s.viewer}>
        <Viewer label="3D iPhone running Feedom" yaw={-0.42} bottom={-1.7} scale={0.98}>
          <FeedomPhone index={screen} />
        </Viewer>
      </div>
      <div className={s.controls}>
        <Choice
          label="Screen"
          options={["Pick a mode", "See what changes", "It’s on"].map((name, id) => ({ id, name }))}
          value={screen}
          onChange={setScreen}
        />
      </div>
    </>
  );
}

const COMPOUNDS = ["Ethylene", "Propylene", "Diethylene", "Neopentyl"];

function LatticeStage() {
  const [variant, setVariant] = useState(0);
  const [checking, setChecking] = useState(0);
  const [checked, setChecked] = useState(false);
  const check = () => {
    const start = performance.now();
    const step = (now: number) => {
      const t = Math.min(1, (now - start) / 2200);
      setChecking(t);
      if (t < 1) requestAnimationFrame(step);
      else {
        setChecking(0);
        setChecked(true);
      }
    };
    requestAnimationFrame(step);
  };
  return (
    <>
      <div className={s.viewer}>
        <Viewer label={`3D model of ${COMPOUNDS[variant].toLowerCase()} glycol dibenzoate`} yaw={0.3} bottom={-1.5} scale={1.0}>
          <Molecule variant={variant} checking={checking} />
        </Viewer>
      </div>
      <div className={s.controls}>
        <button type="button" className={s.action} onClick={check} disabled={checking > 0}>
          {checked ? "Check again" : "Check patents"}
        </button>
        <Choice
          label="Glycol dibenzoate compound"
          options={COMPOUNDS.map((name, id) => ({ id, name }))}
          value={variant}
          onChange={setVariant}
        />
      </div>
    </>
  );
}

const STAGES: Record<string, () => React.JSX.Element> = {
  drift: DriftStage,
  classport: ClassportStage,
  signspeak: SignStage,
  feedom: FeedomStage,
  lattice: LatticeStage,
};

export function ProductStage({ slug }: { slug: string }) {
  const Stage = STAGES[slug];
  return Stage ? <Stage /> : null;
}
