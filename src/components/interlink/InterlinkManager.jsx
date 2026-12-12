import { useEffect, useMemo, useState } from "react";
import { collection, doc, getDoc, onSnapshot, query, where } from "firebase/firestore";
import { toast } from "react-toastify";
import { db } from "../../lib/firebase";
import { useUserStore } from "../../lib/userStore";
import { useLinkStore } from "../../lib/linkStore";
import { useNow } from "../../lib/useNow";
import {
  REQUEST_TTL_MS, SESSION_MS, acceptRequest, closeLink, countLink, finishLinks,
} from "../../lib/interlink";

const Invite = ({ link, me, now }) => {
  const [from, setFrom] = useState(null);
  useEffect(() => {
    getDoc(doc(db, "users", link.from)).then((s) => setFrom(s.data()));
  }, [link.from]);

  const left = Math.max(0, Math.ceil((link.createdAt + REQUEST_TTL_MS - now) / 1000));

  const accept = async () => {
    try {
      const res = await acceptRequest(me, link);
      if (!res.ok) toast.error(res.message);
    } catch (e) { console.error(e); toast.error("Couldn't accept. Try again."); }
  };
  const decline = () => closeLink(link.from, link.to, me).catch(console.error);

  return (
    <div className="ilInvite">
      <img src={from?.avatar || "./avatar.png"} alt="" />
      <div className="ilInviteText">
        <b>{from?.username || "Someone"}</b> wants to InterLink
        <small>Only your grid zone is shared, never exact GPS · expires in {left}s</small>
      </div>
      <div className="ilInviteBtns">
        <button className="yes" onClick={accept}>Accept</button>
        <button className="no" onClick={decline}>Decline</button>
      </div>
    </div>
  );
};

// Mounted once while logged in. Watches requests/sessions, publishes them to the store,
// opens the map when a link goes live and applies the "2 links then 30 min cooldown" rule.
const InterlinkManager = () => {
  const me = useUserStore((s) => s.currentUser?.id);
  const { setLive, openMap, closeMap, reset } = useLinkStore();
  const [toDocs, setToDocs] = useState(null);
  const [fromDocs, setFromDocs] = useState(null);
  const now = useNow(1000);

  useEffect(() => {
    if (!me) return;
    const read = (s) => s.docs.map((d) => ({ id: d.id, ...d.data() }));
    const u1 = onSnapshot(query(collection(db, "interlinks"), where("to", "==", me)), (s) => setToDocs(read(s)));
    const u2 = onSnapshot(query(collection(db, "interlinks"), where("from", "==", me)), (s) => setFromDocs(read(s)));
    const u3 = onSnapshot(doc(db, "users", me), (s) => setLive({ meData: s.data() || null }));
    return () => { u1(); u2(); u3(); reset(); setToDocs(null); setFromDocs(null); };
  }, [me, setLive, reset]);

  const loaded = toDocs !== null && fromDocs !== null;

  const { active, incoming, outgoing } = useMemo(() => {
    const all = [...(toDocs || []), ...(fromDocs || [])];
    return {
      active: all.find((d) => d.status === "active" && now < d.startedAt + SESSION_MS) || null,
      incoming: (toDocs || []).filter((d) => d.status === "pending" && now < d.createdAt + REQUEST_TTL_MS),
      outgoing: (fromDocs || []).find((d) => d.status === "pending" && now < d.createdAt + REQUEST_TTL_MS) || null,
    };
  }, [toDocs, fromDocs, now]);

  const activeKey = active ? `${active.id}:${active.startedAt}` : null;
  const outgoingId = outgoing?.id || null;

  // publish to the store
  useEffect(() => {
    if (!me) return;
    setLive({
      session: active ? { id: active.id, peerId: active.from === me ? active.to : active.from, startedAt: active.startedAt } : null,
      outgoing,
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [me, activeKey, outgoingId]);

  // a link just went live: count it once and open the map
  useEffect(() => {
    if (!me || !activeKey) return;
    const marker = `blaze:link:${activeKey}`;
    if (!localStorage.getItem(marker)) {
      localStorage.setItem(marker, "1");
      countLink(me).catch(console.error);
      openMap();
      toast.success("InterLink is live!");
    }
  }, [me, activeKey, openMap]);

  // no active link: close the map and start a cooldown if the last link was the 2nd
  useEffect(() => {
    if (!me || !loaded || active) return;
    closeMap();
    finishLinks(me).catch(console.error);
  }, [me, loaded, activeKey, closeMap]); // eslint-disable-line react-hooks/exhaustive-deps

  if (!me || incoming.length === 0) return null;
  return (
    <div className="ilInvites">
      {incoming.map((l) => <Invite key={l.id} link={l} me={me} now={now} />)}
    </div>
  );
};

export default InterlinkManager;
