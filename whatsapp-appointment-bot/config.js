module.exports = {
  // ─── Server ────────────────────────────────────────────────────────────────
  PORT: process.env.PORT || 3000,

  // ─── Razorpay ──────────────────────────────────────────────────────────────
  RAZORPAY_KEY_ID: process.env.RAZORPAY_KEY_ID || "rzp_test_XXXXXXXXXXXX",
  RAZORPAY_KEY_SECRET:
    process.env.RAZORPAY_KEY_SECRET || "your_razorpay_key_secret",
  RAZORPAY_WEBHOOK_SECRET:
    process.env.RAZORPAY_WEBHOOK_SECRET || "your_webhook_secret",

  // ─── Clinic ────────────────────────────────────────────────────────────────
  CONSULTATION_FEE: 500, // in INR

  DOCTOR: {
name: "Dr. Nithin",
phone: "+91 XXXXXXXXXX",
timings: "Mon–Sat: 9:00 AM – 6:00 PM",
specialization: "Homeopathy",
},

CLINIC: {
name: "Nithins Homeopathy",
address: "YOUR_CLINIC_ADDRESS_HERE",
landmark: "YOUR_LANDMARK_HERE",
mapsLink: "YOUR_GOOGLE_MAPS_LINK_HERE",
},


  // ─── Treatments ────────────────────────────────────────────────────────────
  TREATMENTS: [
    {
      name: "Hair Loss",
      emoji: "💆",
      desc: "Alopecia, thinning hair, dandruff & scalp disorders",
    },
    {
      name: "Skin Disorders",
      emoji: "🌿",
      desc: "Eczema, psoriasis, acne, pigmentation & rashes",
    },
    {
      name: "Allergies",
      emoji: "🤧",
      desc: "Dust, food, seasonal & skin allergy treatments",
    },
    {
      name: "Arthritis",
      emoji: "🦴",
      desc: "Joint pain, rheumatoid & osteoarthritis management",
    },
  ],
};
