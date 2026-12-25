"use client";
import Link from "next/link";
import { AddToCart, useCommerce } from "./commerce";
import { Icon } from "./icons";

type Props = { id: number; name: string; available: boolean; stock?: number };
const useQuantity = (id: number) => useCommerce().cart?.items.find(item => item.product_id === id)?.quantity || 0;

/** Add to cart; once it is in the cart, a quantity stepper beside a clear way to the cart. */
export function ProductPurchase({ id, name, available, stock }: Props) {
  const inCart = useQuantity(id) > 0;
  return <div className={`product-purchase${inCart ? " is-in-cart" : ""}`}>
    <AddToCart id={id} available={available} name={name} stock={stock} detailed={!inCart} compact={inCart} />
    {inCart && <Link href="/cart" className="button product-view-cart">View cart<Icon name="arrow" size={17} /></Link>}
  </div>;
}

/** Phone-only fixed purchase bar on the product page (hidden by CSS above 640px). */
export function MobileBuyBar({ id, name, price, pack, available, stock }: Props & { price: string; pack: string }) {
  const inCart = useQuantity(id) > 0;
  if (!available) return <div className="mobile-buybar" role="group" aria-label="Buy"><div className="mobile-buybar-copy"><small>{pack}</small><strong>{price}</strong></div><a className="restock-link" href="#restock">Tell me when it’s back</a></div>;
  return <div className={`mobile-buybar${inCart ? " is-in-cart" : ""}`} role="group" aria-label="Buy">
    {!inCart && <div className="mobile-buybar-copy"><small>{pack}</small><strong>{price}</strong></div>}
    <AddToCart id={id} available name={name} stock={stock} detailed={!inCart} compact={inCart} />
    {inCart && <Link href="/cart" className="button product-view-cart">View cart<Icon name="arrow" size={17} /></Link>}
  </div>;
}
