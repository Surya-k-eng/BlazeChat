import { useEffect } from "react"
import Chat from "./components/chat/Chat"
import Detail from "./components/detail/Detail"
import List from "./components/list/List"
import Login from "./components/login/login"
import Notification from "./components/notification/Notification"
import { onAuthStateChanged } from "firebase/auth"
import { auth } from "./lib/firebase"
import { useUserStore } from "./lib/userStore"
import { useChatStore } from "./lib/chatStore"
import { useLinkStore } from "./lib/linkStore"
import { startPresence } from "./lib/presence"
import InterLink from "./components/interlink/InterLink"
import InterlinkManager from "./components/interlink/InterlinkManager"

const App = () => {
  const { currentUser, isLoading, fetchUserInfo } = useUserStore()
  const { chatID } = useChatStore()
  const { mapOpen, session } = useLinkStore()

  useEffect(() => {
    const unSub = onAuthStateChanged(auth, (user) => {
      fetchUserInfo(user?.uid);
    });
    return () => {
      unSub();
    };
  }, [fetchUserInfo])

  // active / inactive heartbeat for as long as someone is logged in
  const uid = currentUser?.id
  useEffect(() => {
    if (!uid) return;
    return startPresence(uid, currentUser?.manualInactive);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid])

  if (isLoading) return <div className="loading">Loading</div>;

  if (!currentUser) {
    // Not logged in → show login screen (Notification must be mounted here too,
    // otherwise login/sign-up error toasts have nowhere to appear)
    return (
      <div className="container">
        <Login />
        <Notification />
      </div>
    );
  }

  return (
    <div className="container">
      <List />
      {mapOpen && session ? (
        <>
          <InterLink />
          <Detail />
        </>
      ) : chatID ? (
        <>
          <Chat />
          <Detail />
        </>
      ) : (
        <>
          <div className="empty-chat">Select a chat to start messaging</div>
          <Detail />
        </>
      )}
      <InterlinkManager />
      <Notification />
    </div>
  );
};

export default App
