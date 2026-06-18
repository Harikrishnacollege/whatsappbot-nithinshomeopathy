const { Client, LocalAuth } = require("whatsapp-web.js");
const qrcode = require("qrcode-terminal");
const express = require("express");
const bodyParser = require("body-parser");
const crypto = require("crypto");

const config = require("./config");
const { handleMessage } = require("./handlers/messageHandler");
const { handleWebhook } = require("./handlers/webhookHandler");

// ─── WhatsApp Client ──────────────────────────────────────────────────────────
const client = new Client({
  authStrategy: new LocalAuth({ clientId: "clinic-bot" }),
  puppeteer: {
    headless: true,
    args: ["--no-sandbox", "--disable-setuid-sandbox"],
  },
});

client.on("qr", (qr) => {
  console.log("\n📱  Scan the QR code below with WhatsApp:\n");
  qrcode.generate(qr, { small: true });
  console.log(
    "\nAfter scanning, wait for 'Client is ready!' message before testing.\n"
  );
});

client.on("ready", () => {
  console.log("✅  WhatsApp client is ready!");
  console.log(`🔗  Customer link: https://wa.me/91YOURNUMBER?text=Hi\n`);
});

client.on("auth_failure", (msg) => {
  console.error("❌  Authentication failed:", msg);
});

client.on("disconnected", (reason) => {
  console.warn("⚠️   Client disconnected:", reason);
});

client.on("message", async (message) => {
  try {
    await handleMessage(client, message);
  } catch (err) {
    console.error("Error handling message:", err);
  }
});

client.initialize();

// ─── Webhook Server (Razorpay) ────────────────────────────────────────────────
const app = express();

// Raw body needed for signature verification
app.use(
  "/webhook/razorpay",
  bodyParser.raw({ type: "application/json" }),
  async (req, res) => {
    try {
      await handleWebhook(client, req, res);
    } catch (err) {
      console.error("Webhook error:", err);
      res.status(500).json({ error: "Internal server error" });
    }
  }
);

app.use(bodyParser.json());

app.get("/health", (req, res) => {
  res.json({ status: "ok", uptime: process.uptime() });
});

app.listen(config.PORT, () => {
  console.log(`🚀  Webhook server running on port ${config.PORT}`);
  console.log(
    `📡  Razorpay webhook URL: http://YOUR_PUBLIC_IP:${config.PORT}/webhook/razorpay\n`
  );
});
