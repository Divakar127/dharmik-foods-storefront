import type { Metadata } from "next";
import Link from "next/link";
import { TrackingChoice } from "../../components/visitor-tracking";
import { PolicyPage, PolicySection, PolicyTable } from "../../components/policy-page";

export const metadata: Metadata = { alternates: { canonical: "/cookies" }, title: "Cookie policy | Dharmik Foods", description: "The cookies and browser storage the Dharmik Foods store uses, what each one is for, how long it lasts and how to change your choice." };

// Keep these lists in step with lib/shop-server.ts, shared/theme.tsx and shared/tracking.ts.
export default function Cookies() {
  return <PolicyPage path="/cookies" title="Cookie policy" updated="30 December 2026" intro="The cookies and browser storage this store uses, and how to control them.">
    <PolicySection id="what" title="What cookies are">
      <p>Cookies are small files a website saves in your browser so it can remember something, such as the items in your cart. Browser storage does a similar job, but stays on your device and isn’t sent to us with each page.</p>
    </PolicySection>
    <PolicySection id="essential" title="Essential cookies">
      <p>The store needs these to work, so they’re always on.</p>
      <PolicyTable label="Essential cookies" columns={["Cookie", "What it does", "How long it lasts"]} rows={[
        [<code key="c">df_customer_session</code>, "Keeps you signed in", "7 days, or until you sign out"],
        [<code key="c">df_guest_cart</code>, "Remembers your cart before you sign in", "30 days"],
        [<code key="c">df_oauth_state</code>, "Protects you while you sign in with Google", "10 minutes"],
        [<code key="c">df_color_theme</code>, "Remembers whether you chose the light or dark display", "1 year"],
      ]}/>
    </PolicySection>
    <PolicySection id="optional" title="Optional cookies">
      <p>These help us see how the shop is used and how well our ads work. They’re set only if you allow them.</p>
      <PolicyTable label="Optional cookies" columns={["Cookie", "What it does", "How long it lasts"]} rows={[
        [<><code>_ga</code>, <code>_ga_*</code></>, "Google Analytics: tells one visitor from another and counts visits", "Up to 2 years"],
        [<><code>_fbp</code>, <code>_fbc</code></>, "Meta Pixel, when we run ads with Meta: shows which ads led to a visit or an order", "Up to 90 days"],
      ]}/>
    </PolicySection>
    <PolicySection id="choice" title="Change your choice">
      <TrackingChoice/>
      <p>Turning them off also deletes the ones already saved. The shop works the same either way. The <Link className="text-link" href="/privacy#measuring">privacy policy</Link> explains what Google and Meta receive.</p>
    </PolicySection>
    <PolicySection id="storage" title="What your browser remembers">
      <p>Your browser also keeps some choices on your device: your delivery PIN code, language, saved products, recent searches, display settings and your answer about optional cookies. If you allow measuring, it also keeps a short list of order numbers so that no order is counted twice. These stay until you clear them.</p>
      <p>The live chat, run by Bquile, keeps its own information in your browser so your conversation can continue. Razorpay and Google may set their own cookies when you pay or sign in with them, under their own policies.</p>
    </PolicySection>
    <PolicySection id="browser" title="Browser settings">
      <p>You can delete or block cookies in your browser’s settings. If you block essential cookies, you won’t be able to sign in, keep a cart or place an order.</p>
    </PolicySection>
  </PolicyPage>;
}
