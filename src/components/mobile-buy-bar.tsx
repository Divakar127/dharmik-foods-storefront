import { AddToCart } from "./commerce";

/** Phone-only fixed purchase bar on the product page (hidden by CSS above 640px). */
export function MobileBuyBar({ id, name, price, pack, available, stock }: { id: number; name: string; price: string; pack: string; available: boolean; stock?: number }) {
  return <div className="mobile-buybar" aria-label="Buy">
    <div className="mobile-buybar-copy"><small>{pack}</small><strong>{price}</strong></div>
    {available ? <AddToCart id={id} available={available} name={name} stock={stock} compact/> : <a className="restock-link" href="#restock">Tell me when it’s back</a>}
  </div>;
}
