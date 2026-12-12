import "./userInfo.css"
import { useUserStore } from "../../../lib/userStore";
import { setManualInactive, usePresence } from "../../../lib/presence";
import { PresenceDot } from "../../presence/PresenceDot";

const Userinfo = () => {
  const { currentUser } = useUserStore();
  const { active, manual } = usePresence(currentUser?.id);

  return (
    <div className="userInfo">
        <div className="user">
            <div className="me">
              <img src={currentUser?.avatar || "./avatar.png"} alt="User Avatar"/>
              {currentUser?.id && <PresenceDot uid={currentUser.id} overlay />}
            </div>
            <div className="names">
              <h1>{currentUser?.username || "Guest"}</h1>
              <button
                className="statusToggle"
                title="Click to switch between active and inactive"
                onClick={() => setManualInactive(currentUser.id, !manual)}
              >
                {manual ? "Appearing inactive" : active ? "Active" : "Inactive"}
              </button>
            </div>
        </div>
        <div className="icons">
            <img src="./more.png" alt=""/>
            <img src="./video.png" alt=""/>
            <img src="./edit.png" alt=""/>
        </div>
    </div>
  )
}

export default Userinfo;
