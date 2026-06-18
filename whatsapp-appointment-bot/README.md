# 🏥 WhatsApp Appointment Bot

A production-ready WhatsApp clinic bot built with `whatsapp-web.js` and Razorpay payment links. No Meta API or OpenAI required.

---

## 📁 Project Structure

```
whatsapp-appointment-bot/
├── index.js                  # Entry point: WhatsApp client + webhook server
├── config.js                 # All configuration (keys, clinic info, fees)
├── package.json
├── handlers/
│   ├── messageHandler.js     # Main menu + message routing
│   ├── bookingHandler.js     # Multi-step booking conversation flow
│   └── webhookHandler.js     # Razorpay webhook + payment confirmation
├── utils/
│   ├── store.js              # JSON file read/write (users & appointments)
│   ├── razorpay.js           # Payment link creation + signature verification
│   └── idgen.js              # Booking ID generator
└── data/
    ├── users.json            # User session state
    └── appointments.json     # Appointment records
```

---

## ⚙️ Setup

### 1. Prerequisites

- Node.js v18+ → https://nodejs.org
- Google Chrome or Chromium installed (used by Puppeteer under the hood)
- A Razorpay account → https://razorpay.com
- A public IP or ngrok for Razorpay webhooks

### 2. Install dependencies

```bash
npm install
```

On Ubuntu/Debian, also install Chromium dependencies:

```bash
sudo apt-get install -y \
  libnss3 libatk1.0-0 libatk-bridge2.0-0 libcups2 \
  libxcomposite1 libxdamage1 libxfixes3 libxrandr2 \
  libgbm1 libasound2 libpango-1.0-0 libpangocairo-1.0-0
```

### 3. Configure `config.js`

Open `config.js` and fill in your values:

```js
RAZORPAY_KEY_ID: "rzp_live_XXXXXXXXXXXX",
RAZORPAY_KEY_SECRET: "your_actual_secret",
RAZORPAY_WEBHOOK_SECRET: "set_in_razorpay_dashboard",

DOCTOR: {
  name: "Dr. Your Name",
  phone: "+91 XXXXX XXXXX",
  timings: "Mon–Sat: 10 AM – 1 PM & 5 PM – 8 PM",
},

CLINIC: {
  name: "Your Clinic Name",
  address: "Full address",
  mapsLink: "https://maps.google.com/?q=your+address",
},
```

Also update the `callback_url` in `utils/razorpay.js` and the webhook URL in `index.js` with your actual public IP/domain.

### 4. Start the bot

```bash
node index.js
```

---

## 📱 WhatsApp QR Login

1. Run `node index.js`
2. A QR code will appear in the terminal
3. Open WhatsApp on your phone → **Settings → Linked Devices → Link a Device**
4. Scan the QR code
5. Wait for: `✅ WhatsApp client is ready!`

> The session is saved in `.wwebjs_auth/` — you won't need to scan again unless you log out.

---

## 💳 Razorpay Setup

### Create API Keys
1. Log in to [Razorpay Dashboard](https://dashboard.razorpay.com)
2. Go to **Settings → API Keys → Generate Key**
3. Copy Key ID and Key Secret into `config.js`

### Configure Webhook
1. Go to **Settings → Webhooks → Add New Webhook**
2. URL: `http://YOUR_PUBLIC_IP:3000/webhook/razorpay`
3. Secret: Set a strong secret, copy it into `config.js` as `RAZORPAY_WEBHOOK_SECRET`
4. Events: Enable `payment_link.paid`

### Test with ngrok (local dev)
```bash
npx ngrok http 3000
# Use the https URL as your webhook URL
```

---

## 🔗 Customer WhatsApp Link

Share this link with your patients to start a chat:

```
https://wa.me/91YOURNUMBER?text=Hi
```

Replace `YOURNUMBER` with your 10-digit WhatsApp number (no spaces).

Create a QR code from this URL using any free QR generator and print it in your clinic.

---

## 💬 Bot Flow

```
Patient sends "Hi"
       │
       ▼
   Main Menu
  ┌────────────────────────┐
  │ 1. Book Appointment    │
  │ 2. Treatments          │
  │ 3. Contact Doctor      │
  │ 4. Clinic Address      │
  └────────────────────────┘
       │
  (chooses 1)
       │
       ▼
  Ask Name → Ask Phone → Ask Date → Ask Time
       │
       ▼
  Generate Booking ID (BK-20240614-A3F7)
       │
       ▼
  Create Razorpay Payment Link (₹500)
       │
       ▼
  Send link to patient → Patient pays
       │
       ▼
  Razorpay fires webhook → Bot verifies signature
       │
       ▼
  Mark appointment "Paid" → Send confirmation on WhatsApp
```

---

## 📊 Data Storage

### `data/appointments.json`
```json
{
  "BK-20240614-A3F7": {
    "bookingId": "BK-20240614-A3F7",
    "name": "Rahul Sharma",
    "phone": "9876543210",
    "whatsappPhone": "919876543210@c.us",
    "date": "20/06/2025",
    "time": "10:30 AM",
    "status": "Paid",
    "paymentLink": "https://rzp.io/l/xxxxx",
    "paymentId": "pay_XXXXXXXXXX",
    "paidAt": "2025-06-14T10:45:00.000Z",
    "createdAt": "2025-06-14T10:30:00.000Z"
  }
}
```

### `data/users.json`
Stores conversation step per user (session state). Auto-cleared after booking or "hi".

---

## 🔧 Production Tips

- Use **PM2** to keep the bot running: `npm install -g pm2 && pm2 start index.js --name clinic-bot`
- Use a **VPS** (DigitalOcean, AWS EC2) with a static IP for reliable webhooks
- Keep `data/` in a backup schedule — this is your appointment database
- Use `RAZORPAY_KEY_ID=rzp_live_...` environment variables instead of hardcoding keys
- Monitor logs: `pm2 logs clinic-bot`

---

## 📦 npm Install Commands (quick reference)

```bash
# Full install
npm install

# Individual packages
npm install whatsapp-web.js qrcode-terminal razorpay express body-parser

# Dev tools
npm install --save-dev nodemon
```
