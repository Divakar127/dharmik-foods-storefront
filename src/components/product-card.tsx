import { imageFor, money, type Product } from "../shared/catalog";
import { AddToCart } from "./commerce";
import { SaveButton } from "./saved";
export function ProductCard({ product }: { product: Product }) {
  return <article className={`product-card smooth-product-card${product.available ? "" : " unavailable"}`}>
    <SaveButton id={product.id} name={product.name}/>
    <a className="product-link" href={`/products/${product.id}`} aria-label={`${product.name}`}>
      <div className="product-image"><img src={imageFor(product)} alt={product.name} loading="lazy" width={600} height={600}/>{!product.available && <span className="unavailable-label">Currently unavailable</span>}</div>
      <div className="product-info"><h3>{product.name}</h3><span className="product-pack">{product.pack_size}</span></div>
    </a><div className="card-purchase-row"><div className="card-price"><strong>{money(product.price)}</strong><span className={`product-stock${product.available ? "" : " stock-out"}`}><span/>{product.available ? (product.stock < 10 ? `Only ${product.stock} left` : "In stock") : "Unavailable"}</span></div><AddToCart id={product.id} available={product.available} compact name={product.name}/></div>
  </article>;
}
