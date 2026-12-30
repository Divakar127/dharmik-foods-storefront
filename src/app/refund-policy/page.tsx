import type { Metadata } from "next";
import { PolicyPage, PolicySection } from "../../components/policy-page";
import { getStoreRules } from "../../lib/api";

export const revalidate = 0;
export const metadata: Metadata = { alternates: { canonical: "/refund-policy" }, title: "Returns and refunds | Dharmik Foods", description: "How to cancel a Dharmik Foods order, report a problem with a delivery, and get a refund or replacement." };

export default async function RefundPolicy() {
  const days = (await getStoreRules())?.return_window_days;
  return <PolicyPage path="/refund-policy" title="Returns and refunds" updated="24 December 2026" intro="If something is wrong with your order, tell us and we will review it for a refund or a replacement.">
    <PolicySection id="cancelling-an-order" title="Cancelling an order">
      <p>You can cancel from your order page until the order is packed. After that it can’t be cancelled online, so please contact us. If you had already paid online, cancelling refunds the full amount you paid.</p>
    </PolicySection>
    <PolicySection id="reporting-a-problem" title="Reporting a problem">
      <p>{days === 0 ? "Online return requests are closed at the moment. If something is wrong with your delivery, please contact us as soon as you can." : <>Open the order in your account and choose the items, the reason, and whether you would like a refund or a replacement. {days ? `Please do this within ${days} day${days === 1 ? "" : "s"} of delivery.` : "Your order page shows the last date for a request."}</>}</p>
      <p>You can report items that arrived damaged, were wrong or missing, were expired or close to expiry, or were not of the quality you expected. Please keep the item and its packaging until we have replied, because we may ask to see or collect it.</p>
    </PolicySection>
    <PolicySection id="what-happens-next" title="What happens next">
      <p>We check each request and show the result on your order page. If we don’t approve it, we tell you why. A replacement is sent free of charge and depends on stock. If the item is no longer available, you can have a refund instead.</p>
    </PolicySection>
    <PolicySection id="how-refunds-are-paid" title="How refunds are paid">
      <p>Online payments are refunded through Razorpay to the payment method you used. Once we issue the refund, banks usually take 5 to 7 working days to show it. For cash on delivery orders, we pay the refund by UPI or bank transfer and will ask you for the details.</p>
      <p>When only some items are refunded, the amount takes account of any discount or reward points used on the order. Reward points earned on refunded items are taken back.</p>
    </PolicySection>
    <PolicySection id="orders-we-cant-fulfil" title="Orders we can’t fulfil">
      <p>If stock or delivery to your area changes after you have paid, we review the order and either confirm it or refund you.</p>
      <p>Nothing in this policy limits your rights under Indian consumer law.</p>
    </PolicySection>
  </PolicyPage>;
}
