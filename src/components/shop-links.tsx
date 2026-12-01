"use client";
import Link from "next/link";
import { useCommerce } from "./commerce";
import { useSignIn } from "./sign-in-dialog";
import { Icon } from "./icons";

export function ShopLinks() {
  const { user, cart, loading } = useCommerce();
  const { openSignIn } = useSignIn();
  return <div className="shop-links">
    {user ? <Link href="/account" className="shop-link header-profile-link" aria-label="My profile and orders" title="My profile and orders"><span className="header-profile-icon"><Icon name="user" size={21}/><span className="header-profile-dot"/></span><span>Profile</span></Link> : <button type="button" className="shop-link header-sign-in" onClick={openSignIn} disabled={loading} aria-label="Sign in" title="Sign in"><Icon name="user" size={22}/><span>Sign in</span></button>}
    <Link href="/cart" className="shop-link cart-link" aria-label={`Cart, ${cart?.item_count || 0} items`} title="Cart"><span className="cart-icon"><Icon name="cart" size={22}/><b>{cart?.item_count || 0}</b></span><span>Cart</span></Link>
  </div>;
}
