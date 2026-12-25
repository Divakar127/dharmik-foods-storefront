import type { Metadata } from "next";
import Link from "next/link";
import { TrackingChoice } from "../../components/visitor-tracking";
import { PolicyPage } from "../../components/policy-page";

export const metadata: Metadata = { alternates: { canonical: "/privacy" }, title: "Privacy | Dharmik Foods", description: "What information Dharmik Foods keeps about you, why we need it, who handles it and how to ask for it to be changed or deleted." };

export default function Privacy() {
  return <PolicyPage path="/privacy" title="Privacy" updated="25 December 2026" intro="What we keep about you, why we need it, and the choices you have.">
    <h2>What we store</h2>
    <p><strong>Your account.</strong> Your name, email address and phone number, and when and how you signed in. With Google sign-in we also keep your Google account identifier; we don’t ask for your contacts, files or calendar, and never see your Google password. With WhatsApp sign-in, Meta receives your number to send a code. Codes work once and expire in five minutes.</p>
    <p><strong>Your cart and orders.</strong> The products and quantities in your cart, and for each order your contact details, delivery address, items, prices, payment status, delivery progress, returns and refunds. If you use them, we also keep reviews you write, reward points, referrals and regular-order reminders.</p>
    <p><strong>Gifts.</strong> If you send a gift, we keep the name, address and mobile number of the person receiving it, and your message. We use them only to deliver that order.</p>
    <p><strong>Back-in-stock requests.</strong> The mobile number or email address you leave on a sold-out product. We use it to send one message about that product, and delete it 30 days after that, or after 180 days if the product doesn’t return.</p>
    <p><strong>Payments.</strong> Razorpay handles online payments. We keep its order and payment references, the type of payment and its status. We don’t store card numbers, CVVs or UPI PINs.</p>
    <p><strong>Messages to us.</strong> What you send through the contact form, including your name, email, optional phone number and order number, and our notes on handling it.</p>
    <p><strong>Vendor applications.</strong> The business, contact, supply and certification details you give us, with our review notes and follow-ups.</p>
    <h2>How we use it</h2>
    <p>We use this information to sign you in, keep your cart, take and deliver orders, handle returns and refunds, answer you, prevent misuse, and keep the business records the law requires. We email you about orders you place. Our staff can see customer details, carts, sign-in history and orders so they can help you and run the store.</p>
    <h2>Offers and reminders</h2>
    <p>We send WhatsApp cart reminders and offers only if you turn them on, and you can turn them off from your account. A regular-order reminder is sent only if you set one. If you join the newsletter, we keep your email address and when you agreed. Every newsletter will have an unsubscribe link.</p>
    <h2>Who else handles it</h2>
    <p>We share only what each service needs to do its job: Razorpay for payments, couriers for delivery, our email provider for order emails, Meta for WhatsApp messages, Google for sign-in and address search, Google and Meta for measuring visits if you allow it, Bquile for live chat, and our hosting and database providers. We may also share information when the law requires it. We don’t sell your information.</p>
    <h2>Location</h2>
    <p>If you choose to use your current location, your browser sends your coordinates so Google can find the address and we can check whether we deliver there. You can type a PIN code instead.</p>
    <h2>Cookies and your browser</h2>
    <p>We use essential cookies to keep you signed in, remember your cart and complete sign-in, and one for your display theme. Your browser also remembers choices such as your PIN code, language, saved products and recent searches. The live chat may store its own information to keep your conversation going.</p>
    <h2 id="measuring">Measuring visits and ads</h2>
    <p>If you allow it, we use Google Analytics and Meta Pixel to see which pages and products people look at, what they add to their cart and buy, and which ads brought them here. Google and Meta receive those details with cookie identifiers and technical details about your device, and may link them to an account you have with them. We don’t send them your name, phone number, email or address. None of this loads unless you agree, and the shop works the same if you don’t.</p>
    <TrackingChoice/>
    <h2>How long we keep it</h2>
    <p>Sign-in sessions last seven days and unused carts thirty days. We keep your account while you use it, and order records for as long as tax and accounting law requires. Other information is kept while we need it for the purpose you gave it.</p>
    <h2>Your choices</h2>
    <p>You can ask us for a copy of your information, or to correct or delete it, or withdraw a permission you gave. Use the <Link className="text-link" href="/contact">contact form</Link>. We may need to confirm it’s you, and must keep some order records by law even after an account is deleted.</p>
  </PolicyPage>;
}
