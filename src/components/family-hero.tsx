"use client";
import Link from "next/link";
import { useMemo, useState } from "react";
import type { ProductFamily } from "../shared/families";
import { displayVarieties, togetherPhoto } from "../shared/family-photos";
import { CardMedia, VarietyStrip, useVarietyCycle } from "./family-directory";

/** Families that also have an interactive 3D page, by slug. */
const view3d: Record<string, string> = { honey: "/honey-3d" };

/** Hero for a range photographed together: it opens on the group photo and stays there until a variety is chosen. */
function TogetherHero({ family }: { family: ProductFamily }) {
  const dots = useMemo(() => displayVarieties(family), [family]);
  const [view, setView] = useState({ index: -1, previous: -1, step: 0 });
  const show = (index: number) => setView(current => index === current.index ? current : { index, previous: current.index, step: current.step + 1 });
  const label = view.index < 0 ? togetherPhoto(family).alt : dots[view.index].name;
  return <figure className="fh-media">
    <div className="fh-photo" role="img" aria-label={label}>
      <CardMedia family={family} dots={dots} view={view} priority />
    </div>
    <div className="fh-choose" role="group" aria-label={`Show a photo of ${family.name.toLocaleLowerCase()}`}>
      {[{ name: "All", swatch: "" }, ...dots].map((variety, position) => <button type="button" key={variety.name} aria-pressed={view.index === position - 1} onClick={() => show(position - 1)}>
        {variety.swatch && <i aria-hidden="true" style={{ background: variety.swatch }} />}{variety.name}
      </button>)}
    </div>
  </figure>;
}

/**
 * Family hero photo: cycles through each variety's own photo (when it has one) in step with a floating
 * variety strip, so the first thing a visitor sees is the range itself.
 */
export function FamilyHeroMedia({ family }: { family: ProductFamily }) {
  return togetherPhoto(family) ? <TogetherHero family={family} /> : <CyclingHero family={family} />;
}

function CyclingHero({ family }: { family: ProductFamily }) {
  const dots = useMemo(() => (family.varieties || []).slice(0, 8), [family.varieties]);
  const cycle = useVarietyCycle(dots.length, 0);
  return <figure className="fh-media">
    <div className="fh-photo" role="img" aria-label={family.image_alt || `${family.name} varieties`}>
      <CardMedia family={family} dots={dots} view={cycle.view} priority />
    </div>
    {/* No prefetch: the 3D files are only downloaded once someone asks for them. */}
    {view3d[family.slug] && <Link className="fh-3d" href={view3d[family.slug]} prefetch={false} aria-label={`View in 3D: ${family.name}`}>
      <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" aria-hidden="true"><path d="m12 2.8 8 4.6v9.2l-8 4.6-8-4.6V7.4l8-4.6ZM4 7.4l8 4.6 8-4.6M12 12v9.2"/></svg>View in 3D
    </Link>}
    {dots.length > 1 && <div className="fh-float"><VarietyStrip family={family} dots={dots} cycle={cycle} /></div>}
  </figure>;
}
