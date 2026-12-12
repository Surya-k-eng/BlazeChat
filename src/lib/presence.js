import { useEffect, useState } from "react";
import { doc, onSnapshot, updateDoc } from "firebase/firestore";
import { db } from "./firebase";
import { useNow } from "./useNow";

const BEAT_MS = 45_000;       // heartbeat while the tab is visible
const STALE_MS = 120_000;     // no heartbeat for this long => shown as inactive

let manualInactive = false;   // user chose "appear inactive"

const write = (uid, data) => updateDoc(doc(db, "users", uid), data).catch(() => {});

// Call once after login. Returns a cleanup function.
export const startPresence = (uid, initialManual = false) => {
  manualInactive = !!initialManual;

  const beat = () => {
    if (document.hidden || manualInactive) return;
    write(uid, { status: "active", lastActive: Date.now() });
  };
  const goInactive = () => write(uid, { status: "inactive", lastActive: Date.now() });

  const onVisibility = () => (document.hidden ? goInactive() : beat());

  if (manualInactive) goInactive(); else beat();
  const timer = setInterval(beat, BEAT_MS);
  document.addEventListener("visibilitychange", onVisibility);
  window.addEventListener("pagehide", goInactive);

  return () => {
    clearInterval(timer);
    document.removeEventListener("visibilitychange", onVisibility);
    window.removeEventListener("pagehide", goInactive);
    goInactive();
  };
};

export const setManualInactive = (uid, value) => {
  manualInactive = value;
  return write(uid, {
    manualInactive: value,
    status: value ? "inactive" : "active",
    lastActive: Date.now(),
  });
};

// Live "is this person active?" for any user id.
export const usePresence = (uid) => {
  const [data, setData] = useState(null);
  const now = useNow(30_000);

  useEffect(() => {
    if (!uid) return;
    return onSnapshot(doc(db, "users", uid), (s) => setData(s.data() || null));
  }, [uid]);

  const active = !!data && data.status === "active" && now - (data.lastActive || 0) < STALE_MS;
  return { active, manual: !!data?.manualInactive, lastActive: data?.lastActive || 0 };
};
