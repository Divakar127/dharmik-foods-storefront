// Card-style acceptance marks drawn inline (no external requests). Each renders on a white tile.
type Method = "Cash" | "UPI" | "Cards" | "Visa" | "Mastercard" | "RuPay";

function Visa() {
  return <svg viewBox="0 0 48 16" width="40" height="13" aria-hidden="true"><text x="24" y="13.5" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" fontWeight="900" fontStyle="italic" fontSize="15.5" letterSpacing="-.4" fill="#1a1f71">VISA</text></svg>;
}
function Mastercard() {
  return <svg viewBox="0 0 38 24" width="34" height="22" aria-hidden="true"><circle cx="13" cy="12" r="10" fill="#eb001b"/><circle cx="25" cy="12" r="10" fill="#f79e1b"/><path d="M19 4a10 10 0 0 1 0 16 10 10 0 0 1 0-16Z" fill="#ff5f00"/></svg>;
}
function RuPay() {
  return <svg viewBox="0 0 58 18" width="50" height="16" aria-hidden="true"><text x="0" y="14" fontFamily="Arial, sans-serif" fontWeight="800" fontStyle="italic" fontSize="15" fill="#1b4a8c">RuPay</text><path d="M48 3h4l-4 12h-4Z" fill="#f47920"/><path d="M53 3h4l-4 12h-4Z" fill="#00843d"/></svg>;
}
function Upi() {
  return <svg viewBox="0 0 46 18" width="40" height="16" aria-hidden="true"><text x="0" y="14.5" fontFamily="Arial, sans-serif" fontWeight="800" fontStyle="italic" fontSize="16" fill="#3a3b3c">UPI</text><path d="M33 2l6 7-6 7 2-7Z" fill="#f47920"/><path d="M38 2l6 7-6 7 2-7Z" fill="#00843d"/></svg>;
}
function Cash() {
  return <svg viewBox="0 0 60 20" width="50" height="17" aria-hidden="true"><rect x="1" y="3" width="22" height="14" rx="2.5" fill="none" stroke="#2f6b3c" strokeWidth="1.8"/><circle cx="12" cy="10" r="3.2" fill="none" stroke="#2f6b3c" strokeWidth="1.8"/><text x="27" y="14.5" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="12" fill="#2f6b3c">Cash</text></svg>;
}
function Cards() {
  return <svg viewBox="0 0 62 20" width="52" height="17" aria-hidden="true"><rect x="1" y="3" width="22" height="14" rx="2.5" fill="none" stroke="#1b3027" strokeWidth="1.8"/><path d="M1 8h22" stroke="#1b3027" strokeWidth="2.6"/><text x="27" y="14.5" fontFamily="Arial, sans-serif" fontWeight="700" fontSize="12" fill="#1b3027">Cards</text></svg>;
}
const marks: Record<Method, () => React.ReactElement> = { Visa, Mastercard, RuPay, UPI: Upi, Cash, Cards };
const names: Record<Method, string> = { Visa:"Visa", Mastercard:"Mastercard", RuPay:"RuPay", UPI:"UPI", Cash:"Cash", Cards:"Debit and credit cards" };

export function PaymentMarks({ methods }: { methods: Method[] }) {
  return <ul className="payment-marks" aria-label="Accepted payment methods">{methods.map(method => { const Mark = marks[method]; return <li key={method} title={names[method]} data-name={method === "Cards" ? "Cards" : names[method]}><Mark/><span className="sr-only">{names[method]}</span></li>; })}</ul>;
}
