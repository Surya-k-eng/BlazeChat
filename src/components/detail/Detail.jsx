import { logout } from "../../lib/session";
import { useLinkStore } from "../../lib/linkStore";
import { LINKS_BEFORE_COOLDOWN } from "../../lib/interlink";
import { formatClock, useNow } from "../../lib/useNow";
import "./detail.css";
import "../interlink/interlink.css";

const Detail = () => {
  const { meData, session } = useLinkStore();
  const now = useNow(1000);
  const used = meData?.interlinkCount || 0;
  const cooldown = Math.max(0, (meData?.interlinkCooldownUntil || 0) - now);

  return (
    <div className="detail">
      <div className="user">
        {/* User info removed */}
      </div>
      <div className="info">
        <div className="linkCard">
          <b>InterLink</b>
          <div className="pips">
            {Array.from({ length: LINKS_BEFORE_COOLDOWN }, (_, i) => (
              <span key={i} className={`pip ${i < used || cooldown > 0 || meData?.cooldownPending ? "used" : ""}`} />
            ))}
          </div>
          <small>
            {session ? "Link in progress"
              : cooldown > 0 ? `Cooldown ${formatClock(cooldown)}`
              : `${LINKS_BEFORE_COOLDOWN - used} left before a 30 min cooldown`}
          </small>
        </div>
        <button className="logout" onClick={logout}>
          Logout
        </button>
      </div>
    </div>
  );
};

export default Detail;
