// Public company details only. Replace these values when supplied by the company.
// Leaving a value empty keeps unconfirmed contact links and acceptance claims off the site.
export const siteInfo: {
  location: string;
  address: string;
  mapsUrl: string;
  phone: string;
  email: string;
  // Shown on the policy pages. Indian e-commerce rules expect all of these before the store sells.
  legalName: string;
  gstin: string;
  fssaiLicence: string;
  grievanceOfficer: {name: string; designation: string; phone: string; email: string};
  socialProfiles: {label: "Instagram" | "WhatsApp" | "Facebook"; url: string}[];
} = {
  location: "Coimbatore, Tamil Nadu",
  address: "",
  mapsUrl: "",
  phone: "",
  email: "",
  legalName: "",
  gstin: "",
  fssaiLicence: "",
  grievanceOfficer: {name: "", designation: "", phone: "", email: ""},
  socialProfiles: [
    {label: "Instagram", url: "https://www.instagram.com/dharmikfoods/"},
    {label: "WhatsApp", url: "https://wa.me/919500066086"},
    {label: "Facebook", url: "https://www.facebook.com/profile.php?id=61596996063446"},
  ],
};
