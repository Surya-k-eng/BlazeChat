import { create } from "zustand";
import { useUserStore } from "./userStore";

const initialState = {
  chatID: null,
  user: null,
  isCurrentUserBlocked: false,
  isReceiverBlocked: false,
};

export const useChatStore = create((set) => ({
  ...initialState,

  changeChat: (chatID, user) => {
    const currentUser = useUserStore.getState().currentUser;

    // the other user's document may be missing; do nothing instead of crashing
    if (!user || !currentUser) return;

    // check if current user is blocked
    if (user.blocked?.includes(currentUser.id)) {
      return set({
        chatID,
        user: null,
        isCurrentUserBlocked: true,
        isReceiverBlocked: false,
      });
    }

    // check if the receiver is blocked
    if (currentUser.blocked?.includes(user.id)) {
      return set({
        chatID,
        user: user,
        isCurrentUserBlocked: false,
        isReceiverBlocked: true,
      });
    }

    // default case: no blocking
    set({
      chatID,
      user,
      isCurrentUserBlocked: false,
      isReceiverBlocked: false,
    });
  },

  changeBlock: () => {
    set((state) => ({
      ...state,
      isReceiverBlocked: !state.isReceiverBlocked,
    }));
  },

  resetChat: () => set(initialState),
}));
