import { money,type Product } from "./catalog";
export function unitPrice(product:Product){
 const match=product.pack_size.trim().match(/^(\d+(?:\.\d+)?)\s*(kg|g|ml|l)$/i);
 if(!match)return "";
 const amount=Number(match[1])*(/^(kg|l)$/i.test(match[2])?1000:1);
 if(!amount||!Number.isFinite(amount)||!Number.isFinite(Number(product.price)))return "";
 return `${money(String(Number(product.price)/amount*100))} / 100 ${/^(ml|l)$/i.test(match[2])?"ml":"g"}`;
}
