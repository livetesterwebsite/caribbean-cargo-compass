import { useRef, useState } from "react";
import { inchesPerPixel, measureInches, REFERENCES, type Pt } from "@/lib/pallet-scan";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";

type Target = "ref" | "lengthIn" | "widthIn" | "heightIn";
const LABEL: Record<Target, string> = { ref: "the reference", lengthIn: "the length", widthIn: "the width", heightIn: "the height" };

/** Tap two points to mark a distance. Mark the reference first, then each side. Accurate only when the photo is taken square-on. */
export function PhotoMeasure({ src, onMeasured }: { src: string; onMeasured: (key: "lengthIn" | "widthIn" | "heightIn", inches: number) => void }) {
  const img = useRef<HTMLImageElement>(null);
  const [target, setTarget] = useState<Target>("ref");
  const [refInches, setRefInches] = useState<number>(REFERENCES[0].inches);
  const [points, setPoints] = useState<Pt[]>([]);
  const [shown, setShown] = useState<Pt[]>([]);
  const [scale, setScale] = useState<number | null>(null);
  const [error, setError] = useState("");
  const [done, setDone] = useState<Partial<Record<Target, number>>>({});

  const click = (e: React.MouseEvent) => {
    const el = img.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const view = { x: e.clientX - r.left, y: e.clientY - r.top };
    const real = { x: view.x * (el.naturalWidth / r.width), y: view.y * (el.naturalHeight / r.height) };
    const nextReal = [...points, real], nextView = [...shown, view];
    setError("");
    if (nextReal.length < 2) { setPoints(nextReal); setShown(nextView); return; }
    try {
      if (target === "ref") { setScale(inchesPerPixel(Math.hypot(nextReal[0]!.x - nextReal[1]!.x, nextReal[0]!.y - nextReal[1]!.y), refInches)); setDone({ ...done, ref: refInches }); setTarget("lengthIn"); }
      else { if (!scale) throw new Error("Mark the reference first."); const inches = measureInches(nextReal[0]!, nextReal[1]!, scale); onMeasured(target, inches); setDone({ ...done, [target]: inches }); }
    } catch (err) { setError(err instanceof Error ? err.message : "Could not measure."); }
    setPoints([]); setShown([]);
  };

  return <div className="space-y-2 text-sm">
    <div className="flex flex-wrap items-end gap-2">
      <label>Reference in the photo<select className="ml-2 h-9 rounded-md border bg-card px-2" onChange={e => setRefInches(Number(e.target.value))} defaultValue={REFERENCES[0].inches}>{REFERENCES.map(r => <option key={r.label} value={r.inches}>{r.label}</option>)}</select></label>
      <label>Length (in)<Input className="ml-2 w-24" type="number" min={0} value={refInches || ""} onChange={e => setRefInches(Number(e.target.value))} /></label>
    </div>
    <div className="flex flex-wrap gap-2">{(Object.keys(LABEL) as Target[]).map(t => <Button key={t} type="button" size="sm" variant={target === t ? "default" : "outline"} onClick={() => { setTarget(t); setPoints([]); setShown([]); }}>{t === "ref" ? "Set reference" : `Measure ${LABEL[t].replace("the ", "")}`}{done[t] ? ` (${done[t]} in)` : ""}</Button>)}</div>
    <p role="status">{`Tap the two ends of ${LABEL[target]}.`}{points.length === 1 ? " One point set." : ""}</p>
    {error && <p role="alert" className="text-destructive">{error}</p>}
    <div className="relative inline-block max-w-full cursor-crosshair" onClick={click}>
      <img ref={img} src={src} alt="Pallet to measure" className="max-h-96 max-w-full select-none" draggable={false} />
      {shown.map((p, i) => <span key={i} className="pointer-events-none absolute h-3 w-3 -translate-x-1/2 -translate-y-1/2 rounded-full bg-red-600 ring-2 ring-white" style={{ left: p.x, top: p.y }} />)}
    </div>
    <p className="text-muted-foreground">Estimates only. Take the photo straight on, and keep the reference level with the side you measure. For exact sizes, use a tape measure and type the values.</p>
  </div>;
}
