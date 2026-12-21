"use client";
import { createContext, useCallback, useContext, useEffect, useState } from "react";

/*
 * Interface language for the shopping path (cart, checkout, orders, account extras).
 * Product names and descriptions come from the catalog and stay as entered.
 * Tamil and Hindi strings were drafted for launch and should be reviewed by a native speaker.
 */
export const languages = [
  { code: "en", label: "English", native: "English" },
  { code: "ta", label: "Tamil", native: "தமிழ்" },
  { code: "hi", label: "Hindi", native: "हिन्दी" },
] as const;
export type Language = (typeof languages)[number]["code"];
const storageKey = "df_lang";

const en = {
  "lang.label": "Language",
  "cart.title": "Your cart",
  "cart.items": "{n} items",
  "cart.item": "1 item",
  "cart.emptyTitle": "Your cart is empty",
  "cart.emptyText": "Discover traditional staples and everyday favourites.",
  "cart.explore": "Explore the range",
  "cart.summary": "Order summary",
  "cart.subtotal": "Subtotal",
  "cart.delivery": "Delivery",
  "cart.free": "Free",
  "cart.total": "Total",
  "cart.checkout": "Proceed to checkout",
  "cart.continue": "Continue shopping",
  "cart.remove": "Remove",
  "cart.saveLater": "Save for later",
  "checkout.title": "Checkout.",
  "checkout.intro": "Confirm your delivery address and slot, then choose how to pay.",
  "checkout.details": "Delivery details",
  "checkout.foods": "Your selected foods",
  "checkout.payment": "Payment method",
  "checkout.payOnline": "Pay online",
  "checkout.cod": "Cash on delivery",
  "checkout.place": "Place order →",
  "checkout.pay": "Continue to payment →",
  "points.title": "Reward points",
  "points.use": "Use {n} points",
  "points.saves": "Saves {amount} on this order",
  "points.have": "You have {n} points",
  "points.min": "Points can be used from {n} points.",
  "points.line": "Points ({n})",
  "slots.title": "Delivery slot",
  "slots.choose": "Choose when you'd like your order delivered.",
  "slots.today": "Today",
  "slots.tomorrow": "Tomorrow",
  "slots.left": "{n} left",
  "slots.full": "Full",
  "slots.none": "No delivery slots are open right now. Please try again later.",
  "slots.loading": "Loading delivery slots…",
  "recs.together": "Frequently bought together",
  "recs.cart": "Customers also added",
  "recs.similar": "You may also like",
  "again.title": "Buy again",
  "again.text": "Your regulars, ready to add.",
  "again.button": "Add these items to cart",
  "again.adding": "Adding…",
  "again.added": "Added to your cart.",
  "again.skipped": "Not available now: {names}",
  "again.viewCart": "View cart",
  "repeat.title": "Regular order",
  "repeat.text": "We'll remind you on WhatsApp when it's time to order these again. Nothing is charged automatically.",
  "repeat.every": "Remind me every",
  "repeat.days": "{n} days",
  "repeat.save": "Set reminder",
  "repeat.saved": "Reminder set for {date}.",
  "repeat.next": "Next reminder {date}",
  "repeat.stop": "Stop",
  "repeat.due": "Time to restock",
  "repeat.list": "Regular orders",
  "repeat.empty": "Set a regular order from any past order to get a reminder when it's time to restock.",
  "repeat.open": "Order again",
  "rewards.title": "Rewards",
  "rewards.balance": "Points balance",
  "rewards.worth": "Worth {amount}",
  "rewards.earn": "Earn {n} points for every ₹100 on delivered orders. Use them at checkout for up to {p}% of a bill.",
  "rewards.history": "Points history",
  "rewards.noHistory": "No points yet. They arrive when an order is delivered.",
  "rewards.refer": "Refer a friend",
  "rewards.referText": "Your friend gets {a} points and you get {b} when their first order is delivered.",
  "rewards.code": "Your code",
  "rewards.copy": "Copy",
  "rewards.copied": "Copied",
  "rewards.share": "Share on WhatsApp",
  "rewards.joined": "{n} friends joined",
  "rewards.enter": "Have a referral code?",
  "rewards.apply": "Apply",
  "rewards.referred": "Referral code added. Your welcome points arrive with your first delivery.",
  "prefs.title": "WhatsApp updates",
  "prefs.text": "Get a reminder if you leave items in your cart, and occasional offers. You can turn this off any time.",
  "prefs.on": "Send me WhatsApp updates",
  "prefs.needPhone": "Add a phone number to your account first.",
};
type Key = keyof typeof en;

const ta: Partial<Record<Key, string>> = {
  "lang.label": "மொழி",
  "cart.title": "உங்கள் கூடை",
  "cart.items": "{n} பொருட்கள்",
  "cart.item": "1 பொருள்",
  "cart.emptyTitle": "உங்கள் கூடை காலியாக உள்ளது",
  "cart.emptyText": "பாரம்பரிய உணவுப் பொருட்களையும் அன்றாடத் தேவைகளையும் கண்டறியுங்கள்.",
  "cart.explore": "பொருட்களைப் பாருங்கள்",
  "cart.summary": "ஆர்டர் சுருக்கம்",
  "cart.subtotal": "கூட்டுத்தொகை",
  "cart.delivery": "டெலிவரி",
  "cart.free": "இலவசம்",
  "cart.total": "மொத்தம்",
  "cart.checkout": "செக்அவுட் செய்யுங்கள்",
  "cart.continue": "தொடர்ந்து வாங்குங்கள்",
  "cart.remove": "நீக்கு",
  "cart.saveLater": "பின்னர் வாங்க சேமி",
  "checkout.title": "செக்அவுட்.",
  "checkout.intro": "டெலிவரி முகவரியையும் நேரத்தையும் உறுதிசெய்து, பணம் செலுத்தும் முறையைத் தேர்வுசெய்யுங்கள்.",
  "checkout.details": "டெலிவரி விவரங்கள்",
  "checkout.foods": "நீங்கள் தேர்ந்தெடுத்தவை",
  "checkout.payment": "பணம் செலுத்தும் முறை",
  "checkout.payOnline": "ஆன்லைனில் செலுத்து",
  "checkout.cod": "டெலிவரியின்போது பணம்",
  "checkout.place": "ஆர்டர் செய் →",
  "checkout.pay": "பணம் செலுத்தத் தொடரவும் →",
  "points.title": "ரிவார்டு புள்ளிகள்",
  "points.use": "{n} புள்ளிகளைப் பயன்படுத்து",
  "points.saves": "இந்த ஆர்டரில் {amount} சேமிப்பு",
  "points.have": "உங்களிடம் {n} புள்ளிகள் உள்ளன",
  "points.min": "{n} புள்ளிகள் சேர்ந்த பிறகு பயன்படுத்தலாம்.",
  "points.line": "புள்ளிகள் ({n})",
  "slots.title": "டெலிவரி நேரம்",
  "slots.choose": "உங்கள் ஆர்டர் எப்போது வர வேண்டும் எனத் தேர்வுசெய்யுங்கள்.",
  "slots.today": "இன்று",
  "slots.tomorrow": "நாளை",
  "slots.left": "{n} இடங்கள் உள்ளன",
  "slots.full": "நிரம்பியது",
  "slots.none": "இப்போது டெலிவரி நேரங்கள் இல்லை. சிறிது நேரம் கழித்து முயலுங்கள்.",
  "slots.loading": "டெலிவரி நேரங்கள் ஏற்றப்படுகின்றன…",
  "recs.together": "சேர்த்து அடிக்கடி வாங்கப்படுபவை",
  "recs.cart": "மற்றவர்கள் சேர்த்தவை",
  "recs.similar": "உங்களுக்குப் பிடிக்கக்கூடியவை",
  "again.title": "மீண்டும் வாங்கு",
  "again.text": "நீங்கள் வழக்கமாக வாங்குபவை.",
  "again.button": "இவற்றைக் கூடையில் சேர்",
  "again.adding": "சேர்க்கப்படுகிறது…",
  "again.added": "உங்கள் கூடையில் சேர்க்கப்பட்டது.",
  "again.skipped": "இப்போது கிடைக்காதவை: {names}",
  "again.viewCart": "கூடையைப் பார்",
  "repeat.title": "வழக்கமான ஆர்டர்",
  "repeat.text": "மீண்டும் ஆர்டர் செய்ய வேண்டிய நேரத்தில் WhatsApp-இல் நினைவூட்டுவோம். தானாகப் பணம் எடுக்கப்படாது.",
  "repeat.every": "நினைவூட்டல் இடைவெளி",
  "repeat.days": "{n} நாட்கள்",
  "repeat.save": "நினைவூட்டலை அமை",
  "repeat.saved": "{date} அன்று நினைவூட்டுவோம்.",
  "repeat.next": "அடுத்த நினைவூட்டல் {date}",
  "repeat.stop": "நிறுத்து",
  "repeat.due": "மீண்டும் வாங்கும் நேரம்",
  "repeat.list": "வழக்கமான ஆர்டர்கள்",
  "repeat.empty": "பழைய ஆர்டரிலிருந்து வழக்கமான ஆர்டரை அமைத்தால், நேரம் வந்ததும் நினைவூட்டுவோம்.",
  "repeat.open": "மீண்டும் ஆர்டர் செய்",
  "rewards.title": "ரிவார்டுகள்",
  "rewards.balance": "புள்ளி இருப்பு",
  "rewards.worth": "மதிப்பு {amount}",
  "rewards.earn": "டெலிவரியான ஆர்டர்களில் ஒவ்வொரு ₹100-க்கும் {n} புள்ளிகள். செக்அவுட்டில் பில்லின் {p}% வரை பயன்படுத்தலாம்.",
  "rewards.history": "புள்ளி வரலாறு",
  "rewards.noHistory": "இன்னும் புள்ளிகள் இல்லை. ஆர்டர் டெலிவரியானதும் சேரும்.",
  "rewards.refer": "நண்பரைப் பரிந்துரையுங்கள்",
  "rewards.referText": "உங்கள் நண்பரின் முதல் ஆர்டர் டெலிவரியானதும் அவருக்கு {a} புள்ளிகளும் உங்களுக்கு {b} புள்ளிகளும் கிடைக்கும்.",
  "rewards.code": "உங்கள் குறியீடு",
  "rewards.copy": "நகலெடு",
  "rewards.copied": "நகலெடுக்கப்பட்டது",
  "rewards.share": "WhatsApp-இல் பகிர்",
  "rewards.joined": "{n} நண்பர்கள் இணைந்தனர்",
  "rewards.enter": "பரிந்துரைக் குறியீடு உள்ளதா?",
  "rewards.apply": "பயன்படுத்து",
  "rewards.referred": "குறியீடு சேர்க்கப்பட்டது. முதல் டெலிவரியுடன் வரவேற்புப் புள்ளிகள் கிடைக்கும்.",
  "prefs.title": "WhatsApp அறிவிப்புகள்",
  "prefs.text": "கூடையில் பொருட்களை விட்டுச் சென்றால் நினைவூட்டலும், அவ்வப்போது சலுகைகளும் பெறுங்கள். எப்போது வேண்டுமானாலும் நிறுத்தலாம்.",
  "prefs.on": "WhatsApp அறிவிப்புகளை அனுப்பு",
  "prefs.needPhone": "முதலில் உங்கள் கணக்கில் தொலைபேசி எண்ணைச் சேர்க்கவும்.",
};

const hi: Partial<Record<Key, string>> = {
  "lang.label": "भाषा",
  "cart.title": "आपकी कार्ट",
  "cart.items": "{n} सामान",
  "cart.item": "1 सामान",
  "cart.emptyTitle": "आपकी कार्ट खाली है",
  "cart.emptyText": "पारंपरिक राशन और रोज़मर्रा की ज़रूरतें देखें।",
  "cart.explore": "सामान देखें",
  "cart.summary": "ऑर्डर सारांश",
  "cart.subtotal": "उप-योग",
  "cart.delivery": "डिलीवरी",
  "cart.free": "मुफ़्त",
  "cart.total": "कुल",
  "cart.checkout": "चेकआउट करें",
  "cart.continue": "ख़रीदारी जारी रखें",
  "cart.remove": "हटाएँ",
  "cart.saveLater": "बाद के लिए सहेजें",
  "checkout.title": "चेकआउट।",
  "checkout.intro": "डिलीवरी का पता और समय पक्का करें, फिर भुगतान का तरीका चुनें।",
  "checkout.details": "डिलीवरी विवरण",
  "checkout.foods": "आपके चुने हुए सामान",
  "checkout.payment": "भुगतान का तरीका",
  "checkout.payOnline": "ऑनलाइन भुगतान",
  "checkout.cod": "कैश ऑन डिलीवरी",
  "checkout.place": "ऑर्डर करें →",
  "checkout.pay": "भुगतान पर जाएँ →",
  "points.title": "रिवॉर्ड पॉइंट",
  "points.use": "{n} पॉइंट इस्तेमाल करें",
  "points.saves": "इस ऑर्डर पर {amount} की बचत",
  "points.have": "आपके पास {n} पॉइंट हैं",
  "points.min": "{n} पॉइंट होने पर इस्तेमाल कर सकते हैं।",
  "points.line": "पॉइंट ({n})",
  "slots.title": "डिलीवरी का समय",
  "slots.choose": "चुनें कि आपका ऑर्डर कब पहुँचे।",
  "slots.today": "आज",
  "slots.tomorrow": "कल",
  "slots.left": "{n} जगह बाकी",
  "slots.full": "भर गया",
  "slots.none": "अभी कोई डिलीवरी समय उपलब्ध नहीं है। थोड़ी देर बाद कोशिश करें।",
  "slots.loading": "डिलीवरी समय लोड हो रहे हैं…",
  "recs.together": "अक्सर साथ ख़रीदे जाते हैं",
  "recs.cart": "दूसरे ग्राहकों ने यह भी जोड़ा",
  "recs.similar": "आपको यह भी पसंद आ सकता है",
  "again.title": "फिर से ख़रीदें",
  "again.text": "आपकी नियमित ख़रीद, जोड़ने के लिए तैयार।",
  "again.button": "ये सामान कार्ट में जोड़ें",
  "again.adding": "जोड़ रहे हैं…",
  "again.added": "आपकी कार्ट में जोड़ दिया गया।",
  "again.skipped": "अभी उपलब्ध नहीं: {names}",
  "again.viewCart": "कार्ट देखें",
  "repeat.title": "नियमित ऑर्डर",
  "repeat.text": "दोबारा ऑर्डर करने का समय होने पर हम WhatsApp पर याद दिलाएँगे। अपने-आप कोई भुगतान नहीं लिया जाता।",
  "repeat.every": "हर इतने दिन में याद दिलाएँ",
  "repeat.days": "{n} दिन",
  "repeat.save": "रिमाइंडर सेट करें",
  "repeat.saved": "{date} को रिमाइंडर मिलेगा।",
  "repeat.next": "अगला रिमाइंडर {date}",
  "repeat.stop": "बंद करें",
  "repeat.due": "दोबारा मँगाने का समय",
  "repeat.list": "नियमित ऑर्डर",
  "repeat.empty": "किसी पुराने ऑर्डर से नियमित ऑर्डर सेट करें, समय आने पर हम याद दिलाएँगे।",
  "repeat.open": "फिर से ऑर्डर करें",
  "rewards.title": "रिवॉर्ड",
  "rewards.balance": "पॉइंट बैलेंस",
  "rewards.worth": "मूल्य {amount}",
  "rewards.earn": "डिलीवर हुए ऑर्डर पर हर ₹100 पर {n} पॉइंट। चेकआउट पर बिल के {p}% तक इस्तेमाल करें।",
  "rewards.history": "पॉइंट इतिहास",
  "rewards.noHistory": "अभी कोई पॉइंट नहीं। ऑर्डर डिलीवर होने पर मिलेंगे।",
  "rewards.refer": "दोस्त को बुलाएँ",
  "rewards.referText": "दोस्त का पहला ऑर्डर डिलीवर होने पर उन्हें {a} और आपको {b} पॉइंट मिलेंगे।",
  "rewards.code": "आपका कोड",
  "rewards.copy": "कॉपी करें",
  "rewards.copied": "कॉपी हो गया",
  "rewards.share": "WhatsApp पर भेजें",
  "rewards.joined": "{n} दोस्त जुड़े",
  "rewards.enter": "रेफ़रल कोड है?",
  "rewards.apply": "लागू करें",
  "rewards.referred": "रेफ़रल कोड जुड़ गया। पहली डिलीवरी के साथ स्वागत पॉइंट मिलेंगे।",
  "prefs.title": "WhatsApp अपडेट",
  "prefs.text": "कार्ट में सामान छूट जाए तो रिमाइंडर और कभी-कभी ऑफ़र पाएँ। इसे कभी भी बंद कर सकते हैं।",
  "prefs.on": "मुझे WhatsApp अपडेट भेजें",
  "prefs.needPhone": "पहले अपने खाते में फ़ोन नंबर जोड़ें।",
};

const dictionaries: Record<Language, Partial<Record<Key, string>>> = { en, ta, hi };
export type Translate = (key: Key, values?: Record<string, string | number>) => string;

function translate(language: Language): Translate {
  return (key, values) => {
    const text = dictionaries[language][key] ?? en[key];
    return values ? text.replace(/\{(\w+)\}/g, (_, name) => String(values[name] ?? "")) : text;
  };
}

const Context = createContext<{ language: Language; setLanguage: (language: Language) => void; t: Translate }>({
  language: "en", setLanguage: () => {}, t: translate("en"),
});

function stored(): Language {
  try {
    const value = localStorage.getItem(storageKey);
    return languages.some(l => l.code === value) ? value as Language : "en";
  } catch { return "en"; }
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [language, setState] = useState<Language>("en");
  useEffect(() => { setState(stored()); }, []);
  useEffect(() => { document.documentElement.lang = language === "en" ? "en" : language; }, [language]);
  const setLanguage = useCallback((next: Language) => {
    setState(next);
    try { localStorage.setItem(storageKey, next); } catch { /* private mode: keep for this visit */ }
  }, []);
  return <Context.Provider value={{ language, setLanguage, t: translate(language) }}>{children}</Context.Provider>;
}

export function useT() { return useContext(Context); }

export function LanguageSwitcher({ className = "" }: { className?: string }) {
  const { language, setLanguage, t } = useT();
  return <label className={`language-switcher ${className}`.trim()}>
    <span>{t("lang.label")}</span>
    <select value={language} onChange={e => setLanguage(e.target.value as Language)}>
      {languages.map(l => <option key={l.code} value={l.code} lang={l.code}>{l.native}{l.code !== "en" ? ` · ${l.label}` : ""}</option>)}
    </select>
  </label>;
}

/** Runs before hydration so screen readers and fonts see the right language at once. */
export const languageInit = `try{var l=localStorage.getItem("${storageKey}");if(l==="ta"||l==="hi")document.documentElement.lang=l}catch(e){}`;
