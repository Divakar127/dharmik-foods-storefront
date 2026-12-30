import type { Metadata } from "next";
import Link from "next/link";
import { PolicyPage, PolicySection } from "../../components/policy-page";

export const metadata: Metadata = { alternates: { canonical: "/terms" }, title: "Terms of sale | Dharmik Foods", description: "The terms that apply when you use the Dharmik Foods store and place an order." };

export default function Terms() {
  return <PolicyPage path="/terms" title="Terms of sale" updated="24 December 2026" intro="These terms apply when you use this store or place an order with Dharmik Foods.">
    <PolicySection id="your-account" title="Your account">
      <p>You need an account to order. Please give accurate contact and delivery details and keep them up to date. You must be 18 or older to place an order, or order with a parent or guardian.</p>
    </PolicySection>
    <PolicySection id="products-and-prices" title="Products and prices">
      <p>Prices are in Indian rupees. We check prices and stock again at checkout, and ask you to review your cart if anything has changed. Photos are a guide: natural foods vary in colour, size and shape, and packaging may change.</p>
      <p>If we find an obvious mistake in a price or description after you order, we will contact you before sending anything. You can then confirm the corrected order or cancel it for a full refund.</p>
    </PolicySection>
    <PolicySection id="placing-an-order" title="Placing an order">
      <p>An online order is confirmed once your payment is verified. A cash on delivery order, where offered, is confirmed when you place it. If stock or delivery changes in between, we either confirm the order or refund you.</p>
    </PolicySection>
    <PolicySection id="payment" title="Payment">
      <p>Online payments are handled by Razorpay. We never see or store your full card details or UPI PIN. For cash on delivery, please pay the full amount when your order arrives.</p>
    </PolicySection>
    <PolicySection id="promo-codes-and-reward-points" title="Promo codes and reward points">
      <p>Promo codes and points follow the limits shown when you use them. They have no cash value and can’t be transferred. We may withdraw those obtained through misuse, such as false accounts or referrals.</p>
    </PolicySection>
    <PolicySection id="food-information" title="Food information">
      <p>Always read the label on the pack you receive, especially if you have an allergy. It is the most current source for ingredients, allergens, storage and best-before dates. Product information here, including the “High in fibre, low in sugar” selection, is general information and not medical advice. Please ask your doctor about your own diet.</p>
    </PolicySection>
    <PolicySection id="delivery-cancellations-and-returns" title="Delivery, cancellations and returns">
      <p>Our <Link className="text-link" href="/shipping-policy">shipping and delivery</Link> and <Link className="text-link" href="/refund-policy">returns and refunds</Link> policies are part of these terms.</p>
    </PolicySection>
    <PolicySection id="reviews" title="Reviews">
      <p>Reviews should be honest and based on your own purchase. We check them before they appear, and don’t publish ones that are abusive, unlawful or unrelated to the product.</p>
    </PolicySection>
    <PolicySection id="using-the-store-fairly" title="Using the store fairly">
      <p>Please don’t misuse the store, for example by placing false orders, trying to get into other people’s accounts or disrupting the service. We may cancel orders or close accounts used in this way, and will refund any payment due.</p>
    </PolicySection>
    <PolicySection id="our-responsibility" title="Our responsibility">
      <p>We are responsible for supplying what you ordered, safely and as described. We are not responsible for delays caused by events outside our reasonable control, but we will keep you informed. Nothing in these terms limits your rights under Indian consumer law.</p>
    </PolicySection>
    <PolicySection id="changes-and-governing-law" title="Changes and governing law">
      <p>The terms published when you place an order apply to that order. These terms are governed by the laws of India.</p>
    </PolicySection>
  </PolicyPage>;
}
