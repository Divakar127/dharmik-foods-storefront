"use client";
import { useMemo } from "react";
import type { ProductFamily } from "../shared/families";
import { CardMedia, VarietyStrip, useVarietyCycle } from "./family-directory";

/**
 * Family hero photo: cycles through each variety's own photo (when it has one) in step with a floating
 * variety strip, so the first thing a visitor sees is the range itself.
 */
export function FamilyHeroMedia({ family }: { family: ProductFamily }) {
  const dots = useMemo(() => (family.varieties || []).slice(0, 8), [family.varieties]);
  const cycle = useVarietyCycle(dots.length, 0);
  return <figure className="fh-media">
    <div className="fh-photo" role="img" aria-label={family.image_alt || `${family.name} varieties`}>
      <CardMedia family={family} dots={dots} view={cycle.view} priority />
    </div>
    {dots.length > 1 && <div className="fh-float"><VarietyStrip family={family} dots={dots} cycle={cycle} /></div>}
  </figure>;
}
