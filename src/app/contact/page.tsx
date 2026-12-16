import Link from "next/link";
import { Footer } from "../../components/shell";
import { ContactForm } from "../../components/contact-form";
import "./contact.css";
export const metadata = { alternates: { canonical: "/contact" }, title:"Contact Us | Dharmik Foods", description:"Contact Dharmik Foods about products, orders, delivery, wholesale and feedback." };
export default function ContactPage() {
  return <><main id="main-content" className="container contact-page"><nav className="breadcrumb" aria-label="Breadcrumb"><Link href="/">Home</Link> / <span>Contact us</span></nav><div className="contact-heading"><p className="eyebrow">CONTACT DHARMIK FOODS</p><h1>We’re here to help.</h1><p>Questions about your everyday essentials? Let’s talk.</p></div><ContactForm/></main><Footer/></>;
}
