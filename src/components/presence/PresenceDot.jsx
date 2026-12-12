import "./presence.css";
import { usePresence } from "../../lib/presence";

export const PresenceDot = ({ uid, overlay = false }) => {
  const { active } = usePresence(uid);
  return (
    <span
      className={`presenceDot ${active ? "on" : "off"} ${overlay ? "overlay" : ""}`}
      title={active ? "Active" : "Inactive"}
    />
  );
};

export const PresenceText = ({ uid }) => {
  const { active } = usePresence(uid);
  return (
    <p className="presenceText">
      <span className={`presenceDot ${active ? "on" : "off"}`} />
      {active ? "Active now" : "Inactive"}
    </p>
  );
};
