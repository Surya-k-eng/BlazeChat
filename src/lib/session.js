import { auth } from "./firebase";
import { useChatStore } from "./chatStore";

// Clears the open chat first so the next person to log in on this browser
// never lands in the previous user's conversation.
export const logout = async () => {
  useChatStore.getState().resetChat();
  try {
    await auth.signOut();
  } catch (err) {
    console.error("Logout failed:", err);
  }
};
