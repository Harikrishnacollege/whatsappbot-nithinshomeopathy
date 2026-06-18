const config = require("../config");
const { getUser, saveUser, clearUserSession } = require("../utils/store");
const { handleBookingFlow } = require("./bookingHandler");

// ─── Main Menu ────────────────────────────────────────────────────────────────
function mainMenu() {
  return (
    `👋 Hello! Welcome to *${config.CLINIC.name}*\n\n` +
    `Please choose an option:\n\n` +
    `1️⃣  Book Appointment\n` +
    `2️⃣  Treatments\n` +
    `3️⃣  Contact Doctor\n` +
    `4️⃣  Clinic Address\n\n` +
    `_Reply with the number of your choice._`
  );
}

// ─── Treatments ───────────────────────────────────────────────────────────────
function treatmentsMenu() {
  const list = config.TREATMENTS.map(
    (t) => `${t.emoji} *${t.name}*\n   ${t.desc}`
  ).join("\n\n");

  return (
    `🏥 *Treatments We Offer*\n\n` +
    list +
    `\n\n_For appointments, reply *hi* and choose option 1._`
  );
}

// ─── Contact Doctor ───────────────────────────────────────────────────────────
function contactDoctor() {
  const d = config.DOCTOR;
  return (
    `👨‍⚕️ *${d.name}*\n` +
    `🔬 ${d.specialization}\n\n` +
    `📞 Phone: ${d.phone}\n` +
    `🕐 Timings: ${d.timings}\n\n` +
    `_For online booking, reply *hi* → option 1._`
  );
}

// ─── Clinic Address ───────────────────────────────────────────────────────────
function clinicAddress() {
  const c = config.CLINIC;
  return (
    `📍 *${c.name}*\n\n` +
    `🏠 ${c.address}\n` +
    `🗺️ Landmark: ${c.landmark}\n\n` +
    `📌 Google Maps: ${c.mapsLink}\n\n` +
    `_Reply *hi* to go back to the main menu._`
  );
}

// ─── Handler ──────────────────────────────────────────────────────────────────
async function handleMessage(client, message) {
  // Ignore group messages and status updates
  if (message.from.includes("@g.us") || message.from === "status@broadcast")
    return;

  const phone = message.from; // e.g. 919876543210@c.us
  const body = message.body.trim().toLowerCase();
  const user = getUser(phone) || {};

  // ── Greeting → Main Menu ──────────────────────────────────────────────────
  if (["hi", "hello", "hey", "menu", "start", "0"].includes(body)) {
    clearUserSession(phone);
    await message.reply(mainMenu());
    saveUser(phone, { step: "main_menu" });
    return;
  }

  // ── Active Booking Flow ───────────────────────────────────────────────────
  if (user.step && user.step.startsWith("booking_")) {
    await handleBookingFlow(client, message, user, phone);
    return;
  }

  // ── Main Menu Selections ──────────────────────────────────────────────────
  if (user.step === "main_menu" || !user.step) {
    switch (body) {
      case "1":
        saveUser(phone, { step: "booking_name" });
        await message.reply(
          `📋 *Book an Appointment*\n\n` +
            `Please enter your *full name*:`
        );
        break;

      case "2":
        await message.reply(treatmentsMenu());
        saveUser(phone, { step: "main_menu" });
        break;

      case "3":
        await message.reply(contactDoctor());
        saveUser(phone, { step: "main_menu" });
        break;

      case "4":
        await message.reply(clinicAddress());
        saveUser(phone, { step: "main_menu" });
        break;

      default:
        await message.reply(
          `❓ I didn't understand that.\n\n` + mainMenu()
        );
        saveUser(phone, { step: "main_menu" });
    }
    return;
  }

  // ── Fallback ──────────────────────────────────────────────────────────────
  await message.reply(
    `Reply *hi* to see the main menu. 😊`
  );
}

module.exports = { handleMessage };
