import type { SiteSettingsEntity } from "@/models/admin.model";

export const DEFAULT_SITE_SETTINGS: SiteSettingsEntity = {
  id: "default",
  companyName: "DishaEnterprises",
  logoUrl: null,
  announcementText:
    "Agricultural Drip Irrigation Components, Fittings & Black Ghadi Pipe — Direct Requirement & Bulk Enquiry Platform",
  contactNumber: "+91 98000 00000",
  whatsappNumber: "+91 98000 00000",
  email: "enquiries@dishaenterprises.example.com",
  address: "Configure your verified business address in Admin → Website Settings",
  city: "District / City",
  state: "State",
  pincode: "000000",
  googleMapsEmbedUrl: null,
  businessHours: "Monday – Saturday: 9:00 AM – 6:30 PM IST",
  aboutIntro:
    "DishaEnterprises supplies precision drip irrigation components, fittings, and black agricultural lay-flat Ghadi pipes built for reliable field water distribution. Update your full company profile from the Admin Website Settings dashboard.",
  aboutValues: [
    {
      title: "Component Compatibility",
      description:
        "Connectors, grommets, take-offs, end caps, punches, stakes, and black Ghadi pipes curated to work smoothly across standard lateral sizes.",
    },
    {
      title: "Multi-Product Requirement Workflow",
      description:
        "Build a consolidated requirement list across sizes and units instead of sending fragmented messages for each accessory.",
    },
    {
      title: "Direct Owner Response",
      description:
        "Submitted requirements receive a unique reference number and are routed straight to our team for timely quotation and coordination.",
    },
  ],
  socialLinks: {
    facebook: "",
    instagram: "",
    youtube: "",
    linkedin: "",
  },
  footerContent:
    "Precision drip irrigation accessories, lateral fittings, and black Ghadi lay-flat pipes for modern farming networks.",
  updatedAt: "",
};

export const BRAND_COLORS = {
  primary: "#173F2B",
  secondary: "#2E7D50",
  accent: "#B7D96B",
  background: "#F8FAF5",
  text: "#202820",
} as const;
