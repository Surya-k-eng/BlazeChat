import { create } from "zustand";

// Live InterLink state, filled by <InterlinkManager/> and read everywhere else.
export const useLinkStore = create((set) => ({
  session: null,     // { id, peerId, startedAt } while a link is active
  outgoing: null,    // pending request I sent
  meData: null,      // my user doc (interlinkCount, interlinkCooldownUntil)
  mapOpen: false,

  setLive: (patch) => set(patch),
  openMap: () => set({ mapOpen: true }),
  closeMap: () => set({ mapOpen: false }),
  reset: () => set({ session: null, outgoing: null, meData: null, mapOpen: false }),
}));
