import { deleteField, doc, getDoc, runTransaction, setDoc, updateDoc } from "firebase/firestore";
import { db } from "./firebase";

export const BLINK_MS = 10_000;              // a zone blinks in its owner's colour for 10s
export const COOLDOWN_MS = 30 * 60_000;      // cooldown after every 2 interlinks
export const LINKS_BEFORE_COOLDOWN = 2;
export const REQUEST_TTL_MS = 2 * 60_000;    // an unanswered request expires
export const SESSION_MS = 15 * 60_000;       // a link auto-ends so nobody stays "linked" forever

export const pairId = (a, b) => [a, b].sort().join("_");
export const linkRef = (a, b) => doc(db, "interlinks", pairId(a, b));

const cooldownLeft = async (uid) => {
  const snap = await getDoc(doc(db, "users", uid));
  return Math.max(0, (snap.data()?.interlinkCooldownUntil || 0) - Date.now());
};

const mins = (ms) => Math.ceil(ms / 60_000);

// Everything below returns { ok: true } or { ok: false, message } so the UI can toast it.

export const sendRequest = async (me, peer) => {
  const mine = await cooldownLeft(me);
  if (mine > 0) return { ok: false, message: `InterLink is cooling down for ${mins(mine)} more min.` };

  const theirs = await cooldownLeft(peer.id);
  if (theirs > 0) return { ok: false, message: `${peer.username} is on InterLink cooldown for ${mins(theirs)} more min.` };

  const existing = (await getDoc(linkRef(me, peer.id))).data();
  if (existing?.status === "active" && Date.now() < existing.startedAt + SESSION_MS) {
    return { ok: false, message: "You already have an active InterLink with this person." };
  }

  await setDoc(linkRef(me, peer.id), {
    from: me,
    to: peer.id,
    participants: [me, peer.id],
    status: "pending",
    createdAt: Date.now(),
    zones: {},
  });
  return { ok: true };
};

export const acceptRequest = async (me, link) => {
  const mine = await cooldownLeft(me);
  if (mine > 0) return { ok: false, message: `InterLink is cooling down for ${mins(mine)} more min.` };
  await updateDoc(linkRef(link.from, link.to), { status: "active", startedAt: Date.now(), zones: {} });
  return { ok: true };
};

// decline, cancel or end: all just close the doc and wipe shared zones
export const closeLink = (a, b, by) =>
  updateDoc(linkRef(a, b), { status: "ended", endedBy: by, endedAt: Date.now(), zones: {} });

export const setMyZone = (me, peerId, cell) =>
  updateDoc(linkRef(me, peerId), {
    [`zones.${me}`]: cell === null ? deleteField() : { cell, at: Date.now() },
  });

// Called once per link, per person, when it goes live.
export const countLink = (uid) =>
  runTransaction(db, async (tx) => {
    const ref = doc(db, "users", uid);
    const d = (await tx.get(ref)).data() || {};
    const count = (d.interlinkCount || 0) + 1;
    if (count >= LINKS_BEFORE_COOLDOWN) {
      // the 30 min clock starts when this second link is over (see finishLinks)
      tx.update(ref, { interlinkCount: 0, cooldownPending: true });
    } else {
      tx.update(ref, { interlinkCount: count });
    }
  });

// Called whenever there is no active link: starts the cooldown if the last link was the 2nd.
export const finishLinks = (uid) =>
  runTransaction(db, async (tx) => {
    const ref = doc(db, "users", uid);
    const d = (await tx.get(ref)).data() || {};
    if (d.cooldownPending) {
      tx.update(ref, { cooldownPending: false, interlinkCooldownUntil: Date.now() + COOLDOWN_MS });
    }
  });
