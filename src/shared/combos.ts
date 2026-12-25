export type ComboItem = { product_id: number; quantity: number; name: string; pack_size: string; image_url: string; price: string; available: boolean };
export type Combo = { id: string; name: string; description: string; kind: "combo" | "gift"; occasion: string; saving_percent: number; items: ComboItem[]; regular_price: string; saving: string; price: string; available: boolean };
