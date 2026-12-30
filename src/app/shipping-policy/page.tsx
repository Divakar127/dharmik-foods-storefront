import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, PolicySection } from "../../components/policy-page";
import { getStoreRules } from "../../lib/api";
import { money } from "../../shared/catalog";

export const revalidate = 0;
export const metadata: Metadata = { alternates: { canonical: "/shipping-policy" }, title: "Shipping and delivery | Dharmik Foods", description: "Where Dharmik Foods delivers, what delivery costs, and how to follow your order." };

export default async function ShippingPolicy() {
  const rules = await getStoreRules();
  return <PolicyPage path="/shipping-policy" title="Shipping and delivery" updated="24 December 2026" intro="Where we deliver, what it costs and how to follow your order.">
    <PolicySection id="where-we-deliver" title="Where we deliver">
      <p>We deliver to selected PIN codes in and around Coimbatore, Tamil Nadu. <Link className="text-link" href="/#delivery">Check your PIN code</Link> before you order. Checkout also checks it, and won’t accept an address we can’t reach.</p>
    </PolicySection>
    <PolicySection id="delivery-charges" title="Delivery charges">
      <p>Any delivery charge is shown in your cart and at checkout before you place the order. If none applies, it says “Free”.</p>
    </PolicySection>
    <PolicySection id="when-your-order-arrives" title="When your order arrives">
      <p>We start preparing your order once it is confirmed: when your online payment is verified{rules?.cod?.enabled ? ", or when you place a cash on delivery order" : ""}. {rules?.slots_enabled ? "You choose a delivery slot at checkout. If we can’t keep to it, we will contact you." : "We don’t promise a fixed delivery time. If you need your order by a certain day, please ask us before ordering."}</p>
    </PolicySection>
    <PolicySection id="following-your-order" title="Following your order">
      <p>Your order page shows each step, from packing to delivery. When a courier carries your order, it also shows the courier’s name and tracking number.</p>
    </PolicySection>
    {rules?.cod?.enabled && <PolicySection id="cash-on-delivery" title="Cash on delivery"><p>Cash on delivery is available for orders up to {money(rules.cod.max_order_value)}. Please have the amount ready when your order arrives.</p></PolicySection>}
    <PolicySection id="if-a-delivery-fails" title="If a delivery fails">
      <p>Please check your address and phone number, and be reachable on the day. If the courier can’t deliver and the order comes back to us, contact us and we will arrange what happens next, including any refund due.</p>
    </PolicySection>
    <PolicySection id="damaged-or-missing-items" title="Damaged or missing items">
      <p>Tell us from your order page. Our <Link className="text-link" href="/refund-policy">returns and refunds policy</Link> explains how.</p>
    </PolicySection>
  </PolicyPage>;
}
