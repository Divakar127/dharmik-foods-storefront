import type { Metadata } from "next";
import Link from "next/link";
import { TrackingChoice } from "../../components/visitor-tracking";
import { PolicyPage, PolicySection, PolicyTable } from "../../components/policy-page";

export const metadata: Metadata = { alternates: { canonical: "/privacy" }, title: "Privacy policy | Dharmik Foods", description: "What information Dharmik Foods collects, why we need it, who handles it, how long we keep it, and how to see, correct or delete it." };

const summary = <section className="policy-summary" aria-labelledby="summary-title">
  <h2 id="summary-title">In short</h2>
  <ul>
    <li>We collect what we need to run your account, deliver your order and answer you.</li>
    <li>We don’t sell your information.</li>
    <li>Razorpay handles online payments. We never store your card number, CVV or UPI PIN.</li>
    <li>Visit measurement and WhatsApp offers stay off unless you turn them on.</li>
    <li>You can ask to see, correct or delete your information at any time.</li>
  </ul>
</section>;

export default function Privacy() {
  return <PolicyPage path="/privacy" title="Privacy policy" updated="30 December 2026" intro="How Dharmik Foods collects, uses and protects your personal information when you use this store." summary={summary}>
    <PolicySection id="scope" title="About this policy">
      <p>Dharmik Foods runs this store and decides how the personal information described here is used. This policy covers our website, your account, your orders, and the forms and messages you send us through the store.</p>
      <p>Other websites we link to, such as our social media pages, have their own privacy policies.</p>
    </PolicySection>
    <PolicySection id="collect" title="Information we collect">
      <h3>Your account</h3>
      <p>Your name, email address and phone number, and when and how you signed in. If you sign in with Google, we also keep your Google account identifier. We never see your Google password, and we don’t ask for your contacts, files or calendar. If you sign in with WhatsApp, Meta receives your number so it can send you a code.</p>
      <h3>Your cart and orders</h3>
      <p>The products in your cart and, for each order, your contact details, delivery address, items, prices, payment status, delivery progress, returns and refunds. If you use them, we also keep your reviews, reward points, referrals and regular-order reminders.</p>
      <h3>Payments</h3>
      <p>Razorpay’s order and payment references, the type of payment and its status. Your card and UPI details go to Razorpay, not to us. For a cash on delivery refund, we ask for the UPI or bank details needed to pay you.</p>
      <h3>Gifts</h3>
      <p>The name, address and mobile number of the person receiving your gift, and your message. We use these only to deliver that order. Please make sure they’re happy for you to share their details.</p>
      <h3>Messages, requests and applications</h3>
      <p>What you send through the contact form or live chat, the contact you leave on a sold-out product, your newsletter sign-up, and the business, supply and certification details in a vendor application. We also keep our notes on handling them.</p>
      <h3>Location</h3>
      <p>If you choose to use your current location, your browser sends your coordinates so Google can find the address and we can check whether we deliver there. You can type a PIN code instead.</p>
      <h3>Technical information</h3>
      <p>Like any website, our servers receive your internet address and basic browser details when you visit. We use these to run the store and limit misuse.</p>
    </PolicySection>
    <PolicySection id="use" title="How we use it">
      <ul>
        <li><strong>To run your account:</strong> sign you in and keep your cart and saved choices.</li>
        <li><strong>To fulfil your order:</strong> take payment, pack, deliver, and send you updates about it.</li>
        <li><strong>To put things right:</strong> handle cancellations, returns, refunds and complaints.</li>
        <li><strong>To answer you:</strong> reply to messages and review vendor applications.</li>
        <li><strong>To keep the store safe:</strong> prevent fraud, false orders and misuse.</li>
        <li><strong>To meet our legal duties:</strong> keep tax, accounting and food safety records.</li>
        <li><strong>To improve the store:</strong> understand which products and pages are useful.</li>
      </ul>
      <p>We use your information because you agreed to it, because you gave it to us for that purpose, such as placing an order, or because the law requires it. Our staff can see customer details, carts, sign-in history and orders so they can help you and run the store.</p>
    </PolicySection>
    <PolicySection id="offers" title="Offers and reminders">
      <p>We send WhatsApp cart reminders and offers only if you turn them on. You can turn them off in <Link className="text-link" href="/account">your account</Link>. A regular-order reminder is sent only if you set one up, and a back-in-stock message only if you ask for it.</p>
      <p>If you join the newsletter, we keep your email address and when you agreed. Every newsletter will have an unsubscribe link. Messages about an order you’ve placed aren’t marketing, so they’re sent whatever you choose here.</p>
    </PolicySection>
    <PolicySection id="sharing" title="Who we share it with">
      <p>We don’t sell your information. We share only what each service needs to do its job.</p>
      <PolicyTable label="Services that handle your information" columns={["Service", "What it does"]} rows={[
        ["Razorpay", "Takes online payments and pays refunds"],
        ["Delivery partners", "Receive the name, address, phone number, email address and order contents needed to deliver your order"],
        ["Meta (WhatsApp)", "Sends sign-in codes and the WhatsApp messages you ask for"],
        ["Google", "Provides Google sign-in and address search and, if you allow it, visit measurement"],
        ["Bquile", "Runs the live chat"],
        ["Email provider", "Sends order emails"],
        ["Hosting and database providers", "Store the website and its data for us"],
      ]}/>
      <p>We may also share information when the law, a court or a government authority requires it, or to protect someone’s safety or legal rights. Some of these companies may process information outside India.</p>
    </PolicySection>
    <PolicySection id="measuring" title="Cookies and measuring visits">
      <p>We use a few essential cookies to keep you signed in and remember your cart. Our <Link className="text-link" href="/cookies">cookie policy</Link> lists each one.</p>
      <p>If you allow it, we also use Google Analytics, and Meta Pixel when we run ads with Meta. They show us which pages and products people look at, what they add to their cart and buy, and which ads brought them here. Google and Meta receive those details with cookie identifiers and technical details about your device, and may link them to an account you have with them. We don’t send them your name, phone number, email or address. None of this loads unless you agree, and the shop works the same if you don’t.</p>
      <TrackingChoice/>
    </PolicySection>
    <PolicySection id="keeping" title="How long we keep it">
      <PolicyTable label="How long we keep information" columns={["Information", "How long"]} rows={[
        ["Sign-in codes", "Work once and expire after 5 minutes"],
        ["Sign-in sessions", "7 days"],
        ["Unused carts", "30 days after the last change"],
        ["Back-in-stock requests", "30 days after we message you, or 180 days if the product doesn’t return"],
        ["Account details", "While you keep your account, unless you ask us to delete them"],
        ["Order, payment and refund records", "As long as tax and accounting law requires"],
        ["Newsletter sign-up", "Until you ask us to delete it. If you unsubscribe, we keep a record so we don’t email you again"],
        ["Messages and vendor applications", "While we need them to deal with your request and any follow-up"],
      ]}/>
    </PolicySection>
    <PolicySection id="security" title="How we protect it">
      <p>The store uses an encrypted connection. Sign-in cookies can’t be read by scripts on the page, and staff must sign in to see customer details. We don’t store card details at all.</p>
      <p>No online service can promise complete security. If a breach affects your personal information, we will tell you and the authorities as the law requires. Please never share a sign-in code with anyone, including someone who says they work for us.</p>
    </PolicySection>
    <PolicySection id="rights" title="Your choices and rights">
      <p>You can ask us to:</p>
      <ul>
        <li>tell you what information we hold about you and give you a copy</li>
        <li>correct or update anything that is wrong or incomplete</li>
        <li>delete information we no longer need</li>
        <li>stop using information you agreed to share, by withdrawing your permission</li>
        <li>look into a complaint about how we’ve handled your information</li>
      </ul>
      <p>Send your request through the <Link className="text-link" href="/contact">contact form</Link>. We may need to confirm it’s you before we act. Withdrawing permission doesn’t affect what we did before, and we must keep some order records by law even after an account is deleted.</p>
      <p>India’s Digital Personal Data Protection Act, 2023 is coming into force in stages. As its provisions take effect, you will also have the rights it gives you, including naming someone to act for you if you die or become unable to, and complaining to the Data Protection Board of India if we haven’t resolved your concern.</p>
    </PolicySection>
    <PolicySection id="children" title="Children">
      <p>You must be 18 or older to place an order, or order with a parent or guardian. We don’t knowingly collect information from children without a parent’s or guardian’s permission. If you think a child has given us their details, tell us and we will delete them.</p>
    </PolicySection>
    <PolicySection id="changes" title="Changes to this policy">
      <p>We update this page when the way we handle information changes, and show the new date at the top. If a change affects you in an important way, we will make it clear in the store before it applies.</p>
    </PolicySection>
  </PolicyPage>;
}
