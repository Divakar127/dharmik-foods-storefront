import type { CSSProperties } from "react";
type Name = "chevron-down" | "search" | "heart" | "arrow" | "check" | "grain" | "seed" | "bottle" | "jar" | "shield" | "leaf" | "close" | "filter" | "cart" | "user" | "location" | "grid" | "pot" | "plus" | "fruit" | "vegetable" | "paw" | "home" | "varieties" | "trash" | "box" | "logout" | "help" | "truck" | "lock" | "store" | "scan" | "send" | "list";
export type IconName = Name;
const paths: Record<Name, React.ReactNode> = {
  "chevron-down": <path d="m6 9 6 6 6-6"/>,
  home: <path d="M3 10.5 12 3l9 7.5V20a1 1 0 0 1-1 1h-5v-6h-6v6H4a1 1 0 0 1-1-1z"/>,
  varieties: <><circle cx="8.5" cy="12" r="5"/><circle cx="15.5" cy="12" r="5"/></>,
  fruit: <><path d="M12 8c-7-5-13 5-7 12 2 3 5 1 7 1s5 2 7-1c6-7 0-17-7-12Z"/><path d="M12 8c0-4 2-6 5-6 0 3-2 5-5 5M12 8 9 4"/></>,
  vegetable: <><path d="m14 7 3 3c2 2 1 4-1 5L3 22 9 9c1-2 3-4 5-2ZM12 3l2 4m7-2-4 5m5-1-5 1M8 13l3 2m0-7 3 3M6 17l2 1"/></>,
  paw: <><ellipse cx="7" cy="6" rx="2" ry="3"/><ellipse cx="17" cy="6" rx="2" ry="3"/><ellipse cx="3" cy="12" rx="2" ry="2.5"/><ellipse cx="21" cy="12" rx="2" ry="2.5"/><path d="M12 12c-3 0-7 5-6 8 1 3 4 0 6 0s5 3 6 0c1-3-3-8-6-8Z"/></>,
  location: <><path d="M20 10c0 6-8 12-8 12S4 16 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.5"/></>,
  grid: <><rect x="3" y="3" width="7" height="7" rx="2"/><rect x="14" y="3" width="7" height="7" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/><rect x="14" y="14" width="7" height="7" rx="2"/></>,
  pot: <><path d="M5 9h14l-1 9a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3L5 9ZM3 9h18M8 5h8M12 3v2M2 12h3m14 0h3"/></>,
  plus: <path d="M12 5v14M5 12h14"/>,
  cart: <><path d="M2 3h3l3 12h11l3-9H6M9 15l-1 3h12"/><circle cx="9" cy="21" r="1"/><circle cx="19" cy="21" r="1"/></>,
  user: <><circle cx="12" cy="7" r="4"/><path d="M4 22v-3a8 8 0 0 1 16 0v3"/></>,
  search: <><circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4.5 4.5"/></>,
  heart: <path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1.1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8Z"/>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  check: <path d="m5 12 4 4L19 6"/>,
  grain: <><path d="M6 21 18 3M10 15C2 13 4 8 4 8s7 0 6 7Zm4-6C7 7 9 3 9 3s6 0 5 6Zm-4 6c1-6 7-5 7-5s1 6-7 5Z"/></>,
  seed: <><path d="M13 3C4 3 1 11 7 16c4 3 11-2 11-8 0-3-2-5-5-5Z"/><path d="m6 19 10-12M14 20c5 2 9-4 7-9"/></>,
  bottle: <><path d="M9 3h6v4l3 4v9H6v-9l3-4V3Zm0 0V1h6v2M6 13h12"/></>,
  jar: <><path d="M6 7h12v13H6zM5 3h14v4H5zM9 12h6v4H9z"/></>,
  shield: <><path d="m12 2 8 4v6c0 5-8 10-8 10s-8-5-8-10V6l8-4Z"/><path d="m8 12 3 3 5-6"/></>,
  leaf: <><path d="M20 3C8 2 2 8 5 15c3 7 15 2 15-12ZM4 21 15 9"/></>,
  close: <path d="m6 6 12 12M6 18 18 6"/>,
  trash: <><path d="M4 7h16M10 11v6m4-6v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></>,
  box: <><path d="m21 8-9-5-9 5 9 5 9-5ZM3 8v8l9 5 9-5V8M12 13v8"/></>,
  logout: <><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3M10 17l-5-5 5-5M5 12h11"/></>,
  help: <><circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7M12 17h.01"/></>,
  truck: <><path d="M2 6h12v10H2zM14 9h4l4 4v3h-8"/><circle cx="6.5" cy="17.5" r="1.8"/><circle cx="17.5" cy="17.5" r="1.8"/></>,
  lock: <><rect x="4" y="11" width="16" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/></>,
  store: <><path d="M3 9 5 4h14l2 5M3 9h18v1a3 3 0 0 1-6 0 3 3 0 0 1-6 0 3 3 0 0 1-6 0V9ZM5 13v8h14v-8M10 21v-5h4v5"/></>,
  scan: <><path d="M4 8V4h4M16 4h4v4M20 16v4h-4M8 20H4v-4M4 12h16"/></>,
  send: <><path d="M4 12 20 4l-5 16-4-6z"/><path d="m11 14 9-10"/></>,
  list: <><path d="M9 6h11M9 12h11M9 18h11"/><path d="M4 6h.01M4 12h.01M4 18h.01"/></>,
  filter: <><path d="M4 6h16M7 12h10M10 18h4"/><circle cx="9" cy="6" r="2"/><circle cx="15" cy="12" r="2"/></>,
};
export function Icon({ name, size = 20, style }: { name: Name; size?: number; style?: CSSProperties }) {
  return <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={style}>{paths[name]}</svg>;
}
export function BrandMark({ variant="foods", cut=false, sizes="(max-width:360px) 122px, (max-width:640px) 136px, (max-width:1024px) 154px, 174px" }: { variant?:"main"|"foods"; /** The mark and letters alone, without the blue panel. */ cut?:boolean; sizes?:string }) {
  const name=(variant==="main"?"dharmik-logo":"dharmik-foods-logo")+(cut?"-cut":"");
  return <img className="brand-logo" data-brand-variant={variant} src={`/brand/${name}-640.webp`} srcSet={[320,640,960].map(width=>`/brand/${name}-${width}.webp ${width}w`).join(", ")} sizes={sizes} alt={variant==="main"?"Dharmik":"Dharmik Foods"} width={2170} height={725}/>;
}
