"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { shopRequest, useCommerce } from "./commerce";
import { useSignIn } from "./sign-in-dialog";
import { useSaved } from "./saved";
import { Icon, type IconName } from "./icons";
import { money } from "../shared/catalog";
import type { Customer } from "../shared/commerce";

export function initialsFor(name: string) {
  return name.split(/\s+/).filter(Boolean).slice(0, 2).map(part => part[0]).join("").toUpperCase() || "D";
}

function AccountMenu({ user }: { user: Customer }) {
  const { refresh, notifyChange, cart } = useCommerce();
  const { ids } = useSaved();
  const path = usePathname();
  const [open, setOpen] = useState(false), [signingOut, setSigningOut] = useState(false);
  const root = useRef<HTMLDivElement>(null), trigger = useRef<HTMLButtonElement>(null);
  useEffect(() => { setOpen(false); }, [path]);
  useEffect(() => {
    if (!open) return;
    const outside = (event: PointerEvent) => { if (!root.current?.contains(event.target as Node)) setOpen(false); };
    const escape = (event: KeyboardEvent) => { if (event.key === "Escape") { setOpen(false); trigger.current?.focus(); } };
    document.addEventListener("pointerdown", outside); document.addEventListener("keydown", escape);
    return () => { document.removeEventListener("pointerdown", outside); document.removeEventListener("keydown", escape); };
  }, [open]);
  async function signOut() {
    if (signingOut) return;
    setSigningOut(true);
    try { await shopRequest("auth/logout", { method:"POST" }); notifyChange(); await refresh(); setOpen(false); }
    catch { /* The account page reports sign-out failures; keep the menu open so the customer can retry. */ }
    finally { setSigningOut(false); }
  }
  const first = user.name.split(" ")[0] || "there";
  const items: { href: string; label: string; hint?: string; icon: IconName }[] = [
    { href:"/account", label:"My profile", hint:"Details & preferences", icon:"user" },
    { href:"/account#orders", label:"My orders", hint:"Track payments & bills", icon:"box" },
    { href:"/saved", label:"Wishlist", hint:ids.length ? `${ids.length} saved` : "Nothing saved yet", icon:"heart" },
    { href:"/cart", label:"Cart", hint:cart?.item_count ? `${cart.item_count} ${cart.item_count === 1 ? "item" : "items"}` : "Empty", icon:"cart" },
    { href:"/contact", label:"Help & support", icon:"help" },
  ];
  return <div className="header-account-menu" ref={root}>
    <button ref={trigger} type="button" className="shop-link header-account header-profile-link" aria-haspopup="menu" aria-expanded={open} aria-controls="header-account-panel" onClick={() => setOpen(value => !value)}>
      <span className="header-account-avatar is-signed-in" aria-hidden="true">{initialsFor(user.name)}<i/></span>
      <span className="header-account-copy"><small>Hello, {first}</small><strong>Account <Icon name="chevron-down" size={13}/></strong></span>
    </button>
    {open && <div className="header-account-panel" id="header-account-panel" role="menu" aria-label="Account">
      <div className="header-account-panel-head">
        <span className="header-account-avatar is-large" aria-hidden="true">{initialsFor(user.name)}</span>
        <div><strong>{user.name}</strong><small>{user.phone || user.email || "Dharmik Foods member"}</small></div>
      </div>
      <div className="header-account-panel-links">
        {items.map(item => <Link key={item.href} role="menuitem" href={item.href} onClick={() => setOpen(false)}>
          <span className="header-account-panel-icon"><Icon name={item.icon} size={17}/></span>
          <span><strong>{item.label}</strong>{item.hint && <small>{item.hint}</small>}</span>
          <Icon name="arrow" size={14}/>
        </Link>)}
      </div>
      <button type="button" role="menuitem" className="header-account-signout" disabled={signingOut} aria-busy={signingOut} onClick={() => void signOut()}>{signingOut ? <span className="inline-spinner" aria-hidden="true"/> : <Icon name="logout" size={17}/>}{signingOut ? "Signing out…" : "Sign out"}</button>
    </div>}
  </div>;
}

export function ShopLinks() {
  const { user, cart, loading, busy } = useCommerce();
  const { openSignIn } = useSignIn();
  const count = cart?.item_count || 0;
  return <div className="shop-links">
    {user ? <AccountMenu user={user}/> : <button type="button" className="shop-link header-account header-sign-in" onClick={openSignIn} disabled={loading} aria-label="Sign in to your account" title="Sign in">
      <span className="header-account-avatar" aria-hidden="true"><Icon name="user" size={18}/></span>
      <span className="header-account-copy"><small>Hello, sign in</small><strong>Account</strong></span>
    </button>}
    <Link href="/cart" className={`shop-link cart-link header-cart${busy ? " is-busy" : ""}`} aria-busy={busy} aria-label={`Cart, ${count} ${count === 1 ? "item" : "items"}${count && cart ? `, ${money(cart.total)}` : ""}`} title="Cart">
      <span className="cart-icon"><Icon name="cart" size={20}/>{count > 0 && <b>{count > 99 ? "99+" : count}</b>}</span>
      <span className="header-cart-copy"><small>{count ? `${count} ${count === 1 ? "item" : "items"}` : "Your cart"}</small><strong>{count && cart ? money(cart.total) : "Cart"}</strong></span>
    </Link>
  </div>;
}
