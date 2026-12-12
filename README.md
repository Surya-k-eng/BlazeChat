# BlazeChat

A real-time chat app I built with React and Firebase, styled after WhatsApp with a glass-panel look. On top of normal messaging it has InterLink, a small campus-game feature where two friends share which zone of a map they're in.

Live demo: [glittering-crumble-99325f.netlify.app](https://glittering-crumble-99325f.netlify.app)

## What it does

**Chat**
- One-to-one messaging with live updates through Firestore
- Sign up and log in with email and password
- Add users, unread highlighting, and blocking
- Emoji picker
- Cartoon avatars from DiceBear, with a shuffle button on the sign-up form

**InterLink**
- Send an InterLink request from a chat. The other person has to accept.
- Both of you open the same campus map, cut into an 8x6 grid of zones (A1 to H6).
- Tap a zone to set where you are. Your avatar shows up in that zone on both screens, in your own colour, and the zone blinks for 10 seconds after you move.
- After every 2 InterLinks there's a 30 minute cooldown. The button turns into a countdown.
- Only the zone is shared, never exact location. Requests expire after 2 minutes, a link ends by itself after 15, and "Hide me" or "End" clears your zone.

**Usernames and status**
- Sign-up gives you a random Reddit-style name like `Brave-Falcon-4821`, with a dice button to roll a new one
- Active / inactive dot next to every user. It updates from a heartbeat and whether the tab is visible, and you can switch to inactive yourself.

## Built with

React 18, Vite, Firebase (Auth and Firestore), Zustand, DiceBear, emoji-picker-react, react-toastify.

## How InterLink works

Each pair of users shares one Firestore document, `interlinks/{uidA_uidB}`, holding the request status, the start time and each person's zone. A manager component listens to requests and sessions, opens the map when a link goes live, and applies the cooldown. Each client only writes its own zone and its own counters.

## Running it locally

1. `git clone https://github.com/Surya-k-eng/BlazeChat.git`
2. `npm install`
3. Add a `.env` file in the project root:
   ```
   VITE_API_KEY=your_firebase_web_api_key
   ```
4. `npm run dev`

The Firebase project details (auth domain, project id and so on) are in `src/lib/firebase.js`, so swap those for your own project. In Firestore, signed-in users need read and write access to the `interlinks` collection, and each user needs to be able to update their own `users/{uid}` document.

## Known limits

- Zones are picked by tapping. They aren't GPS-verified, so anyone can claim any zone.
- The cooldown is enforced in the client only.
- The layout is built for desktop and isn't mobile-friendly yet.

## Next

- Real satellite map with GPS to pick the zone automatically
- Dropping and collecting objects on the map
- Mobile layout

## Credits

Starter icons and background come from Lama Dev's React Firebase chat template ([safak/react-firebase-chat](https://github.com/safak/react-firebase-chat)). Avatars are from [DiceBear](https://www.dicebear.com/).

Made by [Surya](https://github.com/Surya-k-eng)
