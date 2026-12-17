"use client";
import { useCommerce } from "./commerce";

// A slim animated bar under the header whenever a cart change is saving, so work in progress is always visible.
export function HeaderProgress() {
  const { busy } = useCommerce();
  return <div className={`header-progress${busy ? " is-active" : ""}`} role="progressbar" aria-hidden={!busy} aria-label="Saving your cart"/>;
}
