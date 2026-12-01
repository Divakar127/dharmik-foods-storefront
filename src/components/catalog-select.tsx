"use client";
import { useEffect, useId, useRef, useState } from "react";
import { Icon } from "./icons";

export function CatalogSelect({ name, label, options, defaultValue = "", value: controlledValue, onChange }: {
  name: string; label: string; options: { value: string; label: string }[]; defaultValue?: string; value?: string; onChange?: (value: string) => void;
}) {
  const id = useId(), root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  const [localValue, setValue] = useState(defaultValue), [open, setOpen] = useState(false), [above, setAbove] = useState(false);
  const value = controlledValue ?? localValue;
  const selected = options.find(option => option.value === value) || options[0];
  useEffect(() => {
    if (!open) return;
    const rect = root.current!.getBoundingClientRect();
    setAbove(innerHeight - rect.bottom < Math.min(options.length * 42 + 12, 252) && rect.top > 252);
    root.current?.querySelector<HTMLButtonElement>(`[role=option][aria-selected=true]`)?.focus();
    const dismiss = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    document.addEventListener("pointerdown", dismiss);
    return () => document.removeEventListener("pointerdown", dismiss);
  }, [open, options.length]);
  return <div className={`catalog-select${above ? " opens-above" : ""}`} ref={root} onBlur={event => {
    if (!event.currentTarget.contains(event.relatedTarget)) setOpen(false);
  }} onKeyDown={event => {
    if (event.key === "Escape" && open) { event.preventDefault(); event.stopPropagation(); setOpen(false); trigger.current?.focus(); }
    if (["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) {
      event.preventDefault();
      if (!open) { setOpen(true); return; }
      const choices = [...root.current!.querySelectorAll<HTMLButtonElement>("[role=option]")];
      const index = choices.indexOf(document.activeElement as HTMLButtonElement);
      const next = event.key === "Home" ? 0 : event.key === "End" ? choices.length - 1 : (index + (event.key === "ArrowDown" ? 1 : -1) + choices.length) % choices.length;
      choices[next]?.focus();
    }
  }}>
    <input type="hidden" name={name} value={value}/>
    <button className="catalog-select-trigger" ref={trigger} type="button" aria-label={`${label}: ${selected.label}`} aria-haspopup="listbox" aria-expanded={open} aria-controls={open ? id : undefined} onClick={() => setOpen(!open)}><span>{selected.label}</span><svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="m6 9 6 6 6-6"/></svg></button>
    {open && <div id={id} className="catalog-select-menu" role="listbox" aria-label={label}>{options.map(option => <button type="button" role="option" aria-selected={value === option.value} tabIndex={-1} key={option.value} onClick={() => { setValue(option.value); onChange?.(option.value); setOpen(false); trigger.current?.focus(); }}><span>{option.label}</span>{value === option.value && <Icon name="check" size={16}/>}</button>)}</div>}
  </div>;
}
