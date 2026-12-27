import type { InquiryStatus } from "@/types/database";

export const INQUIRY_STATUSES: InquiryStatus[] = [
  "New",
  "Contacted",
  "Quotation Sent",
  "Closed",
];

export const DEFAULT_PRODUCT_UNITS = [
  "Pieces",
  "Packets",
  "Boxes",
  "Rolls",
  "Bundles",
  "Meters",
  "Sets",
] as const;

export const INDIAN_STATES = [
  "Andhra Pradesh",
  "Arunachal Pradesh",
  "Assam",
  "Bihar",
  "Chhattisgarh",
  "Goa",
  "Gujarat",
  "Haryana",
  "Himachal Pradesh",
  "Jharkhand",
  "Karnataka",
  "Kerala",
  "Madhya Pradesh",
  "Maharashtra",
  "Manipur",
  "Meghalaya",
  "Mizoram",
  "Nagaland",
  "Odisha",
  "Punjab",
  "Rajasthan",
  "Sikkim",
  "Tamil Nadu",
  "Telangana",
  "Tripura",
  "Uttar Pradesh",
  "Uttarakhand",
  "West Bengal",
  "Andaman and Nicobar Islands",
  "Chandigarh",
  "Dadra and Nagar Haveli and Daman and Diu",
  "Delhi",
  "Jammu and Kashmir",
  "Ladakh",
  "Lakshadweep",
  "Puducherry",
] as const;

export const ENQUIRY_PROCESS_STEPS = [
  {
    step: "01",
    title: "Browse Irrigation Components",
    description:
      "Explore categories including Connectors & Fittings, Grommet, Take-off, End Cap, Punch, Stakes, and Black Ghadi Pipe.",
  },
  {
    step: "02",
    title: "Choose Size, Unit & Quantity",
    description:
      "Select exact diameters, variants, packaging units (pieces, packets, boxes, or rolls), and required quantities.",
  },
  {
    step: "03",
    title: "Build Your Requirement List",
    description:
      "Add multiple products into My Requirements as you navigate across categories — adjust quantities anytime.",
  },
  {
    step: "04",
    title: "Submit Once & Receive Follow-up",
    description:
      "Submit your location and contact details once to receive a reference number while our team gets your enquiry directly.",
  },
] as const;

export const WHY_CHOOSE_HIGHLIGHTS = [
  {
    title: "Dedicated Drip Accessory Range",
    description:
      "From precision barbed fittings and EPDM-grade grommets to field punch tools and black Ghadi pipes under one catalogue.",
  },
  {
    title: "Configurable Sizes & Bulk Units",
    description:
      "Request exact quantities in pieces, packets, boxes, or pipe rolls tailored to retail, dealer, or farm-scale installations.",
  },
  {
    title: "Black Lay-Flat Ghadi Pipe Focus",
    description:
      "Supplying black agricultural lay-flat Ghadi pipes with configurable diameters, roll lengths, wall thickness, and pressure ratings.",
  },
  {
    title: "Transparent Reference Tracking",
    description:
      "Every requirement submission generates a unique reference code and structured product summary for clean quotation coordination.",
  },
] as const;
