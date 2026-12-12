import { useCallback, useEffect, useRef, useState } from "react";
import { doc, getDoc, onSnapshot } from "firebase/firestore";
import { toast } from "react-toastify";
import "./interlink.css";
import { db } from "../../lib/firebase";
import { useUserStore } from "../../lib/userStore";
import { useLinkStore } from "../../lib/linkStore";
import { BLINK_MS, SESSION_MS, closeLink, setMyZone } from "../../lib/interlink";
import { CAMPUS_BOUNDS, GRID, MAP_SIZE, cellFromLatLng, cellName } from "../../lib/campus";
import { formatClock, useNow } from "../../lib/useNow";
import { PresenceDot } from "../presence/PresenceDot";

const { w: W, h: H } = MAP_SIZE;
const CW = W / GRID.cols;
const CH = H / GRID.rows;
const COLORS = ["#00e5ff", "#ff4fd8"]; // same colour for the same person on both screens
const MAX_ZOOM = 4;

const InterLink = () => {
  const me = useUserStore((s) => s.currentUser);
  const { session, closeMap } = useLinkStore();
  const [peer, setPeer] = useState(null);
  const [zones, setZones] = useState({});
  const [hover, setHover] = useState(null);
  const [view, setView] = useState({ x: 0, y: 0, k: 1 });
  const [dragging, setDragging] = useState(false);
  const stageRef = useRef(null);
  const drag = useRef(null);
  const minK = useRef(1);
  const now = useNow(250);

  const peerId = session?.peerId;
  const myColor = COLORS[[me.id, peerId].sort()[0] === me.id ? 0 : 1];
  const peerColor = myColor === COLORS[0] ? COLORS[1] : COLORS[0];

  useEffect(() => {
    if (!peerId) return;
    getDoc(doc(db, "users", peerId)).then((s) => setPeer(s.data()));
  }, [peerId]);

  useEffect(() => {
    if (!session?.id) return;
    return onSnapshot(doc(db, "interlinks", session.id), (s) => setZones(s.data()?.zones || {}));
  }, [session?.id]);

  // keep the map covering the stage (no empty edges) and centred when smaller than it
  const clamp = useCallback((v) => {
    const el = stageRef.current;
    if (!el) return v;
    const { width, height } = el.getBoundingClientRect();
    const sw = W * v.k, sh = H * v.k;
    return {
      k: v.k,
      x: sw <= width ? (width - sw) / 2 : Math.min(0, Math.max(width - sw, v.x)),
      y: sh <= height ? (height - sh) / 2 : Math.min(0, Math.max(height - sh, v.y)),
    };
  }, []);

  const fitted = useRef(false);
  const fit = useCallback(() => {
    const el = stageRef.current;
    if (!el) return;
    const { width, height } = el.getBoundingClientRect();
    const k = Math.min(width / W, height / H);
    minK.current = k;
    if (!fitted.current) {
      fitted.current = true;
      setView(clamp({ k, x: 0, y: 0 }));
    } else {
      setView((v) => clamp({ ...v, k: Math.max(v.k, k) }));
    }
  }, [clamp]);

  useEffect(() => {
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(stageRef.current);
    return () => ro.disconnect();
  }, [fit]);

  const zoomAt = useCallback((factor, cx, cy) => {
    setView((v) => {
      const k = Math.min(minK.current * MAX_ZOOM, Math.max(minK.current, v.k * factor));
      const r = k / v.k;
      return clamp({ k, x: cx - (cx - v.x) * r, y: cy - (cy - v.y) * r });
    });
  }, [clamp]);

  // wheel needs a non-passive listener to stop the page scrolling
  useEffect(() => {
    const el = stageRef.current;
    const onWheel = (e) => {
      e.preventDefault();
      const r = el.getBoundingClientRect();
      zoomAt(e.deltaY < 0 ? 1.15 : 1 / 1.15, e.clientX - r.left, e.clientY - r.top);
    };
    el.addEventListener("wheel", onWheel, { passive: false });
    return () => el.removeEventListener("wheel", onWheel);
  }, [zoomAt]);

  const cellAt = (e) => {
    const r = stageRef.current.getBoundingClientRect();
    const mx = (e.clientX - r.left - view.x) / view.k;
    const my = (e.clientY - r.top - view.y) / view.k;
    if (mx < 0 || my < 0 || mx >= W || my >= H) return null;
    return Math.floor(my / CH) * GRID.cols + Math.floor(mx / CW);
  };

  const onDown = (e) => {
    stageRef.current.setPointerCapture(e.pointerId);
    drag.current = { x: e.clientX, y: e.clientY, moved: 0 };
    setDragging(true);
  };
  const onMove = (e) => {
    const d = drag.current;
    if (!d) return setHover(cellAt(e));
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    d.moved += Math.abs(dx) + Math.abs(dy);
    d.x = e.clientX; d.y = e.clientY;
    if (d.moved > 6) setView((v) => clamp({ ...v, x: v.x + dx, y: v.y + dy }));
  };
  const onUp = async (e) => {
    const d = drag.current;
    drag.current = null;
    setDragging(false);
    if (d && d.moved <= 6) {
      const cell = cellAt(e);
      if (cell !== null) {
        try { await setMyZone(me.id, peerId, cell); }
        catch (err) { console.error(err); toast.error("Couldn't update your zone."); }
      }
    }
  };

  const useGps = () => {
    if (!navigator.geolocation) return toast.error("Location isn't available in this browser.");
    navigator.geolocation.getCurrentPosition(
      async (p) => {
        const cell = cellFromLatLng(p.coords.latitude, p.coords.longitude);
        if (cell === null) return toast.info("You're outside the campus map.");
        await setMyZone(me.id, peerId, cell).catch(console.error);
      },
      () => toast.error("Location permission was denied."),
      { enableHighAccuracy: true, timeout: 8000 }
    );
  };

  const end = () => closeLink(me.id, peerId, me.id).catch(console.error);

  if (!session) return null;

  const people = [
    { id: me.id, name: "You", user: me, color: myColor },
    { id: peerId, name: peer?.username || "…", user: peer, color: peerColor },
  ];
  const timeLeft = session.startedAt + SESSION_MS - now;

  // two people in one zone: nudge their pins apart
  const placed = people
    .map((p) => ({ ...p, z: zones[p.id] }))
    .filter((p) => p.z && typeof p.z.cell === "number");
  const sameCell = placed.length === 2 && placed[0].z.cell === placed[1].z.cell;

  return (
    <div className="il">
      <div className="ilTop">
        <button className="ilBack" onClick={closeMap} title="Back to chat">←</button>
        <div className="ilTitle">
          <h1>InterLink <span>with {peer?.username || "…"}</span></h1>
          <p><i className="liveDot" /> Live · ends in {formatClock(timeLeft)}</p>
        </div>
        <button className="ilEnd" onClick={end}>End</button>
      </div>

      <div
        ref={stageRef}
        className={`ilStage ${dragging ? "grabbing" : ""}`}
        onPointerDown={onDown}
        onPointerMove={onMove}
        onPointerUp={onUp}
        onPointerLeave={() => setHover(null)}
      >
        <div className="ilWorld" style={{ width: W, height: H, transform: `translate(${view.x}px, ${view.y}px) scale(${view.k})` }}>
          <img className="ilMap" src="/map.png" alt="Campus map" draggable={false} />
          <svg className="ilGrid" viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
            <defs>
              <filter id="ilGlow" x="-50%" y="-50%" width="200%" height="200%">
                <feGaussianBlur stdDeviation="4" result="b" />
                <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
              </filter>
              {placed.map((p) => (
                <clipPath id={`clip-${p.id}`} key={p.id}><circle r="20" /></clipPath>
              ))}
            </defs>

            {/* hovered zone */}
            {hover !== null && (
              <rect className="ilHover" x={(hover % GRID.cols) * CW} y={Math.floor(hover / GRID.cols) * CH} width={CW} height={CH} />
            )}

            {/* occupied zones: solid tint, blinking for 10s after the move */}
            {placed.map((p) => {
              const blinking = now - p.z.at < BLINK_MS;
              return (
                <rect
                  key={p.id}
                  className={`ilZone ${blinking ? "blink" : ""}`}
                  style={{ "--c": p.color }}
                  x={(p.z.cell % GRID.cols) * CW}
                  y={Math.floor(p.z.cell / GRID.cols) * CH}
                  width={CW}
                  height={CH}
                />
              );
            })}

            {/* grid lines */}
            <g className="ilLines">
              {Array.from({ length: GRID.cols + 1 }, (_, i) => (
                <line key={`v${i}`} x1={i * CW} y1="0" x2={i * CW} y2={H} vectorEffect="non-scaling-stroke" />
              ))}
              {Array.from({ length: GRID.rows + 1 }, (_, i) => (
                <line key={`h${i}`} x1="0" y1={i * CH} x2={W} y2={i * CH} vectorEffect="non-scaling-stroke" />
              ))}
            </g>

            {/* zone labels */}
            {Array.from({ length: GRID.cols * GRID.rows }, (_, i) => (
              <text key={i} className="ilLabel" x={(i % GRID.cols) * CW + 10} y={Math.floor(i / GRID.cols) * CH + 22}>
                {cellName(i)}
              </text>
            ))}

            {/* pins */}
            {placed.map((p, idx) => {
              const cx = (p.z.cell % GRID.cols) * CW + CW / 2 + (sameCell ? (idx === 0 ? -26 : 26) : 0);
              const cy = Math.floor(p.z.cell / GRID.cols) * CH + CH / 2;
              return (
                <g key={p.id} transform={`translate(${cx} ${cy})`} className="ilPin" style={{ "--c": p.color }}>
                  <circle className="ring" r="26" />
                  <circle r="23" fill="#0b1220" stroke={p.color} strokeWidth="3" filter="url(#ilGlow)" />
                  <g clipPath={`url(#clip-${p.id})`}>
                    <image href={p.user?.avatar || "/avatar.png"} x="-20" y="-20" width="40" height="40" />
                  </g>
                  <text className="ilName" y="42" textAnchor="middle">{p.name}</text>
                </g>
              );
            })}
          </svg>
        </div>

        <div className="ilScan" />
        <div className="ilVignette" />

        <div className="ilZoom" onPointerDown={(e) => e.stopPropagation()} onPointerUp={(e) => e.stopPropagation()}>
          <button onClick={() => { const r = stageRef.current.getBoundingClientRect(); zoomAt(1.4, r.width / 2, r.height / 2); }}>+</button>
          <button onClick={() => { const r = stageRef.current.getBoundingClientRect(); zoomAt(1 / 1.4, r.width / 2, r.height / 2); }}>−</button>
        </div>
      </div>

      <div className="ilHud">
        <div className="ilPlayers">
          {people.map((p) => {
            const z = zones[p.id];
            const blinking = z && now - z.at < BLINK_MS;
            return (
              <div className="ilPlayer" key={p.id} style={{ "--c": p.color }}>
                <div className="av">
                  <img src={p.user?.avatar || "./avatar.png"} alt="" />
                  {p.id && <PresenceDot uid={p.id} overlay />}
                </div>
                <div className="tx">
                  <b>{p.name}</b>
                  <span>{z ? <>Zone <em>{cellName(z.cell)}</em>{blinking ? " · just moved" : ""}</> : "Not on the map yet"}</span>
                </div>
              </div>
            );
          })}
        </div>
        <div className="ilActions">
          <span className="ilHint">Tap a zone to set where you are. Only the zone is shared.</span>
          {CAMPUS_BOUNDS && <button onClick={useGps}>Use GPS</button>}
          <button onClick={() => setMyZone(me.id, peerId, null).catch(console.error)} disabled={!zones[me.id]}>
            Hide me
          </button>
        </div>
      </div>
    </div>
  );
};

export default InterLink;
