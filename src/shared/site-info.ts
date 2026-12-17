// Public company details only. Replace these values when supplied by the company.
// Leaving a value empty keeps unconfirmed contact links and acceptance claims off the site.
export const siteInfo: {
  location: string;
  address: string;
  mapsUrl: string;
  phone: string;
  email: string;
  socialProfiles: {label: string; url: string}[];
  acceptedPayments: ("Cash" | "UPI" | "Cards" | "Visa" | "Mastercard" | "RuPay")[];
} = {
  location: "Coimbatore, Tamil Nadu",
  address: "",
  mapsUrl: "",
  phone: "",
  email: "",
  socialProfiles: [],
  acceptedPayments: ["UPI", "Visa", "Mastercard", "RuPay", "Cash"],
};
