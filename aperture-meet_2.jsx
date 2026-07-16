import React, { useState, useEffect, useRef, useCallback, useMemo } from "react";
import {
  Mic, MicOff, Video, VideoOff, Monitor, MonitorOff, MessageSquare, Users,
  Hand, Smile, Settings, PhoneOff, Copy, Check, X, Maximize2, Minimize2,
  Pin, PinOff, AlertCircle, Wifi, WifiOff, Play, Pause,
  Volume2, VolumeX, MoreVertical, Crown, UserX, Loader2,
  FileVideo, Send, ThumbsUp, PartyPopper,
  Heart, Laugh, Link2, Sparkles, ArrowRight,
} from "lucide-react";

/* ============================================================================
   Utilities
============================================================================ */

function genCode() {
  const chars = "abcdefghjkmnpqrstuvwxyz23456789";
  const seg = () => Array.from({ length: 3 }, () => chars[Math.floor(Math.random() * chars.length)]).join("");
  return `${seg()}-${seg()}-${seg()}`;
}

function initials(name) {
  return name.trim().split(/\s+/).slice(0, 2).map((w) => w[0]?.toUpperCase() || "").join("") || "?";
}

function timeNow() {
  return new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
}

function gridColsClass(n) {
  if (n <= 1) return "grid-cols-1";
  if (n === 2) return "grid-cols-2";
  if (n <= 4) return "grid-cols-2";
  if (n <= 9) return "grid-cols-3";
  return "grid-cols-4";
}

const AVATAR_STYLES = [
  "from-rose-400 to-rose-600",
  "from-sky-400 to-sky-600",
  "from-amber-400 to-amber-600",
  "from-emerald-400 to-emerald-600",
  "from-fuchsia-400 to-fuchsia-600",
  "from-cyan-400 to-cyan-600",
];

const MOCK_POOL = [
  { name: "Priya Nair", lines: ["Sounds good to me.", "Can we pull up the slides again?", "I'll drop the link in chat.", "Agreed, let's move on."] },
  { name: "Diego Álvarez", lines: ["One sec, joining from my phone.", "Yes, that works for our team too.", "Nice, thanks for sharing that."] },
  { name: "Mei Lin", lines: ["Quick question on the timeline.", "I can take that action item.", "Sorry, on mute — go ahead."] },
  { name: "Sam O'Connor", lines: ["+1 on that.", "Can everyone see my screen?", "Let's circle back after lunch."] },
  { name: "Fatima Zahra", lines: ["Great point.", "I'll send the doc after this.", "Works for me, thanks!"] },
  { name: "Jonas Berg", lines: ["Loud and clear.", "Happy to jump on a follow-up.", "Adding that to the notes now."] },
];

const REACTION_EMOJI = [
  { icon: ThumbsUp, key: "👍" },
  { icon: Heart, key: "❤️" },
  { icon: Laugh, key: "😂" },
  { icon: PartyPopper, key: "🎉" },
];

/* ============================================================================
   Aperture Mark — signature logo / motion element
============================================================================ */

function ApertureMark({ size = 40, open = true, spin = false, className = "" }) {
  const blades = 6;
  return (
    <div
      className={`relative rounded-full overflow-hidden shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        background: "radial-gradient(circle at 32% 28%, #2c2159, #0c0a16 72%)",
      }}
    >
      <div
        className="absolute inset-0 transition-transform ease-out"
        style={{ transitionDuration: "900ms", transform: spin ? "rotate(340deg)" : "rotate(0deg)" }}
      >
        {Array.from({ length: blades }).map((_, i) => (
          <div
            key={i}
            className="absolute bg-gradient-to-br from-violet-400 to-violet-700"
            style={{
              width: size * 0.56,
              height: size * 0.16,
              top: "50%",
              left: "50%",
              borderRadius: size * 0.04,
              transformOrigin: "0% 50%",
              transition: "transform 700ms cubic-bezier(.2,.8,.2,1)",
              transform: `rotate(${(360 / blades) * i}deg) translate(${open ? size * 0.06 : -size * 0.03}px, -50%)`,
              opacity: 0.95,
            }}
          />
        ))}
      </div>
      <div
        className="absolute rounded-full bg-neutral-950 transition-all"
        style={{
          top: "50%",
          left: "50%",
          transitionDuration: "600ms",
          width: open ? size * 0.34 : size * 0.1,
          height: open ? size * 0.34 : size * 0.1,
          transform: "translate(-50%,-50%)",
        }}
      />
    </div>
  );
}

/* ============================================================================
   Toasts
============================================================================ */

function ToastStack({ toasts, dismiss }) {
  return (
    <div className="fixed bottom-4 left-1/2 -translate-x-1/2 sm:left-auto sm:right-4 sm:translate-x-0 z-[80] flex flex-col gap-2 w-[92vw] sm:w-80">
      {toasts.map((t) => (
        <div
          key={t.id}
          role="status"
          className={`flex items-start gap-2 rounded-xl px-4 py-3 shadow-2xl text-sm text-white backdrop-blur border animate-[toastin_.25s_ease-out]
            ${t.type === "error" ? "bg-red-500/95 border-red-400" : t.type === "success" ? "bg-emerald-500/95 border-emerald-400" : "bg-neutral-800/95 border-neutral-700"}`}
        >
          <span className="flex-1 leading-snug">{t.message}</span>
          <button aria-label="Dismiss notification" onClick={() => dismiss(t.id)} className="opacity-70 hover:opacity-100">
            <X size={14} />
          </button>
        </div>
      ))}
    </div>
  );
}

/* ============================================================================
   Landing Page
============================================================================ */

function LandingPage({ onCreate, onJoinSubmit, activeMeeting, joinError, setJoinError }) {
  const [showCreatePanel, setShowCreatePanel] = useState(false);
  const [title, setTitle] = useState("Team sync");
  const [waitingRoom, setWaitingRoom] = useState(false);
  const [requirePassword, setRequirePassword] = useState(false);
  const [password, setPassword] = useState("");
  const [createdCode, setCreatedCode] = useState(null);
  const [copied, setCopied] = useState("");

  const [joinCode, setJoinCode] = useState("");
  const [joinPassword, setJoinPassword] = useState("");
  const [needsPassword, setNeedsPassword] = useState(false);

  function handleGenerate() {
    const code = genCode();
    setCreatedCode(code);
    onCreate({ code, title: title.trim() || "Untitled meeting", waitingRoom, password: requirePassword ? password : null });
  }

  function copy(text, label) {
    navigator.clipboard?.writeText(text).catch(() => {});
    setCopied(label);
    setTimeout(() => setCopied(""), 1600);
  }

  function submitJoin() {
    setJoinError("");
    const code = joinCode.trim().toLowerCase();
    if (!code) { setJoinError("Enter a meeting code to continue."); return; }
    if (!activeMeeting) { setJoinError("We couldn't find a meeting with that code. Try creating one first."); return; }
    if (code !== activeMeeting.code.toLowerCase()) { setJoinError("We couldn't find a meeting with that code. Double-check and try again."); return; }
    if (activeMeeting.password && !needsPassword) { setNeedsPassword(true); return; }
    if (activeMeeting.password && needsPassword && joinPassword !== activeMeeting.password) { setJoinError("That password isn't right."); return; }
    onJoinSubmit(activeMeeting);
  }

  return (
    <div className="min-h-screen bg-neutral-50 text-neutral-900">
      <style>{`@keyframes toastin{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:translateY(0)}}`}</style>

      <header className="flex items-center justify-between px-6 sm:px-10 py-6 max-w-6xl mx-auto">
        <div className="flex items-center gap-3">
          <ApertureMark size={36} open />
          <span className="font-semibold tracking-tight text-lg" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>Aperture</span>
        </div>
        <span className="hidden sm:block text-xs text-neutral-500">Video meetings, in focus.</span>
      </header>

      <main className="max-w-6xl mx-auto px-6 sm:px-10 pb-20">
        <section className="grid lg:grid-cols-2 gap-12 items-center pt-6 pb-16">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-medium text-violet-700 bg-violet-100 rounded-full px-3 py-1 mb-6">
              <Sparkles size={13} /> Built for small, sharp-looking teams
            </div>
            <h1 className="text-4xl sm:text-5xl font-semibold tracking-tight leading-[1.05] mb-5" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>
              Open the room.<br />Everyone comes into focus.
            </h1>
            <p className="text-neutral-600 text-base sm:text-lg leading-relaxed mb-8 max-w-md">
              Start a meeting in one click, share a short code, and talk face to face —
              with screen sharing, synced video playback, and chat built in.
            </p>

            <div className="flex flex-col sm:flex-row gap-3">
              <button
                onClick={() => setShowCreatePanel(true)}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-medium px-5 py-3 shadow-lg shadow-violet-600/20 transition focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-violet-500"
              >
                <ApertureMark size={18} open={false} /> Start a meeting
              </button>
            </div>

            <div className="mt-8 border-t border-neutral-200 pt-6 max-w-sm">
              <label className="text-xs font-medium text-neutral-500 tracking-wide uppercase">Have a code?</label>
              <div className="mt-2 flex gap-2">
                <input
                  value={joinCode}
                  onChange={(e) => { setJoinCode(e.target.value); setJoinError(""); }}
                  onKeyDown={(e) => e.key === "Enter" && submitJoin()}
                  placeholder="abc-defg-hij"
                  aria-label="Meeting code"
                  className="flex-1 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-mono tracking-wide focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <button
                  onClick={submitJoin}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-neutral-900 hover:bg-neutral-800 text-white font-medium px-4 py-2.5 text-sm transition"
                >
                  Join <ArrowRight size={15} />
                </button>
              </div>
              {needsPassword && !joinError && (
                <input
                  value={joinPassword}
                  onChange={(e) => setJoinPassword(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && submitJoin()}
                  type="password"
                  placeholder="Meeting password"
                  aria-label="Meeting password"
                  className="mt-2 w-full rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
              )}
              {joinError && (
                <p className="mt-2 text-sm text-red-600 flex items-center gap-1.5"><AlertCircle size={14} /> {joinError}</p>
              )}
            </div>
          </div>

          <div className="relative">
            <div className="rounded-3xl bg-neutral-950 p-3 shadow-2xl">
              <div className="rounded-2xl bg-neutral-900 aspect-[4/3] grid grid-cols-2 gap-2 p-2">
                {AVATAR_STYLES.slice(0, 4).map((g, i) => (
                  <div key={i} className={`rounded-xl bg-gradient-to-br ${g} opacity-90 relative overflow-hidden`}>
                    <div className="absolute inset-0 bg-black/10" />
                  </div>
                ))}
              </div>
              <div className="flex items-center justify-center gap-3 py-3">
                {[Mic, Video, Monitor, PhoneOff].map((Icon, i) => (
                  <div key={i} className={`rounded-full p-2.5 ${i === 3 ? "bg-red-500" : "bg-white/10"}`}>
                    <Icon size={16} className="text-white" />
                  </div>
                ))}
              </div>
            </div>
            <p className="text-center text-xs text-neutral-400 mt-3">A preview of the meeting room — dark by design, easy on longer calls.</p>
          </div>
        </section>

        <section className="grid sm:grid-cols-3 gap-6 pb-10">
          {[
            { t: "Screen & video sharing", d: "Present a tab, a window, or play a local video file with synced controls for everyone." },
            { t: "Built-in chat", d: "Send messages without leaving the call. Unread badges keep you in the loop." },
            { t: "Host controls", d: "Mute, remove, or hand off hosting. Add a waiting room or password when it matters." },
          ].map((f, i) => (
            <div key={i} className="rounded-2xl border border-neutral-200 p-5 bg-white">
              <h3 className="font-medium mb-1.5">{f.t}</h3>
              <p className="text-sm text-neutral-500 leading-relaxed">{f.d}</p>
            </div>
          ))}
        </section>
      </main>

      {showCreatePanel && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/40 px-0 sm:px-4" onClick={() => !createdCode && setShowCreatePanel(false)}>
          <div onClick={(e) => e.stopPropagation()} className="w-full sm:max-w-md bg-white rounded-t-3xl sm:rounded-3xl p-6 shadow-2xl">
            {!createdCode ? (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-semibold text-lg">Set up your meeting</h2>
                  <button onClick={() => setShowCreatePanel(false)} aria-label="Close" className="text-neutral-400 hover:text-neutral-700"><X size={20} /></button>
                </div>
                <label className="text-xs font-medium text-neutral-500 uppercase tracking-wide">Meeting title</label>
                <input
                  value={title}
                  onChange={(e) => setTitle(e.target.value)}
                  className="mt-1.5 mb-4 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                />
                <label className="flex items-center justify-between py-2.5 border-t border-neutral-100">
                  <span className="text-sm">
                    <span className="font-medium block">Waiting room</span>
                    <span className="text-neutral-500 text-xs">Approve people before they join</span>
                  </span>
                  <input type="checkbox" checked={waitingRoom} onChange={(e) => setWaitingRoom(e.target.checked)} className="h-4 w-4 accent-violet-600" />
                </label>
                <label className="flex items-center justify-between py-2.5 border-t border-neutral-100">
                  <span className="text-sm">
                    <span className="font-medium block">Require a password</span>
                    <span className="text-neutral-500 text-xs">Only people with the password can join</span>
                  </span>
                  <input type="checkbox" checked={requirePassword} onChange={(e) => setRequirePassword(e.target.checked)} className="h-4 w-4 accent-violet-600" />
                </label>
                {requirePassword && (
                  <input
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Set a password"
                    className="mt-1 w-full rounded-xl border border-neutral-300 px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
                  />
                )}
                <button
                  onClick={handleGenerate}
                  disabled={requirePassword && !password}
                  className="mt-5 w-full rounded-xl bg-violet-600 hover:bg-violet-700 disabled:opacity-40 disabled:cursor-not-allowed text-white font-medium py-3 transition"
                >
                  Generate meeting code
                </button>
              </>
            ) : (
              <>
                <div className="flex items-center justify-between mb-5">
                  <h2 className="font-semibold text-lg flex items-center gap-2"><Check size={18} className="text-emerald-600" /> Meeting ready</h2>
                  <button onClick={() => setShowCreatePanel(false)} aria-label="Close" className="text-neutral-400 hover:text-neutral-700"><X size={20} /></button>
                </div>
                <p className="text-sm text-neutral-500 mb-1.5">Share this code with anyone you want to join.</p>
                <div className="flex items-center gap-2 mb-4">
                  <div className="flex-1 rounded-xl bg-neutral-100 px-4 py-3 font-mono text-lg tracking-wide text-center">{createdCode}</div>
                  <button onClick={() => copy(createdCode, "code")} aria-label="Copy meeting code" className="rounded-xl bg-neutral-900 text-white p-3 hover:bg-neutral-800">
                    {copied === "code" ? <Check size={18} /> : <Copy size={18} />}
                  </button>
                </div>
                <button
                  onClick={() => copy(`https://aperture.meet/${createdCode}`, "link")}
                  className="w-full mb-4 flex items-center justify-center gap-2 rounded-xl border border-neutral-300 py-2.5 text-sm font-medium hover:bg-neutral-50"
                >
                  {copied === "link" ? <Check size={15} /> : <Link2 size={15} />} Copy meeting link
                </button>
                <button
                  onClick={() => onJoinSubmit({ code: createdCode, title: title.trim() || "Untitled meeting", waitingRoom, password: requirePassword ? password : null }, true)}
                  className="w-full rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-medium py-3 transition inline-flex items-center justify-center gap-2"
                >
                  Continue to preview <ArrowRight size={16} />
                </button>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}

/* ============================================================================
   Pre-Join Screen
============================================================================ */

function PreJoin({ meeting, isHost, onJoin, onBack }) {
  const videoRef = useRef(null);
  const [name, setName] = useState("");
  const [micOn, setMicOn] = useState(true);
  const [camOn, setCamOn] = useState(true);
  const [stream, setStream] = useState(null);
  const [mediaState, setMediaState] = useState("requesting"); // requesting | ok | denied | unavailable
  const [waiting, setWaiting] = useState(false);
  const handedOffRef = useRef(false);

  useEffect(() => {
    let cancelled = false;
    let localStream = null;
    (async () => {
      try {
        localStream = await navigator.mediaDevices.getUserMedia({ video: true, audio: true });
        if (cancelled) { localStream.getTracks().forEach((t) => t.stop()); return; }
        setStream(localStream);
        setMediaState("ok");
      } catch (err) {
        if (!cancelled) {
          setMediaState(err && err.name === "NotFoundError" ? "unavailable" : "denied");
          setMicOn(false);
          setCamOn(false);
        }
      }
    })();
    return () => {
      cancelled = true;
      // Only stop tracks if we're leaving without joining — otherwise the meeting
      // room needs this same stream to keep the camera/mic alive.
      if (localStream && !handedOffRef.current) localStream.getTracks().forEach((t) => t.stop());
    };
  }, []);

  useEffect(() => {
    if (videoRef.current && stream) videoRef.current.srcObject = stream;
  }, [stream]);

  useEffect(() => {
    if (!stream) return;
    stream.getAudioTracks().forEach((t) => (t.enabled = micOn));
    stream.getVideoTracks().forEach((t) => (t.enabled = camOn));
  }, [micOn, camOn, stream]);

  function handleJoinNow() {
    handedOffRef.current = true;
    if (meeting.waitingRoom && !isHost) {
      setWaiting(true);
      setTimeout(() => onJoin({ name: name.trim() || "Guest", micOn, camOn, stream }), 2600);
    } else {
      onJoin({ name: name.trim() || "Guest", micOn, camOn, stream });
    }
  }

  if (waiting) {
    return (
      <div className="min-h-screen bg-neutral-950 flex flex-col items-center justify-center text-white px-6">
        <ApertureMark size={72} open={false} spin />
        <p className="mt-6 text-lg font-medium">Waiting for the host to let you in…</p>
        <p className="text-neutral-400 text-sm mt-1">{meeting.title}</p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-neutral-950 text-white flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-4xl grid md:grid-cols-2 gap-8 items-center">
        <div>
          <div className="rounded-2xl overflow-hidden bg-neutral-900 aspect-video relative flex items-center justify-center">
            {mediaState === "ok" && camOn ? (
              <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover -scale-x-100" />
            ) : (
              <div className="flex flex-col items-center gap-2 text-neutral-400">
                <div className="h-16 w-16 rounded-full bg-gradient-to-br from-violet-400 to-violet-700 flex items-center justify-center text-xl font-medium text-white">
                  {initials(name || "You")}
                </div>
                <span className="text-xs">{mediaState === "requesting" ? "Starting camera…" : "Camera is off"}</span>
              </div>
            )}
            <div className="absolute bottom-3 left-3 flex gap-2">
              <button
                onClick={() => setMicOn((v) => !v)}
                aria-label={micOn ? "Turn off microphone" : "Turn on microphone"}
                title={micOn ? "Turn off microphone" : "Turn on microphone"}
                className={`rounded-full p-3 transition ${micOn ? "bg-white/15 hover:bg-white/25" : "bg-red-500 hover:bg-red-600"}`}
              >
                {micOn ? <Mic size={18} /> : <MicOff size={18} />}
              </button>
              <button
                onClick={() => setCamOn((v) => !v)}
                aria-label={camOn ? "Turn off camera" : "Turn on camera"}
                title={camOn ? "Turn off camera" : "Turn on camera"}
                className={`rounded-full p-3 transition ${camOn ? "bg-white/15 hover:bg-white/25" : "bg-red-500 hover:bg-red-600"}`}
              >
                {camOn ? <Video size={18} /> : <VideoOff size={18} />}
              </button>
            </div>
          </div>
          {(mediaState === "denied" || mediaState === "unavailable") && (
            <p className="mt-3 text-xs text-amber-300/90 flex items-start gap-1.5">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              {mediaState === "denied"
                ? "Camera and microphone couldn't be accessed here — this can happen inside embedded previews. You can still join with them off."
                : "No camera or microphone was found on this device. You can still join with them off."}
            </p>
          )}
        </div>

        <div>
          <div className="flex items-center gap-2 text-neutral-400 text-sm mb-2">
            <ApertureMark size={22} open /> Ready to join?
          </div>
          <h1 className="text-2xl font-semibold mb-1" style={{ fontFamily: "'Space Grotesk', sans-serif" }}>{meeting.title}</h1>
          <p className="text-neutral-500 text-sm font-mono mb-6">{meeting.code}</p>

          <label className="text-xs font-medium text-neutral-400 uppercase tracking-wide">Your name</label>
          <input
            autoFocus
            value={name}
            onChange={(e) => setName(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleJoinNow()}
            placeholder="e.g. Alex Rivera"
            className="mt-1.5 mb-6 w-full rounded-xl bg-neutral-900 border border-neutral-800 px-4 py-3 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
          />

          <button
            onClick={handleJoinNow}
            className="w-full rounded-xl bg-violet-600 hover:bg-violet-700 text-white font-medium py-3.5 transition inline-flex items-center justify-center gap-2"
          >
            Join now <ArrowRight size={16} />
          </button>
          <button onClick={onBack} className="w-full text-center text-neutral-400 hover:text-neutral-200 text-sm mt-3 py-1">
            Cancel
          </button>
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   Video Tile
============================================================================ */

function VideoTile({ p, big, onPin, pinned, isSelf, videoRef }) {
  return (
    <div className={`relative rounded-2xl overflow-hidden bg-neutral-900 group ${p.isActiveSpeaker ? "ring-2 ring-violet-400" : "ring-1 ring-white/5"}`}>
      {isSelf && p.camOn && videoRef ? (
        <video ref={videoRef} autoPlay playsInline muted className="w-full h-full object-cover -scale-x-100" />
      ) : p.camOn ? (
        <div className={`w-full h-full bg-gradient-to-br ${p.color} relative`}>
          <div className="absolute inset-0 bg-black/15" />
        </div>
      ) : (
        <div className="w-full h-full flex items-center justify-center bg-neutral-800">
          <div className={`rounded-full bg-gradient-to-br ${p.color} flex items-center justify-center font-medium text-white`}
            style={{ width: big ? 84 : 56, height: big ? 84 : 56, fontSize: big ? 26 : 18 }}>
            {initials(p.name)}
          </div>
        </div>
      )}

      <div className="absolute top-2 left-2 flex gap-1.5">
        {p.isHost && (
          <span className="inline-flex items-center gap-1 bg-black/50 backdrop-blur text-amber-300 text-[11px] font-medium rounded-full px-2 py-0.5">
            <Crown size={11} /> Host
          </span>
        )}
        {p.handRaised && (
          <span className="inline-flex items-center bg-amber-400 text-neutral-900 rounded-full p-1">
            <Hand size={12} />
          </span>
        )}
      </div>

      <button
        onClick={() => onPin(p.id)}
        aria-label={pinned ? "Unpin video" : "Pin video"}
        title={pinned ? "Unpin" : "Pin"}
        className="absolute top-2 right-2 opacity-0 group-hover:opacity-100 focus:opacity-100 transition bg-black/50 hover:bg-black/70 text-white rounded-full p-1.5"
      >
        {pinned ? <PinOff size={13} /> : <Pin size={13} />}
      </button>

      <div className="absolute bottom-2 left-2 flex items-center gap-1.5 bg-black/50 backdrop-blur rounded-full pl-2 pr-2.5 py-1">
        {!p.micOn && <MicOff size={12} className="text-red-400" />}
        <span className="text-white text-xs font-medium max-w-[10rem] truncate">{isSelf ? `${p.name} (You)` : p.name}</span>
      </div>
    </div>
  );
}

/* ============================================================================
   Meeting Room
============================================================================ */

function MeetingRoom({ meeting, isHost, selfInfo, onLeave, pushToast }) {
  const selfVideoRef = useRef(null);
  const screenVideoRef = useRef(null);
  const fileVideoRef = useRef(null);
  const stageRef = useRef(null);
  const chatEndRef = useRef(null);
  const fileInputRef = useRef(null);
  const analyserRef = useRef(null);
  const rafRef = useRef(null);

  const [micOn, setMicOn] = useState(selfInfo.micOn);
  const [camOn, setCamOn] = useState(selfInfo.camOn);
  const [handRaised, setHandRaised] = useState(false);
  const [pinnedId, setPinnedId] = useState(null);
  const [activeSpeakerId, setActiveSpeakerId] = useState("self");
  const [presenting, setPresenting] = useState("none"); // none | screen | video
  const [screenStream, setScreenStream] = useState(null);
  const [videoFile, setVideoFile] = useState(null);
  const [videoPlaying, setVideoPlaying] = useState(false);
  const [videoTime, setVideoTime] = useState(0);
  const [videoDuration, setVideoDuration] = useState(0);
  const [videoVolume, setVideoVolume] = useState(1);

  const [chatOpen, setChatOpen] = useState(false);
  const [participantsOpen, setParticipantsOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [settingsTab, setSettingsTab] = useState("audio");
  const [reactionsOpen, setReactionsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [unread, setUnread] = useState(0);
  const [chatInput, setChatInput] = useState("");
  const [floatingReactions, setFloatingReactions] = useState([]);
  const [connQuality, setConnQuality] = useState("excellent");
  const [reconnecting, setReconnecting] = useState(false);
  const [fullscreen, setFullscreen] = useState(false);
  const [pendingRequests, setPendingRequests] = useState([]);
  const [confirmEnd, setConfirmEnd] = useState(false);
  const [confirmLeave, setConfirmLeave] = useState(false);

  const [micLevel, setMicLevel] = useState(0);
  const [micTesting, setMicTesting] = useState(false);
  const [mirror, setMirror] = useState(true);
  const [devices, setDevices] = useState({ mics: [], cams: [], speakers: [] });
  const [displayName, setDisplayName] = useState(selfInfo.name);
  const [notifPrefs, setNotifPrefs] = useState({ chat: true, hand: true, join: true });

  const [participants, setParticipants] = useState(() => {
    const shuffled = [...MOCK_POOL].sort(() => Math.random() - 0.5).slice(0, 3 + Math.floor(Math.random() * 2));
    return shuffled.map((m, i) => ({
      id: `mock-${i}`,
      name: m.name,
      lines: m.lines,
      micOn: Math.random() > 0.3,
      camOn: Math.random() > 0.4,
      handRaised: false,
      isHost: !isHost && i === 0,
      color: AVATAR_STYLES[i % AVATAR_STYLES.length],
      isActiveSpeaker: false,
    }));
  });

  const self = {
    id: "self",
    name: displayName,
    micOn,
    camOn,
    handRaised,
    isHost,
    color: "from-violet-400 to-violet-700",
    isActiveSpeaker: activeSpeakerId === "self",
  };

  const allTiles = useMemo(
    () => [self, ...participants.map((p) => ({ ...p, isActiveSpeaker: activeSpeakerId === p.id }))],
    [participants, self.micOn, self.camOn, self.handRaised, activeSpeakerId, displayName]
  );

  /* ---------- media setup ---------- */
  useEffect(() => {
    if (selfVideoRef.current && selfInfo.stream) selfVideoRef.current.srcObject = selfInfo.stream;
  }, [selfInfo.stream]);

  useEffect(() => {
    if (!selfInfo.stream) return;
    selfInfo.stream.getAudioTracks().forEach((t) => (t.enabled = micOn));
    selfInfo.stream.getVideoTracks().forEach((t) => (t.enabled = camOn));
  }, [micOn, camOn, selfInfo.stream]);

  useEffect(() => {
    navigator.mediaDevices?.enumerateDevices?.().then((list) => {
      setDevices({
        mics: list.filter((d) => d.kind === "audioinput"),
        cams: list.filter((d) => d.kind === "videoinput"),
        speakers: list.filter((d) => d.kind === "audiooutput"),
      });
    }).catch(() => {});
  }, []);

  /* ---------- simulated multiplayer activity ---------- */
  useEffect(() => {
    const speakerTimer = setInterval(() => {
      const pool = ["self", ...participants.map((p) => p.id)];
      setActiveSpeakerId(pool[Math.floor(Math.random() * pool.length)]);
    }, 4200);

    const chatTimer = setInterval(() => {
      setParticipants((cur) => {
        if (cur.length === 0) return cur;
        const p = cur[Math.floor(Math.random() * cur.length)];
        const line = p.lines[Math.floor(Math.random() * p.lines.length)];
        addMessage(p.name, line, false);
        return cur;
      });
    }, 14000 + Math.random() * 9000);

    const handTimer = setInterval(() => {
      setParticipants((cur) => {
        if (cur.length === 0 || Math.random() > 0.25) return cur;
        const idx = Math.floor(Math.random() * cur.length);
        return cur.map((p, i) => (i === idx ? { ...p, handRaised: !p.handRaised } : p));
      });
    }, 11000);

    const qualityTimer = setInterval(() => {
      const roll = Math.random();
      setConnQuality(roll > 0.9 ? "poor" : roll > 0.65 ? "good" : "excellent");
    }, 25000);

    return () => { clearInterval(speakerTimer); clearInterval(chatTimer); clearInterval(handTimer); clearInterval(qualityTimer); };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (meeting.waitingRoom && isHost) {
      const t = setTimeout(() => {
        setPendingRequests([{ id: "req-1", name: "Kenji Watanabe" }]);
      }, 6000);
      return () => clearTimeout(t);
    }
  }, [meeting.waitingRoom, isHost]);

  useEffect(() => {
    if (chatOpen) chatEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, chatOpen]);

  useEffect(() => {
    return () => {
      selfInfo.stream?.getTracks().forEach((t) => t.stop());
      screenStream?.getTracks().forEach((t) => t.stop());
      if (videoFile?.url) URL.revokeObjectURL(videoFile.url);
      cancelAnimationFrame(rafRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function addMessage(author, text, self) {
    setMessages((cur) => [...cur, { id: `${Date.now()}-${Math.random()}`, author, text, self, time: timeNow() }]);
    if (!chatOpen) setUnread((u) => u + 1);
  }

  /* ---------- controls ---------- */
  function toggleMic() { setMicOn((v) => !v); }
  function toggleCam() { setCamOn((v) => !v); }

  function toggleHand() {
    setHandRaised((v) => {
      if (!v) pushToast("Your hand is raised", "info");
      return !v;
    });
  }

  async function startScreenShare() {
    if (presenting !== "none") { stopPresenting(); }
    try {
      const s = await navigator.mediaDevices.getDisplayMedia({ video: true, audio: true });
      setScreenStream(s);
      setPresenting("screen");
      s.getVideoTracks()[0].addEventListener("ended", () => stopPresenting());
      setTimeout(() => { if (screenVideoRef.current) screenVideoRef.current.srcObject = s; }, 0);
    } catch (err) {
      pushToast("Screen sharing wasn't available — permission may have been blocked in this preview.", "error");
    }
  }

  function stopPresenting() {
    screenStream?.getTracks().forEach((t) => t.stop());
    setScreenStream(null);
    if (videoFile?.url) URL.revokeObjectURL(videoFile.url);
    setVideoFile(null);
    setVideoPlaying(false);
    setPresenting("none");
  }

  function pickVideoFile(e) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    const okTypes = ["video/mp4", "video/webm", "video/quicktime"];
    if (!okTypes.includes(file.type) && !/\.(mp4|webm|mov)$/i.test(file.name)) {
      pushToast("That file type isn't supported. Try MP4, WebM, or MOV.", "error");
      return;
    }
    if (presenting === "screen") stopPresenting();
    const url = URL.createObjectURL(file);
    setVideoFile({ name: file.name, url });
    setPresenting("video");
    pushToast(`Sharing "${file.name}" — playback stays in sync for everyone.`, "success");
  }

  function togglePlay() {
    const el = fileVideoRef.current;
    if (!el) return;
    if (el.paused) { el.play(); setVideoPlaying(true); } else { el.pause(); setVideoPlaying(false); }
  }

  function seekTo(t) {
    if (fileVideoRef.current) fileVideoRef.current.currentTime = t;
    setVideoTime(t);
  }

  async function startMicTest() {
    const stream = selfInfo.stream;
    if (!stream || stream.getAudioTracks().length === 0) {
      pushToast("Turn your microphone on first to test it.", "error");
      return;
    }
    try {
      const ctx = new (window.AudioContext || window.webkitAudioContext)();
      const source = ctx.createMediaStreamSource(stream);
      const analyser = ctx.createAnalyser();
      analyser.fftSize = 256;
      source.connect(analyser);
      analyserRef.current = { ctx, analyser };
      setMicTesting(true);
      const data = new Uint8Array(analyser.frequencyBinCount);
      const loop = () => {
        analyser.getByteFrequencyData(data);
        const avg = data.reduce((a, b) => a + b, 0) / data.length;
        setMicLevel(Math.min(100, Math.round((avg / 255) * 160)));
        rafRef.current = requestAnimationFrame(loop);
      };
      loop();
    } catch {
      pushToast("Couldn't start the microphone test in this environment.", "error");
    }
  }

  function stopMicTest() {
    cancelAnimationFrame(rafRef.current);
    analyserRef.current?.ctx?.close?.();
    setMicTesting(false);
    setMicLevel(0);
  }

  function sendReaction(emoji) {
    const id = `${Date.now()}-${Math.random()}`;
    setFloatingReactions((cur) => [...cur, { id, emoji, left: 10 + Math.random() * 70 }]);
    setTimeout(() => setFloatingReactions((cur) => cur.filter((r) => r.id !== id)), 2200);
    setReactionsOpen(false);
  }

  function sendChat() {
    const text = chatInput.trim().slice(0, 500);
    if (!text) return;
    addMessage(displayName, text, true);
    setChatInput("");
  }

  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      stageRef.current?.requestFullscreen?.().then(() => setFullscreen(true)).catch(() => pushToast("Fullscreen isn't available in this preview.", "error"));
    } else {
      document.exitFullscreen?.();
      setFullscreen(false);
    }
  }

  function admitRequest(id, name) {
    setPendingRequests((cur) => cur.filter((r) => r.id !== id));
    setParticipants((cur) => [...cur, {
      id, name, micOn: true, camOn: true, handRaised: false, isHost: false,
      color: AVATAR_STYLES[cur.length % AVATAR_STYLES.length], isActiveSpeaker: false,
      lines: ["Thanks for having me!", "Glad to be here.", "Sounds good."],
    }]);
    pushToast(`${name} joined the meeting.`, "success");
  }

  function denyRequest(id) {
    setPendingRequests((cur) => cur.filter((r) => r.id !== id));
  }

  function muteParticipant(id) {
    setParticipants((cur) => cur.map((p) => (p.id === id ? { ...p, micOn: false } : p)));
  }
  function removeParticipant(id, name) {
    setParticipants((cur) => cur.filter((p) => p.id !== id));
    pushToast(`${name} was removed from the meeting.`, "info");
  }
  function makeHost(id, name) {
    setParticipants((cur) => cur.map((p) => ({ ...p, isHost: p.id === id })));
    pushToast(`${name} is now the host.`, "success");
  }

  function simulateReconnect() {
    setReconnecting(true);
    setTimeout(() => { setReconnecting(false); setConnQuality("excellent"); pushToast("Reconnected.", "success"); }, 1800);
  }

  function leaveMeeting() {
    selfInfo.stream?.getTracks().forEach((t) => t.stop());
    onLeave(false);
  }
  function endForEveryone() {
    selfInfo.stream?.getTracks().forEach((t) => t.stop());
    onLeave(true);
  }

  const pinned = pinnedId ? allTiles.find((t) => t.id === pinnedId) : null;
  const gridTiles = pinned ? allTiles.filter((t) => t.id !== pinnedId) : allTiles;

  return (
    <div ref={stageRef} className="min-h-screen bg-neutral-950 text-white flex flex-col">
      <style>{`
        @keyframes floatup { 0%{ transform: translateY(0) scale(.6); opacity:0 } 15%{opacity:1; transform: translateY(-10px) scale(1)} 100%{ transform: translateY(-160px) scale(1.15); opacity:0 } }
      `}</style>

      {/* header */}
      <div className="flex items-center justify-between px-4 sm:px-5 py-3 border-b border-white/5">
        <div className="flex items-center gap-2.5 min-w-0">
          <ApertureMark size={26} open />
          <div className="min-w-0">
            <p className="text-sm font-medium truncate">{meeting.title}</p>
            <p className="text-[11px] text-neutral-500 font-mono">{meeting.code}</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={connQuality === "poor" ? simulateReconnect : undefined}
            title={`Connection: ${connQuality}`}
            className="flex items-center gap-1.5 text-xs text-neutral-400"
          >
            {reconnecting ? <Loader2 size={14} className="animate-spin" /> : connQuality === "poor" ? <WifiOff size={14} className="text-red-400" /> : <Wifi size={14} className={connQuality === "good" ? "text-amber-400" : "text-emerald-400"} />}
            <span className="hidden sm:inline">{reconnecting ? "Reconnecting…" : connQuality === "poor" ? "Poor connection — tap to reconnect" : connQuality}</span>
          </button>
          <button onClick={toggleFullscreen} aria-label="Toggle fullscreen" title="Fullscreen" className="text-neutral-400 hover:text-white">
            {fullscreen ? <Minimize2 size={17} /> : <Maximize2 size={17} />}
          </button>
        </div>
      </div>

      {pendingRequests.length > 0 && (
        <div className="px-4 sm:px-5 py-2.5 bg-violet-950/60 border-b border-violet-800/40 flex flex-col gap-1.5">
          {pendingRequests.map((r) => (
            <div key={r.id} className="flex items-center justify-between text-sm">
              <span><span className="font-medium">{r.name}</span> wants to join the meeting</span>
              <div className="flex gap-2">
                <button onClick={() => admitRequest(r.id, r.name)} className="rounded-lg bg-violet-600 hover:bg-violet-700 px-3 py-1 text-xs font-medium">Admit</button>
                <button onClick={() => denyRequest(r.id)} className="rounded-lg bg-white/10 hover:bg-white/20 px-3 py-1 text-xs font-medium">Deny</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* stage */}
      <div className="flex-1 flex min-h-0 relative">
        <div className="flex-1 flex flex-col p-3 sm:p-4 min-h-0 relative">

          {floatingReactions.map((r) => (
            <span key={r.id} className="absolute bottom-16 text-3xl pointer-events-none select-none" style={{ left: `${r.left}%`, animation: "floatup 2.1s ease-out forwards" }}>{r.emoji}</span>
          ))}

          {presenting === "screen" && (
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="flex-1 rounded-2xl bg-black overflow-hidden relative min-h-0">
                <video ref={screenVideoRef} autoPlay playsInline className="w-full h-full object-contain" />
                <span className="absolute top-3 left-3 bg-black/60 text-xs px-2.5 py-1 rounded-full">{displayName} is presenting their screen</span>
              </div>
              <button onClick={stopPresenting} className="mt-3 self-center rounded-xl bg-red-500 hover:bg-red-600 px-4 py-2 text-sm font-medium">Stop sharing</button>
            </div>
          )}

          {presenting === "video" && videoFile && (
            <div className="flex-1 min-h-0 flex flex-col">
              <div className="flex-1 rounded-2xl bg-black overflow-hidden relative min-h-0">
                <video
                  ref={fileVideoRef}
                  src={videoFile.url}
                  className="w-full h-full object-contain"
                  onLoadedMetadata={(e) => setVideoDuration(e.target.duration)}
                  onTimeUpdate={(e) => setVideoTime(e.target.currentTime)}
                  onPlay={() => setVideoPlaying(true)}
                  onPause={() => setVideoPlaying(false)}
                />
                <span className="absolute top-3 left-3 bg-black/60 text-xs px-2.5 py-1 rounded-full flex items-center gap-1.5"><FileVideo size={12} /> {videoFile.name}</span>
              </div>
              <div className="mt-3 rounded-xl bg-neutral-900 px-4 py-3 flex items-center gap-3">
                <button onClick={togglePlay} aria-label={videoPlaying ? "Pause" : "Play"} className="rounded-full bg-white/10 hover:bg-white/20 p-2">
                  {videoPlaying ? <Pause size={16} /> : <Play size={16} />}
                </button>
                <input
                  type="range" min={0} max={videoDuration || 0} value={videoTime}
                  onChange={(e) => seekTo(Number(e.target.value))}
                  className="flex-1 accent-violet-500"
                  aria-label="Seek"
                />
                <span className="text-xs text-neutral-400 w-20 text-right font-mono">
                  {Math.floor(videoTime / 60)}:{String(Math.floor(videoTime % 60)).padStart(2, "0")} / {Math.floor((videoDuration || 0) / 60)}:{String(Math.floor((videoDuration || 0) % 60)).padStart(2, "0")}
                </span>
                <button onClick={() => { const el = fileVideoRef.current; if (!el) return; const v = videoVolume > 0 ? 0 : 1; el.volume = v; setVideoVolume(v); }} aria-label="Toggle volume" className="rounded-full bg-white/10 hover:bg-white/20 p-2">
                  {videoVolume > 0 ? <Volume2 size={16} /> : <VolumeX size={16} />}
                </button>
                <button onClick={stopPresenting} className="rounded-lg bg-red-500 hover:bg-red-600 px-3 py-1.5 text-xs font-medium">Stop sharing</button>
              </div>
              <p className="text-[11px] text-neutral-500 mt-1.5 text-center">Only you can control playback while you're sharing.</p>
            </div>
          )}

          {presenting === "none" && (
            <div className="flex-1 min-h-0 flex gap-3">
              {pinned && (
                <div className="flex-[3] min-w-0">
                  <VideoTile p={pinned} big pinned onPin={() => setPinnedId(null)} isSelf={pinned.id === "self"} videoRef={pinned.id === "self" ? selfVideoRef : null} />
                </div>
              )}
              <div className={`grid ${gridColsClass(gridTiles.length)} gap-3 ${pinned ? "flex-[1] w-40 sm:w-56 overflow-y-auto content-start" : "flex-1"}`} style={pinned ? {} : { minHeight: 0 }}>
                {gridTiles.map((p) => (
                  <div key={p.id} className={pinned ? "aspect-video" : ""}>
                    <VideoTile p={p} onPin={setPinnedId} pinned={p.id === pinnedId} isSelf={p.id === "self"} videoRef={p.id === "self" ? selfVideoRef : null} />
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>

        {chatOpen && (
          <div className="w-full sm:w-80 border-l border-white/5 bg-neutral-900 flex flex-col absolute sm:static inset-0 z-20">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
              <h3 className="font-medium text-sm">Chat</h3>
              <button onClick={() => setChatOpen(false)} aria-label="Close chat"><X size={16} /></button>
            </div>
            <div className="flex-1 overflow-y-auto px-4 py-3 space-y-3">
              {messages.length === 0 ? (
                <p className="text-neutral-500 text-sm text-center mt-8">No messages yet — say hello 👋</p>
              ) : messages.map((m) => (
                <div key={m.id} className={m.self ? "text-right" : ""}>
                  <p className="text-[11px] text-neutral-500 mb-0.5">{m.author} · {m.time}</p>
                  <p className={`inline-block rounded-2xl px-3 py-1.5 text-sm max-w-[85%] text-left ${m.self ? "bg-violet-600" : "bg-neutral-800"}`}>{m.text}</p>
                </div>
              ))}
              <div ref={chatEndRef} />
            </div>
            <div className="p-3 border-t border-white/5 flex gap-2">
              <input
                value={chatInput}
                onChange={(e) => setChatInput(e.target.value)}
                onKeyDown={(e) => e.key === "Enter" && sendChat()}
                placeholder="Message everyone"
                aria-label="Chat message"
                className="flex-1 rounded-xl bg-neutral-800 px-3.5 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500"
              />
              <button onClick={sendChat} aria-label="Send message" className="rounded-xl bg-violet-600 hover:bg-violet-700 p-2.5"><Send size={16} /></button>
            </div>
          </div>
        )}

        {participantsOpen && (
          <div className="w-full sm:w-80 border-l border-white/5 bg-neutral-900 flex flex-col absolute sm:static inset-0 z-20">
            <div className="flex items-center justify-between px-4 py-3 border-b border-white/5">
              <h3 className="font-medium text-sm">Participants · {allTiles.length}</h3>
              <button onClick={() => setParticipantsOpen(false)} aria-label="Close participants"><X size={16} /></button>
            </div>
            <p className="text-[11px] text-neutral-500 px-4 pt-2">Demo mode — participants besides you are simulated locally.</p>
            <div className="flex-1 overflow-y-auto px-3 py-2 space-y-1">
              {allTiles.map((p) => (
                <div key={p.id} className="flex items-center justify-between px-2 py-2 rounded-xl hover:bg-white/5 group">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className={`h-8 w-8 rounded-full bg-gradient-to-br ${p.color} flex items-center justify-center text-xs font-medium shrink-0`}>{initials(p.name)}</div>
                    <span className="text-sm truncate">{p.id === "self" ? `${p.name} (You)` : p.name}</span>
                    {p.isHost && <Crown size={13} className="text-amber-300 shrink-0" />}
                    {p.handRaised && <Hand size={13} className="text-amber-300 shrink-0" />}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    {p.micOn ? <Mic size={14} className="text-neutral-400" /> : <MicOff size={14} className="text-red-400" />}
                    {p.camOn ? <Video size={14} className="text-neutral-400" /> : <VideoOff size={14} className="text-red-400" />}
                    {isHost && p.id !== "self" && (
                      <ParticipantMenu p={p} onMute={muteParticipant} onRemove={removeParticipant} onMakeHost={makeHost} />
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* control bar */}
      <div className="border-t border-white/5 px-3 sm:px-5 py-3 flex items-center justify-between gap-2 bg-neutral-950">
        <div className="hidden sm:flex items-center gap-2 text-xs text-neutral-500 w-40 truncate">{meeting.title}</div>

        <div className="flex items-center gap-1.5 sm:gap-2 mx-auto flex-wrap justify-center">
          <CtrlBtn active={micOn} onClick={toggleMic} onIcon={Mic} offIcon={MicOff} onLabel="Mute microphone" offLabel="Unmute microphone" />
          <CtrlBtn active={camOn} onClick={toggleCam} onIcon={Video} offIcon={VideoOff} onLabel="Turn off camera" offLabel="Turn on camera" />
          <CtrlBtn
            active={presenting !== "screen"}
            onClick={presenting === "screen" ? stopPresenting : startScreenShare}
            onIcon={Monitor} offIcon={MonitorOff}
            onLabel="Share screen" offLabel="Stop presenting"
            highlight={presenting === "screen"}
          />
          <button
            onClick={() => fileInputRef.current?.click()}
            title="Share a local video"
            aria-label="Share a local video"
            className={`rounded-full p-3 transition ${presenting === "video" ? "bg-violet-600" : "bg-white/10 hover:bg-white/20"}`}
          >
            <FileVideo size={18} />
          </button>
          <input ref={fileInputRef} type="file" accept="video/mp4,video/webm,video/quicktime" className="hidden" onChange={pickVideoFile} />

          <button
            onClick={toggleHand}
            title={handRaised ? "Lower hand" : "Raise hand"}
            aria-label={handRaised ? "Lower hand" : "Raise hand"}
            className={`rounded-full p-3 transition ${handRaised ? "bg-amber-400 text-neutral-900" : "bg-white/10 hover:bg-white/20"}`}
          >
            <Hand size={18} />
          </button>

          <div className="relative">
            <button onClick={() => setReactionsOpen((v) => !v)} title="Send a reaction" aria-label="Send a reaction" className="rounded-full p-3 bg-white/10 hover:bg-white/20">
              <Smile size={18} />
            </button>
            {reactionsOpen && (
              <div className="absolute bottom-14 left-1/2 -translate-x-1/2 flex gap-1.5 bg-neutral-800 rounded-2xl p-2 shadow-xl">
                {REACTION_EMOJI.map((r) => (
                  <button key={r.key} onClick={() => sendReaction(r.key)} className="text-xl hover:scale-125 transition rounded-lg p-1.5">{r.key}</button>
                ))}
              </div>
            )}
          </div>

          <button
            onClick={() => { setChatOpen((v) => !v); setParticipantsOpen(false); if (!chatOpen) setUnread(0); }}
            title="Chat" aria-label="Chat"
            className={`relative rounded-full p-3 transition ${chatOpen ? "bg-violet-600" : "bg-white/10 hover:bg-white/20"}`}
          >
            <MessageSquare size={18} />
            {unread > 0 && !chatOpen && <span className="absolute -top-1 -right-1 bg-red-500 text-[10px] rounded-full h-4 w-4 flex items-center justify-center">{unread}</span>}
          </button>

          <button
            onClick={() => { setParticipantsOpen((v) => !v); setChatOpen(false); }}
            title="Participants" aria-label="Participants"
            className={`relative rounded-full p-3 transition ${participantsOpen ? "bg-violet-600" : "bg-white/10 hover:bg-white/20"}`}
          >
            <Users size={18} />
            <span className="absolute -top-1 -right-1 bg-neutral-700 text-[10px] rounded-full h-4 w-4 flex items-center justify-center">{allTiles.length}</span>
          </button>

          <button onClick={() => setSettingsOpen(true)} title="Settings" aria-label="Settings" className="rounded-full p-3 bg-white/10 hover:bg-white/20">
            <Settings size={18} />
          </button>
        </div>

        <div className="flex items-center gap-2">
          {isHost && (
            <button onClick={() => setConfirmEnd(true)} className="hidden sm:inline-block text-xs font-medium text-red-400 hover:text-red-300 px-2">
              End for everyone
            </button>
          )}
          <button onClick={() => setConfirmLeave(true)} title="Leave meeting" aria-label="Leave meeting" className="rounded-full p-3 bg-red-500 hover:bg-red-600">
            <PhoneOff size={18} />
          </button>
        </div>
      </div>

      {settingsOpen && (
        <SettingsModal
          onClose={() => setSettingsOpen(false)}
          tab={settingsTab}
          setTab={setSettingsTab}
          devices={devices}
          displayName={displayName}
          setDisplayName={setDisplayName}
          mirror={mirror}
          setMirror={setMirror}
          micTesting={micTesting}
          micLevel={micLevel}
          startMicTest={startMicTest}
          stopMicTest={stopMicTest}
          notifPrefs={notifPrefs}
          setNotifPrefs={setNotifPrefs}
          camOn={camOn}
          selfVideoRef={selfVideoRef}
          hasStream={!!selfInfo.stream}
        />
      )}

      {confirmLeave && (
        <ConfirmDialog
          title="Leave the meeting?"
          body="You can rejoin any time with the same meeting code."
          confirmLabel="Leave"
          onConfirm={leaveMeeting}
          onCancel={() => setConfirmLeave(false)}
        />
      )}
      {confirmEnd && (
        <ConfirmDialog
          title="End the meeting for everyone?"
          body="This will remove all participants and close the room."
          confirmLabel="End meeting"
          danger
          onConfirm={endForEveryone}
          onCancel={() => setConfirmEnd(false)}
        />
      )}
    </div>
  );
}

function CtrlBtn({ active, onClick, onIcon: OnIcon, offIcon: OffIcon, onLabel, offLabel, highlight }) {
  const isOff = !active;
  return (
    <button
      onClick={onClick}
      title={isOff ? offLabel : onLabel}
      aria-label={isOff ? offLabel : onLabel}
      className={`rounded-full p-3 transition ${isOff && !highlight ? "bg-red-500 hover:bg-red-600" : highlight ? "bg-violet-600" : "bg-white/10 hover:bg-white/20"}`}
    >
      {isOff ? <OffIcon size={18} /> : <OnIcon size={18} />}
    </button>
  );
}

function ParticipantMenu({ p, onMute, onRemove, onMakeHost }) {
  const [open, setOpen] = useState(false);
  return (
    <div className="relative">
      <button onClick={() => setOpen((v) => !v)} aria-label={`Manage ${p.name}`} className="text-neutral-400 hover:text-white opacity-0 group-hover:opacity-100">
        <MoreVertical size={15} />
      </button>
      {open && (
        <div className="absolute right-0 top-6 z-30 bg-neutral-800 rounded-xl shadow-xl py-1.5 w-44 text-sm">
          <button onClick={() => { onMute(p.id); setOpen(false); }} className="w-full text-left px-3 py-1.5 hover:bg-white/10 flex items-center gap-2"><MicOff size={13} /> Mute</button>
          <button onClick={() => { onMakeHost(p.id, p.name); setOpen(false); }} className="w-full text-left px-3 py-1.5 hover:bg-white/10 flex items-center gap-2"><Crown size={13} /> Make host</button>
          <button onClick={() => { onRemove(p.id, p.name); setOpen(false); }} className="w-full text-left px-3 py-1.5 hover:bg-white/10 text-red-400 flex items-center gap-2"><UserX size={13} /> Remove</button>
        </div>
      )}
    </div>
  );
}

function ConfirmDialog({ title, body, confirmLabel, onConfirm, onCancel, danger }) {
  return (
    <div className="fixed inset-0 z-[70] bg-black/50 flex items-center justify-center px-4" onClick={onCancel}>
      <div onClick={(e) => e.stopPropagation()} className="bg-neutral-900 rounded-2xl p-6 w-full max-w-sm text-white">
        <h3 className="font-semibold mb-1.5">{title}</h3>
        <p className="text-sm text-neutral-400 mb-5">{body}</p>
        <div className="flex gap-2 justify-end">
          <button onClick={onCancel} className="px-4 py-2 rounded-xl text-sm hover:bg-white/10">Cancel</button>
          <button onClick={onConfirm} className={`px-4 py-2 rounded-xl text-sm font-medium ${danger ? "bg-red-500 hover:bg-red-600" : "bg-violet-600 hover:bg-violet-700"}`}>{confirmLabel}</button>
        </div>
      </div>
    </div>
  );
}

function SettingsModal({ onClose, tab, setTab, devices, displayName, setDisplayName, mirror, setMirror, micTesting, micLevel, startMicTest, stopMicTest, notifPrefs, setNotifPrefs, camOn, selfVideoRef, hasStream }) {
  const previewRef = useRef(null);
  useEffect(() => {
    if (previewRef.current && selfVideoRef.current?.srcObject) previewRef.current.srcObject = selfVideoRef.current.srcObject;
  }, [selfVideoRef, tab]);

  return (
    <div className="fixed inset-0 z-[70] bg-black/50 flex items-end sm:items-center justify-center" onClick={onClose}>
      <div onClick={(e) => e.stopPropagation()} className="bg-neutral-900 text-white rounded-t-3xl sm:rounded-2xl w-full sm:max-w-lg max-h-[85vh] overflow-y-auto">
        <div className="flex items-center justify-between px-5 py-4 border-b border-white/10 sticky top-0 bg-neutral-900">
          <h2 className="font-semibold">Settings</h2>
          <button onClick={onClose} aria-label="Close settings"><X size={18} /></button>
        </div>
        <div className="flex gap-1 px-5 pt-3">
          {["audio", "video", "general"].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`px-3 py-1.5 rounded-lg text-sm capitalize ${tab === t ? "bg-violet-600" : "text-neutral-400 hover:bg-white/5"}`}>{t}</button>
          ))}
        </div>

        <div className="p-5">
          {tab === "audio" && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-neutral-400 uppercase tracking-wide">Microphone</label>
                <select className="mt-1.5 w-full bg-neutral-800 rounded-xl px-3 py-2.5 text-sm">
                  {devices.mics.length === 0 && <option>Default microphone</option>}
                  {devices.mics.map((d, i) => <option key={d.deviceId || i}>{d.label || `Microphone ${i + 1}`}</option>)}
                </select>
              </div>
              <div>
                <label className="text-xs text-neutral-400 uppercase tracking-wide">Speaker</label>
                <select className="mt-1.5 w-full bg-neutral-800 rounded-xl px-3 py-2.5 text-sm">
                  {devices.speakers.length === 0 && <option>System default</option>}
                  {devices.speakers.map((d, i) => <option key={d.deviceId || i}>{d.label || `Speaker ${i + 1}`}</option>)}
                </select>
              </div>
              <div className="flex items-center gap-3">
                <button onClick={micTesting ? stopMicTest : startMicTest} className="rounded-xl bg-white/10 hover:bg-white/20 px-3.5 py-2 text-sm font-medium">
                  {micTesting ? "Stop test" : "Test microphone"}
                </button>
                <div className="flex-1 h-2 rounded-full bg-neutral-800 overflow-hidden">
                  <div className="h-full bg-emerald-400 transition-all" style={{ width: `${micTesting ? micLevel : 0}%` }} />
                </div>
              </div>
              {!hasStream && <p className="text-xs text-amber-300/80">Turn your microphone on in the meeting to enable testing.</p>}
            </div>
          )}

          {tab === "video" && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-neutral-400 uppercase tracking-wide">Camera</label>
                <select className="mt-1.5 w-full bg-neutral-800 rounded-xl px-3 py-2.5 text-sm">
                  {devices.cams.length === 0 && <option>Default camera</option>}
                  {devices.cams.map((d, i) => <option key={d.deviceId || i}>{d.label || `Camera ${i + 1}`}</option>)}
                </select>
              </div>
              <div className="rounded-xl overflow-hidden bg-neutral-800 aspect-video flex items-center justify-center">
                {camOn && hasStream ? (
                  <video ref={previewRef} autoPlay playsInline muted className={`w-full h-full object-cover ${mirror ? "-scale-x-100" : ""}`} />
                ) : (
                  <span className="text-xs text-neutral-500">Camera preview unavailable</span>
                )}
              </div>
              <div>
                <label className="text-xs text-neutral-400 uppercase tracking-wide">Video quality</label>
                <select className="mt-1.5 w-full bg-neutral-800 rounded-xl px-3 py-2.5 text-sm">
                  <option>720p</option><option>480p</option><option>360p</option>
                </select>
              </div>
              <label className="flex items-center justify-between text-sm">
                <span>Mirror my video</span>
                <input type="checkbox" checked={mirror} onChange={(e) => setMirror(e.target.checked)} className="h-4 w-4 accent-violet-600" />
              </label>
            </div>
          )}

          {tab === "general" && (
            <div className="space-y-4">
              <div>
                <label className="text-xs text-neutral-400 uppercase tracking-wide">Display name</label>
                <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} className="mt-1.5 w-full bg-neutral-800 rounded-xl px-3.5 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-violet-500" />
              </div>
              <div className="border-t border-white/10 pt-4 space-y-2.5">
                <p className="text-xs text-neutral-400 uppercase tracking-wide">Notify me when</p>
                {[["chat", "Someone sends a chat message"], ["hand", "Someone raises their hand"], ["join", "Someone joins the meeting"]].map(([k, label]) => (
                  <label key={k} className="flex items-center justify-between text-sm">
                    <span>{label}</span>
                    <input type="checkbox" checked={notifPrefs[k]} onChange={(e) => setNotifPrefs((cur) => ({ ...cur, [k]: e.target.checked }))} className="h-4 w-4 accent-violet-600" />
                  </label>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

/* ============================================================================
   Root App
============================================================================ */

export default function App() {
  const [view, setView] = useState("landing"); // landing | prejoin | meeting
  const [activeMeeting, setActiveMeeting] = useState(null);
  const [pendingMeeting, setPendingMeeting] = useState(null);
  const [isHostFlow, setIsHostFlow] = useState(false);
  const [selfInfo, setSelfInfo] = useState(null);
  const [joinError, setJoinError] = useState("");
  const [toasts, setToasts] = useState([]);
  const [endedBanner, setEndedBanner] = useState("");

  const pushToast = useCallback((message, type = "info") => {
    const id = `${Date.now()}-${Math.random()}`;
    setToasts((cur) => [...cur, { id, message, type }]);
    setTimeout(() => setToasts((cur) => cur.filter((t) => t.id !== id)), 4200);
  }, []);
  const dismissToast = (id) => setToasts((cur) => cur.filter((t) => t.id !== id));

  function handleCreate(meeting) {
    setActiveMeeting(meeting);
  }

  function handleJoinSubmit(meeting, asHost) {
    setPendingMeeting(meeting);
    setIsHostFlow(!!asHost);
    setView("prejoin");
  }

  function handlePreJoinDone(info) {
    setSelfInfo(info);
    setView("meeting");
    pushToast(`You joined ${pendingMeeting.title}.`, "success");
  }

  function handleLeave(endedByHost) {
    setView("landing");
    setSelfInfo(null);
    if (endedByHost) {
      pushToast("You ended the meeting for everyone. The room will be cleaned up shortly.", "success");
    } else {
      pushToast("You left the meeting.", "info");
    }
  }

  return (
    <div className="font-sans" style={{ fontFamily: "'Inter', ui-sans-serif, system-ui, sans-serif" }}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Space+Grotesk:wght@500;600;700&family=Inter:wght@400;500;600&family=JetBrains+Mono:wght@400;500&display=swap');
      `}</style>

      {view === "landing" && (
        <LandingPage
          onCreate={handleCreate}
          onJoinSubmit={handleJoinSubmit}
          activeMeeting={activeMeeting}
          joinError={joinError}
          setJoinError={setJoinError}
        />
      )}

      {view === "prejoin" && pendingMeeting && (
        <PreJoin
          meeting={pendingMeeting}
          isHost={isHostFlow}
          onJoin={handlePreJoinDone}
          onBack={() => setView("landing")}
        />
      )}

      {view === "meeting" && pendingMeeting && selfInfo && (
        <MeetingRoom
          meeting={pendingMeeting}
          isHost={isHostFlow}
          selfInfo={selfInfo}
          onLeave={handleLeave}
          pushToast={pushToast}
        />
      )}

      <ToastStack toasts={toasts} dismiss={dismissToast} />
    </div>
  );
}
