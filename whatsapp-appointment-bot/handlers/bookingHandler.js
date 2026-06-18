const config = require("../config");
const { saveUser, saveAppointment } = require("../utils/store");
const { createPaymentLink } = require("../utils/razorpay");
const { generateBookingId } = require("../utils/idgen");

// ─── Validation helpers ───────────────────────────────────────────────────────
function isValidPhone(phone) {
  return /^[6-9]\d{9}$/.test(phone.replace(/\s+/g, ""));
}

function isValidDate(dateStr) {
  // Accepts DD/MM/YYYY or DD-MM-YYYY
  const clean = dateStr.replace(/-/g, "/");
  const parts = clean.split("/");
  if (parts.length !== 3) return false;
  const [d, m, y] = parts.map(Number);
  if (!d || !m || !y || y < 2024) return false;
  const date = new Date(y, m - 1, d);
  if (date < new Date()) return false; // must be future date
  return (
    date.getDate() === d && date.getMonth() + 1 === m && date.getFullYear() === y
  );
}

function isValidTime(timeStr) {
  // Accepts HH:MM or H:MM AM/PM
  return /^([01]?\d|2[0-3]):[0-5]\d(\s?(AM|PM|am|pm))?$/.test(
    timeStr.trim()
  );
}

// ─── Booking Flow ─────────────────────────────────────────────────────────────
async function handleBookingFlow(client, message, user, phone) {
  const body = message.body.trim();

  // Allow cancellation at any step
  if (["cancel", "back", "menu", "hi"].includes(body.toLowerCase())) {
    saveUser(phone, { step: "main_menu" });
    await message.reply(
      `❌ Booking cancelled.\n\nReply *hi* to go back to the main menu.`
    );
    return;
  }

  switch (user.step) {
    // ── Step 1: Name ─────────────────────────────────────────────────────────
    case "booking_name": {
      if (body.length < 2) {
        await message.reply(`⚠️ Please enter a valid full name.`);
        return;
      }
      saveUser(phone, { step: "booking_phone", bookingName: body });
      await message.reply(
        `✅ Name recorded: *${body}*\n\n` +
          `Please enter your *10-digit mobile number*:`
      );
      break;
    }

    // ── Step 2: Phone ─────────────────────────────────────────────────────────
    case "booking_phone": {
      const cleaned = body.replace(/\s+/g, "");
      if (!isValidPhone(cleaned)) {
        await message.reply(
          `⚠️ Please enter a valid 10-digit Indian mobile number.\n_Example: 9876543210_`
        );
        return;
      }
      saveUser(phone, { step: "booking_date", bookingPhone: cleaned });
      await message.reply(
        `✅ Phone recorded: *${cleaned}*\n\n` +
          `Please enter the *appointment date*:\n_Format: DD/MM/YYYY (e.g. 20/06/2025)_`
      );
      break;
    }

    // ── Step 3: Date ─────────────────────────────────────────────────────────
    case "booking_date": {
      if (!isValidDate(body)) {
        await message.reply(
          `⚠️ Invalid or past date. Please enter a *future date*.\n_Format: DD/MM/YYYY (e.g. 20/06/2025)_`
        );
        return;
      }
      const dateNorm = body.replace(/-/g, "/");
      saveUser(phone, { step: "booking_time", bookingDate: dateNorm });
      await message.reply(
        `✅ Date recorded: *${dateNorm}*\n\n` +
          `Please enter your preferred *appointment time*:\n` +
          `_Available slots: 10:00 AM – 1:00 PM or 5:00 PM – 8:00 PM_\n` +
          `_Example: 10:30 AM or 17:30_`
      );
      break;
    }

    // ── Step 4: Time → Generate & Send Payment Link ───────────────────────────
    case "booking_time": {
      if (!isValidTime(body)) {
        await message.reply(
          `⚠️ Please enter a valid time.\n_Example: 10:30 AM or 17:00_`
        );
        return;
      }

      const bookingId = generateBookingId();
      const { bookingName, bookingPhone, bookingDate } = user;

      // Save appointment with Pending status
      saveAppointment(bookingId, {
        bookingId,
        name: bookingName,
        phone: bookingPhone,
        whatsappPhone: phone,
        date: bookingDate,
        time: body,
        status: "Pending",
        createdAt: new Date().toISOString(),
      });

      // Clear user session
      saveUser(phone, { step: null });

      // Inform user we're generating the link
      await message.reply(
        `⏳ Generating your payment link, please wait...`
      );

      try {
        const paymentLink = await createPaymentLink({
          bookingId,
          name: bookingName,
          phone: `+91${bookingPhone}`,
          date: bookingDate,
          time: body,
        });

        // Update appointment with payment link
        const { saveAppointment: update } = require("../utils/store");
        update(bookingId, { paymentLink });

        const summary =
          `📋 *Appointment Summary*\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `👤 Name: *${bookingName}*\n` +
          `📞 Phone: *${bookingPhone}*\n` +
          `📅 Date: *${bookingDate}*\n` +
          `🕐 Time: *${body}*\n` +
          `🆔 Booking ID: \`${bookingId}\`\n` +
          `━━━━━━━━━━━━━━━━━━━━\n` +
          `💳 *Consultation Fee: ₹${config.CONSULTATION_FEE}*\n\n` +
          `👇 Click the link below to complete payment:\n` +
          `${paymentLink}\n\n` +
          `_Your appointment will be confirmed after successful payment._\n` +
          `_To cancel, reply *cancel* anytime._`;

        await message.reply(summary);
      } catch (err) {
        console.error("Razorpay error:", err);
        await message.reply(
          `❌ Sorry, we couldn't generate a payment link right now.\n\n` +
            `Please contact us at ${config.DOCTOR.phone} to confirm your appointment.\n` +
            `Your Booking ID is: \`${bookingId}\``
        );
      }
      break;
    }

    default:
      saveUser(phone, { step: "main_menu" });
      await message.reply(`Reply *hi* to see the main menu.`);
  }
}

module.exports = { handleBookingFlow };
