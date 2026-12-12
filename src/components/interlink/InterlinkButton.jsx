import { toast } from "react-toastify";
import { useChatStore } from "../../lib/chatStore";
import { useUserStore } from "../../lib/userStore";
import { useLinkStore } from "../../lib/linkStore";
import { closeLink, sendRequest } from "../../lib/interlink";
import { formatClock, useNow } from "../../lib/useNow";

// The 🔗 button in the chat header.
const InterlinkButton = () => {
  const me = useUserStore((s) => s.currentUser);
  const { user, isCurrentUserBlocked, isReceiverBlocked } = useChatStore();
  const { session, outgoing, meData, mapOpen, openMap } = useLinkStore();
  const now = useNow(1000);

  if (!me || !user) return null;

  const cooldownLeft = Math.max(0, (meData?.interlinkCooldownUntil || 0) - now);
  const withThisPerson = session?.peerId === user.id;
  const waiting = outgoing?.to === user.id;
  const blocked = isCurrentUserBlocked || isReceiverBlocked;

  let label = "InterLink";
  let tone = "ready";
  if (withThisPerson) { label = mapOpen ? "Live" : "Open map"; tone = "live"; }
  else if (waiting) { label = "Waiting…"; tone = "wait"; }
  else if (cooldownLeft > 0) { label = formatClock(cooldownLeft); tone = "cool"; }

  const onClick = async () => {
    try {
      if (withThisPerson) return openMap();
      if (waiting) return await closeLink(me.id, user.id, me.id);
      if (session) return toast.info("Finish your current InterLink first.");
      if (blocked) return toast.error("You can't InterLink in a blocked chat.");
      if (cooldownLeft > 0) {
        return toast.info(`InterLink is cooling down. Back in ${formatClock(cooldownLeft)}.`);
      }
      const res = await sendRequest(me.id, user);
      if (!res.ok) toast.error(res.message);
      else toast.success(`InterLink request sent to ${user.username}`);
    } catch (err) {
      console.error(err);
      toast.error("Couldn't start InterLink. Check your connection and try again.");
    }
  };

  return (
    <button className={`linkBtn ${tone}`} onClick={onClick} title="Start an InterLink">
      <img src="./linked.png" alt="" />
      <span>{label}</span>
    </button>
  );
};

export default InterlinkButton;
