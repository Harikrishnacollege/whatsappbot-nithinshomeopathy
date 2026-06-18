const config = require("../config");
const { verifyWebhookSignature } = require("../utils/razorpay");
const {
  getAppointment,
  updateAppointmentStatus,
} = require("../utils/store");

/**
 * Handle Razorpay webhook events.
 * Expects raw Buffer body for signature verification.
 */
async function handleWebhook(client, req, res) {
  const signature = req.headers["x-razorpay-signature"];

  // ── 1. Verify signature ────────────────────────────────────────────────────
  if (!signature) {
    console.warn("⚠️  Webhook received without signature");
    return res.status(400).json({ error: "Missing signature" });
  }

  const isValid = verifyWebhookSignature(req.body, signature);
  if (!isValid) {
    console.warn("⚠️  Invalid webhook signature");
    return res.status(401).json({ error: "Invalid signature" });
  }

  // ── 2. Parse event ─────────────────────────────────────────────────────────
  let event;
  try {
    event = JSON.parse(req.body.toString());
  } catch {
    return res.status(400).json({ error: "Invalid JSON" });
  }

  console.log(`📡  Webhook received: ${event.event}`);

  // ── 3. Handle payment_link.paid ────────────────────────────────────────────
  if (event.event === "payment_link.paid") {
    const payload = event.payload?.payment_link?.entity;
    const paymentEntity = event.payload?.payment?.entity;

    const bookingId = payload?.notes?.bookingId;

    if (!bookingId) {
      console.warn("⚠️  No bookingId in webhook notes");
      return res.status(200).json({ status: "ignored" });
    }

    const appointment = getAppointment(bookingId);
    if (!appointment) {
      console.warn(`⚠️  Appointment not found: ${bookingId}`);
      return res.status(200).json({ status: "not_found" });
    }

    // Already paid — idempotency guard
    if (appointment.status === "Paid") {
      return res.status(200).json({ status: "already_paid" });
    }

    // ── 4. Mark as Paid ───────────────────────────────────────────────────────
    updateAppointmentStatus(bookingId, "Paid", {
      paymentId: paymentEntity?.id,
      paidAt: new Date().toISOString(),
    });

    console.log(`✅  Booking ${bookingId} marked as Paid`);

    // ── 5. Send WhatsApp confirmation ─────────────────────────────────────────
    try {
      await sendConfirmation(client, appointment, bookingId, paymentEntity?.id);
    } catch (err) {
      console.error("Failed to send WhatsApp confirmation:", err);
      // Don't fail the webhook — payment is already confirmed
    }
  }

  // Always respond 200 quickly
  return res.status(200).json({ status: "ok" });
}

async function sendConfirmation(client, appointment, bookingId, paymentId) {
  const whatsappPhone = appointment.whatsappPhone; // e.g. 919876543210@c.us

  const message =
    `🎉 *Appointment Confirmed!*\n` +
    `━━━━━━━━━━━━━━━━━━━━\n` +
    `👤 Name: *${appointment.name}*\n` +
    `📅 Date: *${appointment.date}*\n` +
    `🕐 Time: *${appointment.time}*\n` +
    `🆔 Booking ID: \`${bookingId}\`\n` +
    (paymentId ? `💳 Payment ID: \`${paymentId}\`\n` : ``) +
    `✅ Status: *Confirmed & Paid*\n` +
    `━━━━━━━━━━━━━━━━━━━━\n\n` +
    `📍 *${config.CLINIC.name}*\n` +
    `${config.CLINIC.address}\n\n` +
    `👨‍⚕️ *${config.DOCTOR.name}* will see you on *${appointment.date}* at *${appointment.time}*.\n\n` +
    `_Please arrive 10 minutes early. Bring any prior prescriptions._\n\n` +
    `For queries, contact: ${config.DOCTOR.phone}`;

  await client.sendMessage(whatsappPhone, message);
  console.log(`📱  Confirmation sent to ${whatsappPhone}`);
}

module.exports = { handleWebhook };
