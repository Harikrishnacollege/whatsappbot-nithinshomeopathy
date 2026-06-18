const Razorpay = require("razorpay");
const crypto = require("crypto");
const config = require("../config");

const razorpay = new Razorpay({
  key_id: config.RAZORPAY_KEY_ID,
  key_secret: config.RAZORPAY_KEY_SECRET,
});

/**
 * Create a Razorpay Payment Link for the appointment booking.
 * @param {Object} params
 * @param {string} params.bookingId
 * @param {string} params.name     - Customer name
 * @param {string} params.phone    - Customer phone (with country code)
 * @param {string} params.date
 * @param {string} params.time
 * @returns {Promise<string>} short_url of the payment link
 */
async function createPaymentLink({ bookingId, name, phone, date, time }) {
  const amountPaise = config.CONSULTATION_FEE * 100; // Razorpay uses paise

  const payload = {
    amount: amountPaise,
    currency: "INR",
    accept_partial: false,
    description: `Appointment on ${date} at ${time} – ${config.CLINIC.name}`,
    customer: {
      name,
      contact: phone,
    },
    notify: {
      sms: false,
      email: false,
    },
    reminder_enable: false,
    notes: {
      bookingId,
      appointmentDate: date,
      appointmentTime: time,
    },
    callback_url: `http://YOUR_PUBLIC_IP:${config.PORT}/webhook/razorpay`,
    callback_method: "get",
  };

  const link = await razorpay.paymentLink.create(payload);
  return link.short_url;
}

/**
 * Verify Razorpay webhook signature.
 * @param {Buffer} rawBody  - Raw request body (Buffer)
 * @param {string} signature - x-razorpay-signature header value
 * @returns {boolean}
 */
function verifyWebhookSignature(rawBody, signature) {
  const expected = crypto
    .createHmac("sha256", config.RAZORPAY_WEBHOOK_SECRET)
    .update(rawBody)
    .digest("hex");
  return expected === signature;
}

module.exports = { createPaymentLink, verifyWebhookSignature };
