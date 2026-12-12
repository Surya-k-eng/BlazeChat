import { useEffect, useRef, useState } from "react";
import "./chat.css";
import EmojiPicker from "emoji-picker-react";
import { arrayUnion, getDoc, onSnapshot, updateDoc } from "firebase/firestore";
import { useUserStore } from "../../lib/userStore";
import { doc } from "firebase/firestore";
import { db } from "../../lib/firebase";
import { useChatStore } from "../../lib/chatStore";
import InterlinkButton from "../interlink/InterlinkButton";
import { PresenceText } from "../presence/PresenceDot";

const Chat = () => {
  const [open, setOpen] = useState(false);
  const [Text, setText] = useState("");
  const [chat, setChat] = useState();
  const { currentUser } = useUserStore()
  const { chatID, user, isCurrentUserBlocked, isReceiverBlocked } = useChatStore()
  const blocked = isCurrentUserBlocked || isReceiverBlocked;
  const endRef = useRef(null)
  const sendingRef = useRef(false)

  // scroll to the newest message whenever the conversation changes
  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" })
  }, [chat])

  useEffect(() => {
    if (!chatID) return;
    const unSub = onSnapshot(doc(db, "chats", chatID), (res) => {
      setChat(res.data());
    });
    return () => {
      unSub();
    };
  }, [chatID]);

  const handleEmoji = (e) => {
    setText((prev) => prev + e.emoji);
    setOpen(false);
  };

  const handleSend = async () => {
    const text = Text.trim();
    if (!text || !chatID || !currentUser || !user || blocked || sendingRef.current) return;

    sendingRef.current = true;
    try {
      // push message to chat
      await updateDoc(doc(db, "chats", chatID), {
        messages: arrayUnion({
          senderId: currentUser.id,
          text,
          createdAt: Date.now()
        })
      });

      // clear input
      setText("");

      // update last message in userChats
      const userIDs = [currentUser.id, user.id]

      for (const id of userIDs) {
        const userChatRef = doc(db, "userchats", id);
        const userChatsSnapshot = await getDoc(userChatRef);

        if (userChatsSnapshot.exists()) {
          const userChatsData = userChatsSnapshot.data();

          const chatIndex = userChatsData.chats.findIndex(
            (c) => c.chatID === chatID
          );

          if (chatIndex !== -1) {
            userChatsData.chats[chatIndex].lastMessage = text;
            // the sender has obviously seen it; the receiver hasn't
            userChatsData.chats[chatIndex].isSeen = id === currentUser.id;
            userChatsData.chats[chatIndex].updatedAt = Date.now();

            await updateDoc(userChatRef, {
              chats: userChatsData.chats,
            });
          }
        }
      }
    } catch (err) {
      console.error("Error sending message:", err);
    } finally {
      sendingRef.current = false;
    }
  };

  return (
    <div className="chat">
      {/* Top Section */}
      <div className="top">
        <div className="user">
          <img 
            src={user?.avatar || `https://api.dicebear.com/7.x/avataaars/svg?seed=${user?.username || 'default'}`} 
            alt="User Avatar" 
          />
          <div className="texts">
            <h1>{user?.username || "Unknown User"}</h1>
            {user?.id && <PresenceText uid={user.id} />}
          </div>
        </div>

        <div className="icons">
          <InterlinkButton />
          <img src="./phone.png" alt="Phone" />
          <img src="./video.png" alt="Video Call" />
          <img src="./info.png" alt="Info" />
        </div>
      </div>

      {/* Chat Messages */}
      <div className="center">
        {chat?.messages?.map((message, index) => (
          <div className={`messages ${message.senderId === currentUser.id ? "own" : ""}`} key={`${message?.createdAt}-${index}`}>
            <div className="texts">
              <p>{message.text}</p>
            </div>
          </div>
        ))}

        <div ref={endRef}></div>
      </div>

      {/* Bottom Input Section */}
      <div className="bottom">
        <div className="icons">
          <img src="./img.png" alt="Attach" />
          <img src="./camera.png" alt="Camera" />
          <img src="./mic.png" alt="Mic" />
        </div>

        <input
          type="text"
          placeholder={blocked ? "You can't send messages in this chat" : "Type a message"}
          value={Text}
          disabled={blocked}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") handleSend();
          }}
        />
        <div className="emoji">
          <img
            src="./emoji.png"
            alt=""
            onClick={() => setOpen((prev) => !prev)}
          />
          <div className="picker">
            <EmojiPicker open={open} onEmojiClick={handleEmoji} />
          </div>
        </div>
        <button className="sendButton" onClick={handleSend} disabled={blocked}>Send</button>
        
      </div>
    </div>
  );
};

export default Chat;
