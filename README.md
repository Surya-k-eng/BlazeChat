# BlazeChat 💬🔥

A real-time chat app with a campus-game twist: **InterLink**, a consent-based shared map where two friends see which grid zone each other is in.

## 🌍 Live Demo
**Try it:** [glittering-crumble-99325f.netlify.app](https://glittering-crumble-99325f.netlify.app)

---

## ✨ Features

### Chat
- **Real-time messaging** with Firebase Firestore
- **Email & password auth** (Firebase Authentication)
- **Block handling** and per-chat unread highlighting
- **Emoji picker** and cartoon avatars generated with DiceBear

### 🔗 InterLink (campus map game)
- Send an InterLink request from any chat; the other person must **accept**
- Both users open a shared **campus map split into an 8×6 grid of zones**
- Tap a zone to say where you are. Your avatar pins to it on both screens, in your own colour
- Your zone **blinks in your colour for 10 seconds** after you move
- **Cooldown rule:** after every 2 InterLinks, a 30-minute cooldown starts
- **Privacy by design:** only the grid zone is shared (never exact location), requests expire after 2 minutes, links auto-end after 15 minutes, and "Hide me" / "End" wipe your zone

### Identity & presence
- **Reddit-style random usernames** (`Brave-Falcon-4821`) with a 🎲 shuffle button, plus avatar shuffle
- **Active / inactive status** with a live dot in the chat list, chat header and profile. It updates automatically from a heartbeat and tab visibility, and can be switched manually

### UI
- Layout scales with the browser window (tested at 100% zoom, not just zoomed out)
- Glassmorphism panels, custom login page

---

## 🛠️ Tech Stack
<p align="left">
  <img src="https://img.shields.io/badge/React-Frontend-61DAFB?style=for-the-badge&logo=react&logoColor=20232A">
  <img src="https://img.shields.io/badge/Firebase-Backend-FFCA28?style=for-the-badge&logo=firebase&logoColor=000000">
  <img src="https://img.shields.io/badge/State-Zustand-000000?style=for-the-badge">
  <img src="https://img.shields.io/badge/Vite-Build_Tool-646CFF?style=for-the-badge&logo=vite&logoColor=white">
</p>

---

## 🧠 How InterLink works
Each pair of users shares one Firestore document (`interlinks/{uidA_uidB}`) holding the request status, start time and each person's zone. Every client writes only its own zone and its own cooldown counters, and reads the other person's through a live `onSnapshot` listener. A manager component watches requests and sessions, opens the map when a link goes live, and applies the cooldown rule.

---

## ⚙️ Installation & Setup
1. Clone the repo: `git clone https://github.com/Surya-k-eng/BlazeChat.git`
2. Install dependencies: `npm install`
3. Create a `.env` file in the project root:
   ```
   VITE_API_KEY=your_firebase_web_api_key
   ```
4. Start the dev server: `npm run dev`
5. In Firebase, allow signed-in users to read/write the `interlinks` collection and to update their own `users/{uid}` document.

---

## 🗺️ Roadmap
- Real satellite map (Leaflet) with GPS-based zone detection
- Drop-and-collect objects on the map
- Optional QR check-ins for fair play
- Mobile-friendly layout

---

## 🙏 Credits
Starter icons and background came from [Lama Dev's React Firebase chat template](https://github.com/safak/react-firebase-chat). Avatars by [DiceBear](https://www.dicebear.com/).

Made by [Surya](https://github.com/Surya-k-eng)