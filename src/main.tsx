import React, {
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { createRoot } from "react-dom/client";
import {
  ArrowDownUp,
  ArrowLeft,
  ArrowRight,
  Check,
  CheckCheck,
  ChevronRight,
  Clock3,
  Circle,
  Code2,
  Coffee,
  Copy,
  DoorOpen,
  GraduationCap,
  HelpCircle,
  LayoutGrid,
  List,
  LogOut,
  MessageCircle,
  Pause,
  Play,
  Plus,
  Search,
  Settings2,
  Sparkles,
  Users,
  X,
} from "lucide-react";
import type { Room, Student } from "./queue";
import { formatWait, waitingStudents, defaultTopics } from "./queue";
import { isActive } from "./domain/room.ts";
import { createFirebaseBackend } from "./backend/firebase.ts";
import type { SharedBackend } from "./backend/firebase.ts";
import { readBackendConfig } from "./config.ts";
import { createControllers } from "./controllers.ts";
import { useSharedRooms } from "./useSharedRooms.ts";
import { emptySession, loadSession, saveSession } from "./session.ts";
import type { TicketReference } from "./session.ts";
import {
  ValidatedForm,
  FieldInput,
  FieldTextarea,
  FieldError,
} from "./ValidatedForm";
import "./styles.css";
import "./shared.css";
import "./avatars.css";
import { AvatarBuilder, PixelAvatar } from "./Character";
import { defaultAvatar } from "./avatar";
import type { Avatar } from "./avatar";
import { RoundRoom } from "./RoundRoom";

type AppView = "instructor" | "student" | "round";
function viewFromHash(): AppView {
  return window.location.hash === "#/room"
    ? "round"
    : window.location.hash === "#/student"
      ? "student"
      : "instructor";
}

const COLORS = ["sage", "peach", "lilac", "sand"];
const emptyRoom: Room = {
  code: "------",
  course: "Your office hours",
  title: "Create a room to welcome students.",
  open: false,
  topics: defaultTopics,
  students: [],
  createdAt: 0,
};
function PixelPlant({ small = false }: { small?: boolean }) {
  return (
    <svg
      className={small ? "pixel-plant small" : "pixel-plant"}
      viewBox="0 0 80 96"
      aria-hidden="true"
      shapeRendering="crispEdges"
    >
      <path
        fill="#658e58"
        d="M36 44V20h8v24h8V28h16v16H52v12H44v12H36V52H20V36H8V20h16v16h12z"
      />
      <path fill="#95ad74" d="M36 8h8v20h-8zM52 20h16v8H52zM8 12h16v8H8z" />
      <path fill="#b26c4f" d="M20 64h40v8H20zm8 8h24v24H28z" />
      <path fill="#d9926d" d="M24 64h28v8H24zm8 8h8v20h-8z" />
      <path fill="#7c503b" d="M28 92h24v4H28z" />
    </svg>
  );
}
function Classroom() {
  return (
    <div className="classroom" aria-hidden="true">
      <svg viewBox="0 0 420 180" shapeRendering="crispEdges">
        <path fill="#bdd0b1" d="M170 10h186v126H170z" />
        <path fill="#f8efce" d="M178 18h170v110H178z" />
        <path
          fill="#a8c6b2"
          d="M186 26h72v44h-72zm82 0h72v44h-72zm-82 54h72v40h-72zm82 0h72v40h-72z"
        />
        <path
          fill="#e7e7c7"
          d="M198 46h20v-8h24v8h10v12h-54zm78 46h18v-8h24v8h16v12h-58z"
        />
        <path fill="#476447" d="M40 62h88v64H40z" />
        <path fill="#92a36c" d="M48 70h72v48H48z" />
        <path fill="#e9e0b0" d="M58 82h36v4H58zm0 12h50v4H58zm0 12h25v4H58z" />
        <path
          fill="#af7b50"
          d="M22 132h365v12H22zm18 12h12v36H40zm310 0h12v36h-12z"
        />
        <path fill="#d9ae76" d="M22 128h365v8H22z" />
        <path fill="#786d58" d="M145 98h62v6h-62zm-4 6h70v28h-70z" />
        <path fill="#344d43" d="M151 104h50v22h-50z" />
        <path fill="#c8d4a7" d="M161 110h20v3h-20zm0 7h30v3h-30z" />
        <path fill="#dfbd79" d="M228 109h29v21h-29zm29 4h8v13h-8z" />
        <path fill="#f4e8c5" d="M229 99h5v-12h-5zm13 0h5V83h-5z" />
        <path
          fill="#789255"
          d="M313 101V73h8v28h8V81h16v16h-16v12h-16zm-16-8h16v8h-16V85h-8V69h16v16h-8z"
        />
        <path fill="#b77855" d="M302 109h36v7h-36zm6 7h24v16h-24z" />
        <path fill="#d0ad70" d="M91 122h37v6H91z" />
        <path fill="#a8b891" d="M96 116h37v6H96z" />
      </svg>
    </div>
  );
}
function App({ backend }: { backend: SharedBackend }) {
  const [initialSession] = useState(() => {
    try {
      return loadSession(window.localStorage, backend.projectId);
    } catch {
      return emptySession();
    }
  });
  const [sessionWarning, setSessionWarning] = useState(false);
  const controllers = useMemo(() => createControllers(backend), [backend]);
  const [activeCode, setActiveCode] = useState(initialSession.activeCode || "");
  const [pending, setPending] = useState(false);
  const pendingRef = useRef(false);
  const [view, setCurrentView] = useState<AppView>(() =>
    !window.location.hash && initialSession.joined ? "student" : viewFromHash(),
  );
  function setView(next: AppView) {
    setCurrentView(next);
    window.location.hash = next === "round" ? "/room" : `/${next}`;
  }
  useEffect(() => {
    const syncView = () => setCurrentView(viewFromHash());
    window.addEventListener("hashchange", syncView);
    return () => window.removeEventListener("hashchange", syncView);
  }, []);
  const [grouped, setGrouped] = useState(false);
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");
  const [modal, setModal] = useState<"room" | "settings" | "about" | null>(
    null,
  );
  const [toast, setToast] = useState("");
  const [now, setNow] = useState(Date.now());
  const [joinCode, setJoinCode] = useState("");
  const [joined, setJoined] = useState<TicketReference | null>(
    initialSession.joined,
  );
  const [studentRoom, setStudentRoom] = useState<string | null>(
    initialSession.studentCode,
  );
  const [error, setError] = useState("");
  const [avatar, setAvatar] = useState<Avatar>({ ...defaultAvatar });
  const {
    hostRoom,
    studentView,
    goneCode,
    roomList,
    ownedCodes,
    ownership,
    loading,
    connected,
    error: connectionError,
    ticketIssue,
    ticketLoading,
  } = useSharedRooms(
    backend,
    view === "student" ? null : activeCode,
    view === "student" ? studentRoom : null,
    view === "student" ? joined : null,
  );
  const room = hostRoom || emptyRoom;
  // Persist references before the visible room or ticket can be reloaded.
  useLayoutEffect(() => {
    try {
      if (
        !saveSession(window.localStorage, backend.projectId, {
          activeCode: activeCode || null,
        })
      )
        setSessionWarning(true);
    } catch {
      setSessionWarning(true);
    }
  }, [activeCode, backend.projectId]);
  useLayoutEffect(() => {
    try {
      if (
        !saveSession(window.localStorage, backend.projectId, {
          studentCode: studentRoom,
          joined,
        })
      )
        setSessionWarning(true);
    } catch {
      setSessionWarning(true);
    }
  }, [studentRoom, joined, backend.projectId]);
  useEffect(() => {
    if (
      ownership === "ready" &&
      ownedCodes.length &&
      !ownedCodes.includes(activeCode) &&
      !pending
    )
      setActiveCode(ownedCodes[0]);
  }, [ownership, ownedCodes, activeCode, pending]);
  const returnToTicket =
    view !== "student" &&
    ownership === "ready" &&
    !ownedCodes.length &&
    Boolean(joined);
  useEffect(() => {
    if (!returnToTicket) return;
    window.history.replaceState(null, "", "#/student");
    setCurrentView("student");
  }, [returnToTicket]);
  // A room can be deleted here or in another tab. Never leave its dialog open
  // over whichever room is shown next.
  const knownCodes = useRef<string[]>([]);
  useEffect(() => {
    if (ownership !== "ready") return;
    if (
      activeCode &&
      knownCodes.current.includes(activeCode) &&
      !ownedCodes.includes(activeCode)
    ) {
      setActiveCode(ownedCodes[0] || "");
      setModal(null);
      setFilter("all");
      setSearch("");
    }
    knownCodes.current = ownedCodes;
  }, [ownership, ownedCodes, activeCode]);
  useEffect(() => {
    if (joined || !studentRoom || goneCode !== studentRoom) return;
    setStudentRoom(null);
    setError("That room is no longer available.");
  }, [goneCode, studentRoom, joined]);
  const waiting = waitingStudents(room);
  const helping = room.students.filter((s) => s.status === "helping");
  const done = room.students.filter((s) => s.status === "done");
  const shown = waiting.filter(
    (s) =>
      (filter === "all" || s.topicId === filter) &&
      `${s.name} ${s.question}`.toLowerCase().includes(search.toLowerCase()),
  );
  const dialogRef = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const timer = window.setInterval(() => setNow(Date.now()), 15000);
    return () => clearInterval(timer);
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(""), 4500);
    return () => clearTimeout(timer);
  }, [toast]);
  useEffect(() => {
    if (modal) {
      dialogRef.current?.showModal();
      dialogRef.current
        ?.querySelector<HTMLInputElement>("input[name=course]")
        ?.focus();
    } else dialogRef.current?.close();
  }, [modal]);
  async function runAction(action: () => Promise<void>) {
    if (pendingRef.current) return false;
    if (
      loading ||
      !connected ||
      (view !== "student" && ownedCodes.includes(activeCode) && !hostRoom)
    ) {
      setError("The queue is reconnecting. Please wait a moment.");
      setToast("The queue is reconnecting. Please wait a moment.");
      return false;
    }
    pendingRef.current = true;
    setPending(true);
    setError("");
    try {
      await action();
      return true;
    } catch (reason) {
      const message =
        reason instanceof Error
          ? reason.message
          : "Could not complete that action.";
      setError(message);
      setToast(message);
      return false;
    } finally {
      pendingRef.current = false;
      setPending(false);
    }
  }
  function openSettings() {
    if (!ownedCodes.includes(room.code)) {
      setToast("Create a room first.");
      return;
    }
    setError("");
    setModal("settings");
  }
  function toggleOpen() {
    void runAction(async () => {
      await controllers.rooms.setOpen(room.code, !room.open);
    });
  }
  function callNext() {
    void runAction(async () => {
      const { ids } = await controllers.queue.callNext(room.code);
      setToast(
        ids.length
          ? "The next waiting student has been called."
          : "Nobody is waiting now.",
      );
    });
  }
  function callTopic(topicId: string) {
    void runAction(async () => {
      const { ids } = await controllers.queue.callTopic(room.code, topicId);
      setToast(
        ids.length
          ? `Called ${ids.length} for this topic.`
          : "Nobody is waiting for this topic now.",
      );
    });
  }
  function status(id: string, next: "helping" | "done") {
    void runAction(async () => {
      if (next === "helping") await controllers.queue.call(room.code, id);
      else await controllers.queue.complete(room.code, id);
      setToast(
        next === "helping"
          ? "You’re up! The student has been called."
          : "All set. Another question figured out.",
      );
    });
  }
  async function copyCode() {
    if (!ownedCodes.includes(room.code)) {
      setToast("Create a room first.");
      return;
    }
    try {
      await navigator.clipboard.writeText(room.code);
      setToast("Room code copied. Share it with your students.");
    } catch {
      setToast(`Your room code is ${room.code}`);
    }
  }
  const minutes = (time: number) => formatWait(time, now);
  function studentCard(s: Student, index: number) {
    const topic = room.topics.find((t) => t.id === s.topicId);
    return (
      <article className="queue-row" key={s.id}>
        <span className="position">{String(index + 1).padStart(2, "0")}</span>
        <div className={`avatar character-badge ${topic?.color || "sage"}`}>
          <PixelAvatar avatar={s.avatar} label={`${s.name}’s character`} />
        </div>
        <div className="student-info">
          <strong>{s.name}</strong>
          <p>{s.question || "No extra details — ready to talk it through."}</p>
        </div>
        <span className={`tag ${topic?.color}`}>
          {topic?.name || "Archived topic"}
        </span>
        <span className="wait-time">
          <Clock3 size={14} />
          {minutes(s.joinedAt)}
        </span>
        <button className="help-button" onClick={() => status(s.id, "helping")}>
          Help <ArrowRight size={16} />
        </button>
      </article>
    );
  }
  const selectedStudentRoom =
    studentView?.code === studentRoom ? studentView : null;
  const joinedRoom = studentView?.code === joined?.code ? studentView : null;
  const currentStudent = joinedRoom?.students.find((s) => s.id === joined?.id);
  useEffect(() => {
    if (currentStudent?.status === "left") {
      setJoined(null);
      setStudentRoom(null);
      setToast(
        "You left the queue. Your request was removed from the active line.",
      );
    }
  }, [currentStudent?.status]);
  return (
    <div
      className="app-shell"
      aria-busy={pending}
      // "connected" only once actions are accepted, matching runAction's guard.
      data-connection={
        loading ? "connecting" : connected ? "connected" : "disconnected"
      }
    >
      {(loading || !connected || connectionError || sessionWarning) && (
        <div
          className="connection-banner"
          role={connectionError ? "alert" : "status"}
        >
          {connectionError ||
            (loading
              ? "Connecting to your office hours…"
              : !connected
                ? "Connection lost. Your queue will return when the service is available."
                : "Your browser cannot save ticket references. Keep this tab open.")}
          {connectionError && (
            <button
              className="text-button"
              onClick={() => window.location.reload()}
            >
              Reconnect
            </button>
          )}
        </div>
      )}
      {view !== "student" &&
        connected &&
        !loading &&
        !connectionError &&
        activeCode &&
        !ownedCodes.includes(activeCode) &&
        ownedCodes.length === 0 && (
          <div className="connection-banner" role="status">
            Your saved room is unavailable to this browser identity. Return to
            the original host profile or create a new room.
          </div>
        )}
      {view !== "student" && (!hostRoom || ownership !== "ready") ? (
        <main className="entry-page">
          {ownership === "ready" && !ownedCodes.length && !returnToTicket ? (
            <section className="entry-card">
              <img src="/table.svg" alt="" width="44" height="44" />
              <h1>Welcome to TAble.</h1>
              <p>
                Join office hours with your room code, or create a room to host.
              </p>
              <div className="entry-actions">
                <a className="button primary" href="#/student">
                  Join a room
                </a>
                <button
                  className="button neutral"
                  onClick={() => setModal("room")}
                >
                  Create room
                </button>
              </div>
            </section>
          ) : (
            <p role="status">
              {ownership === "failed" || connectionError
                ? "Room access is unavailable."
                : "Opening your office hours…"}
            </p>
          )}
        </main>
      ) : view === "round" ? (
        <RoundRoom
          key={room.code}
          room={room}
          now={now}
          onDashboard={() => setView("instructor")}
          onStudentView={() => setView("student")}
          onSettings={() => openSettings()}
          onCreateRoom={() => setModal("room")}
          onCopyCode={copyCode}
          onToggleOpen={toggleOpen}
          onStatus={status}
        />
      ) : (
        <>
          {view === "instructor" && (
            <aside className="sidebar">
              <a
                className="brand"
                href="#"
                onClick={(e) => {
                  e.preventDefault();
                  setView("instructor");
                }}
                aria-label="Table home"
              >
                <img src="/table.svg" alt="" />
                <span>
                  <b>TA</b>ble<span className="brand-dot">.</span>
                </span>
              </a>
              <div className="workspace-label">YOUR TEACHING SPACE</div>
              <button
                className={`nav-item ${view === "instructor" ? "active" : ""}`}
                onClick={() => setView("instructor")}
              >
                <LayoutGrid size={19} /> My room <span className="nav-dot" />
              </button>
              <button className="nav-item" onClick={() => setView("round")}>
                <Circle size={19} /> Room view{" "}
                <ArrowRight className="nav-arrow" size={15} />
              </button>
              <button
                className="nav-item"
                onClick={() => {
                  setView("student");
                  setError("");
                }}
              >
                <GraduationCap size={20} /> Student view{" "}
                <ArrowRight className="nav-arrow" size={15} />
              </button>
              <div className="sidebar-divider" />
              <div className="workspace-label">
                YOUR ROOMS{" "}
                <button
                  aria-label="Create a room"
                  onClick={() => setModal("room")}
                >
                  <Plus size={16} />
                </button>
              </div>
              <div className="room-list">
                {roomList.map((r) => (
                  <button
                    key={r.code}
                    className={r.code === activeCode ? "selected-room" : ""}
                    onClick={() => {
                      setActiveCode(r.code);
                      setFilter("all");
                      setView("instructor");
                    }}
                  >
                    <span
                      className={`little-square ${r.open ? "" : "muted"}`}
                    />
                    <span>{r.course}</span>
                  </button>
                ))}
              </div>
              <div className="sidebar-bottom">
                <div className="sidebar-note">
                  <PixelPlant small />
                  <p>
                    Good questions.
                    <br />
                    Better together.
                  </p>
                  <span>Pull up a chair.</span>
                </div>
                <button className="nav-item" onClick={() => setModal("about")}>
                  <HelpCircle size={18} /> A little help
                </button>
                <div className="profile">
                  <div className="profile-avatar">TA</div>
                  <div>
                    <strong>Your teaching space</strong>
                    <span>Anonymous session</span>
                  </div>
                </div>
              </div>
            </aside>
          )}
          <div
            className={`main-shell ${view === "instructor" ? "fit-screen" : "student-shell"}`}
          >
            {view === "student" ? (
              <header className="student-topbar">
                <span className="brand">
                  <img src="/table.svg" alt="" />
                  <span>
                    <b>TA</b>ble.
                  </span>
                </span>
                <span>Student view</span>
                {ownedCodes.length > 0 && (
                  <a href="#/instructor">My instructor dashboard</a>
                )}
              </header>
            ) : (
              <header className="topbar">
                <div className="breadcrumb">
                  Workspace <ChevronRight size={14} />
                  <strong>My room</strong>
                </div>
                <div className="top-actions">
                  <button
                    className="button neutral small-button"
                    onClick={() => setView("round")}
                  >
                    <Circle size={15} /> Room view
                  </button>
                  <span className="demo-label">
                    <span /> {connected ? "Connected" : "Reconnecting"}
                  </span>
                  <button
                    className="button primary small-button"
                    onClick={() => setModal("room")}
                  >
                    <Plus size={16} /> Create room
                  </button>
                </div>
              </header>
            )}
            {view === "instructor" ? (
              <main className="dashboard">
                <div className="page-title">
                  <div>
                    <div className="eyebrow">
                      <span className="status-dot" /> YOUR ROOM, AT A GLANCE
                    </div>
                    <h1>
                      Room for a little help<span>.</span>
                    </h1>
                    <p>
                      A place for every question. A little order to the office
                      hours.
                    </p>
                  </div>
                  <button
                    className="button neutral"
                    onClick={() => openSettings()}
                  >
                    <Settings2 size={16} /> Room settings
                  </button>
                </div>
                <div className="dashboard-top">
                  <section className="welcome-banner">
                    <div className="welcome-copy">
                      <span className="course-label">
                        <Coffee size={15} />
                        {room.course}
                      </span>
                      <h2>{room.title}</h2>
                      <p>Grab a seat. We’ll take it one question at a time.</p>
                      <span className="banner-status">
                        <span
                          className={`status-dot ${room.open ? "" : "paused"}`}
                        />
                        {room.open
                          ? "Room is open for students"
                          : "Room is paused for new arrivals"}
                      </span>
                    </div>
                    <Classroom />
                    <div className="join-code-card">
                      <span>COME ON IN. ROOM CODE</span>
                      <button
                        onClick={copyCode}
                        aria-label={`Copy room code ${room.code}`}
                      >
                        <strong>{room.code}</strong>
                        <Copy size={17} />
                      </button>
                      <div>Share the code. Find your people.</div>
                    </div>
                  </section>
                  <section className="stats">
                    <div className="stat">
                      <div className="stat-icon sage">
                        <Users size={21} />
                      </div>
                      <div>
                        <span>In the queue</span>
                        <strong>
                          {waiting.length.toString().padStart(2, "0")}
                          <small>students waiting</small>
                        </strong>
                      </div>
                      <span className="stat-decoration">···</span>
                    </div>
                    <div className="stat">
                      <div className="stat-icon peach">
                        <MessageCircle size={21} />
                      </div>
                      <div>
                        <span>At the table</span>
                        <strong>
                          {helping.length.toString().padStart(2, "0")}
                          <small>getting help now</small>
                        </strong>
                      </div>
                    </div>
                    <div className="stat">
                      <div className="stat-icon lilac">
                        <CheckCheck size={21} />
                      </div>
                      <div>
                        <span>All figured out</span>
                        <strong>
                          {done.length.toString().padStart(2, "0")}
                          <small>students helped</small>
                        </strong>
                      </div>
                    </div>
                  </section>
                </div>
                <div className="content-grid">
                  <section className="queue-panel">
                    <div className="section-heading">
                      <div>
                        <h2>
                          The help queue{" "}
                          <span className="count-badge">{waiting.length}</span>
                        </h2>
                        <p>First here, first helped. Just as it should be.</p>
                      </div>
                      <div className="queue-toolbar">
                        <div className="view-toggle">
                          <button
                            className={!grouped ? "selected" : ""}
                            onClick={() => setGrouped(false)}
                          >
                            <List size={16} /> By arrival
                          </button>
                          <button
                            className={grouped ? "selected" : ""}
                            onClick={() => setGrouped(true)}
                          >
                            <LayoutGrid size={15} /> By topic
                          </button>
                        </div>
                        <label className="search-box">
                          <Search size={16} />
                          <input
                            aria-label="Search the queue"
                            placeholder="Find a student…"
                            value={search}
                            onChange={(e) => setSearch(e.target.value)}
                          />
                        </label>
                        <button className="text-button" onClick={toggleOpen}>
                          {room.open ? <Pause size={15} /> : <Play size={15} />}{" "}
                          {room.open ? "Pause queue" : "Open queue"}
                        </button>
                      </div>
                    </div>
                    <div className="topic-filters">
                      <button
                        className={filter === "all" ? "selected" : ""}
                        onClick={() => setFilter("all")}
                      >
                        All questions <span>{waiting.length}</span>
                      </button>
                      {room.topics.map((t) => (
                        <button
                          key={t.id}
                          className={filter === t.id ? "selected" : ""}
                          onClick={() => setFilter(t.id)}
                        >
                          <span className={`topic-dot ${t.color}`} />
                          {t.name}
                        </button>
                      ))}
                    </div>
                    <div className="queue-column-labels">
                      <span>STUDENT & QUESTION</span>
                      <span>
                        <ArrowDownUp size={12} /> ARRIVAL ORDER
                      </span>
                    </div>
                    <div className="queue-list">
                      {shown.length === 0 ? (
                        <div className="empty-state">
                          <Coffee size={30} />
                          <h3>
                            {waiting.length
                              ? "No matching questions"
                              : "A little breathing room."}
                          </h3>
                          <p>
                            {waiting.length
                              ? "Try another name or topic."
                              : "Share your room code to welcome the first student."}
                          </p>
                        </div>
                      ) : grouped ? (
                        room.topics.map((t) => {
                          const students = shown.filter(
                            (s) => s.topicId === t.id,
                          );
                          return students.length ? (
                            <div className="topic-group" key={t.id}>
                              <div className={`group-heading ${t.color}`}>
                                <strong>
                                  {t.name} <span>· {students.length}</span>
                                </strong>
                                <button
                                  title={`Call all ${waiting.filter((s) => s.topicId === t.id).length} waiting for ${t.name}`}
                                  onClick={() => callTopic(t.id)}
                                >
                                  Help group <ArrowRight size={14} />
                                </button>
                              </div>
                              {students.map((s) =>
                                studentCard(
                                  s,
                                  waiting.findIndex((w) => w.id === s.id),
                                ),
                              )}
                            </div>
                          ) : null;
                        })
                      ) : (
                        shown.map((s) =>
                          studentCard(
                            s,
                            waiting.findIndex((w) => w.id === s.id),
                          ),
                        )
                      )}
                    </div>
                    <div className="queue-footer">
                      <span>
                        <span className="status-dot" />{" "}
                        {room.open
                          ? "Ready for new questions"
                          : "New arrivals paused"}
                      </span>
                      <span>Every question has a place here.</span>
                    </div>
                  </section>
                  <aside className="right-column">
                    <section className="table-panel">
                      <div className="section-heading">
                        <h2>
                          At the table{" "}
                          <span className="count-badge peach">
                            {helping.length}
                          </span>
                        </h2>
                        {waiting.length > 0 && (
                          <button
                            className="button neutral small-button"
                            onClick={callNext}
                            disabled={pending}
                          >
                            Help next <ArrowRight size={14} />
                          </button>
                        )}
                      </div>
                      <p className="section-subtitle">
                        A little guidance goes a long way.
                      </p>
                      {helping.length ? (
                        helping.map((s) => (
                          <div className="helping-card" key={s.id}>
                            <div className="helping-person">
                              <div className="avatar character-badge sand">
                                <PixelAvatar
                                  avatar={s.avatar}
                                  label={`${s.name}’s character`}
                                />
                              </div>
                              <div>
                                <strong>{s.name}</strong>
                                <span>
                                  {
                                    room.topics.find((t) => t.id === s.topicId)
                                      ?.name
                                  }
                                </span>
                              </div>
                              <span className="helping-dot" />
                            </div>
                            <p>
                              {s.question ||
                                "Ready to work through a question."}
                            </p>
                            <button
                              className="button complete-button"
                              onClick={() => status(s.id, "done")}
                            >
                              <Check size={16} /> Mark as helped
                            </button>
                          </div>
                        ))
                      ) : (
                        <div className="table-empty">
                          <Coffee size={26} />
                          <p>
                            Your table is ready.
                            <br />
                            Invite the next student over.
                          </p>
                        </div>
                      )}
                    </section>
                    <section className="topics-panel">
                      <div className="section-heading">
                        <h2>What brings you in?</h2>
                        <button
                          aria-label="Edit help topics"
                          onClick={() => openSettings()}
                        >
                          <Settings2 size={17} />
                        </button>
                      </div>
                      <p className="section-subtitle">
                        Your room’s question topics.
                      </p>
                      <div className="topic-summary">
                        {room.topics.map((t, i) => (
                          <button
                            key={t.id}
                            onClick={() => {
                              setFilter(t.id);
                              setGrouped(true);
                            }}
                          >
                            <span className={`topic-icon ${t.color}`}>
                              {i % 3 === 0 ? (
                                <Sparkles size={15} />
                              ) : i % 3 === 1 ? (
                                <Code2 size={15} />
                              ) : (
                                <MessageCircle size={15} />
                              )}
                            </span>
                            <span>{t.name}</span>
                            <b>
                              {waiting.filter((s) => s.topicId === t.id).length}
                            </b>
                          </button>
                        ))}
                      </div>
                      <button
                        className="add-topic"
                        onClick={() => openSettings()}
                      >
                        <Plus size={15} /> Customize topics
                      </button>
                    </section>
                  </aside>
                </div>
              </main>
            ) : (
              <main className="student-page">
                <div className="eyebrow">PULL UP A CHAIR</div>
                <h1>
                  A good place to get unstuck<span>.</span>
                </h1>
                <p className="student-intro">
                  A question, a little help, and you’re on your way.
                </p>
                <div className="student-layout">
                  <div className="student-form-panel">
                    {joined && ticketLoading ? (
                      <div className="ticket" role="status">
                        <h2>Restoring your ticket…</h2>
                      </div>
                    ) : joined && ticketIssue ? (
                      <div className="ticket">
                        <h2>We could not restore this ticket</h2>
                        <p role="alert">{ticketIssue}</p>
                        <button
                          className="button neutral"
                          onClick={() => {
                            setJoined(null);
                            setStudentRoom(null);
                            setError("");
                          }}
                        >
                          Back to join
                        </button>
                      </div>
                    ) : currentStudent &&
                      joinedRoom &&
                      currentStudent.status !== "left" ? (
                      <div className="ticket">
                        <div className="ticket-character">
                          <PixelAvatar
                            avatar={currentStudent.avatar}
                            label="Your character"
                          />
                        </div>
                        <span className="eyebrow">{joinedRoom.course}</span>
                        <h2 aria-live="polite" aria-atomic="true">
                          {currentStudent.status === "done"
                            ? "You’re all set!"
                            : currentStudent.status === "helping"
                              ? "Your seat is ready!"
                              : "You’re in the queue."}
                        </h2>
                        <p>
                          {currentStudent.status === "done"
                            ? "Here’s to that lightbulb moment. Keep going."
                            : currentStudent.status === "helping"
                              ? "Your instructor has called you over. Come to the table."
                              : `Thanks, ${currentStudent.name.split(" ")[0]}. We’ll keep your place.`}
                        </p>
                        {currentStudent.status === "waiting" && (
                          <div className="ticket-position">
                            <strong>
                              #
                              {waitingStudents(joinedRoom).findIndex(
                                (s) => s.id === currentStudent.id,
                              ) + 1}
                            </strong>
                            <span>your place in line</span>
                          </div>
                        )}
                        <div className="ticket-topic">
                          {
                            joinedRoom.topics.find(
                              (t) => t.id === currentStudent.topicId,
                            )?.name
                          }
                        </div>
                        <button
                          className="button neutral"
                          disabled={
                            pending || currentStudent.status === "helping"
                          }
                          onClick={() => {
                            if (currentStudent.status === "done") {
                              setJoined(null);
                              setStudentRoom(null);
                              setError("");
                              return;
                            }
                            void runAction(async () => {
                              await controllers.queue.leave(
                                joinedRoom.code,
                                currentStudent.id,
                              );
                              setJoined(null);
                              setStudentRoom(null);
                              setToast(
                                "You left the queue. Your request was removed from the active line.",
                              );
                            });
                          }}
                        >
                          {currentStudent.status === "done" ? (
                            <ArrowLeft size={16} />
                          ) : (
                            <LogOut size={16} />
                          )}{" "}
                          {currentStudent.status === "done"
                            ? "Back to join"
                            : "Leave queue"}
                        </button>
                      </div>
                    ) : selectedStudentRoom ? (
                      <ValidatedForm
                        key={selectedStudentRoom.code}
                        onSubmit={(e) => {
                          e.preventDefault();
                          const data = new FormData(e.currentTarget);
                          void runAction(async () => {
                            const result = await controllers.queue.join(
                              selectedStudentRoom.code,
                              {
                                name: String(data.get("name") || ""),
                                topicId: String(data.get("topic") || ""),
                                question: String(data.get("question") || ""),
                                avatar: { ...avatar },
                              },
                            );
                            setJoined({
                              code: result.code,
                              id: result.ids[0],
                              studentId: await backend.ready,
                            });
                            requestAnimationFrame(() => window.scrollTo(0, 0));
                            setError("");
                          });
                        }}
                      >
                        <button
                          type="button"
                          className="text-button back-button"
                          onClick={() => {
                            setStudentRoom(null);
                            setError("");
                          }}
                        >
                          <ArrowLeft size={15} /> Change room
                        </button>
                        <span className="room-chip">
                          ROOM {selectedStudentRoom.code}
                        </span>
                        <h2>{selectedStudentRoom.course}</h2>
                        <label>
                          Your name
                          <FieldInput
                            name="name"
                            required
                            maxLength={60}
                            placeholder="What should we call you?"
                            autoComplete="name"
                          />
                        </label>
                        <FieldError name="name" />
                        <AvatarBuilder value={avatar} onChange={setAvatar} />
                        <fieldset>
                          <legend>What brings you in?</legend>
                          <div className="student-topic-options">
                            {selectedStudentRoom.topics.map((t) => (
                              <label key={t.id} className={t.color}>
                                <FieldInput
                                  type="radio"
                                  name="topic"
                                  value={t.id}
                                  required
                                />
                                <span>{t.name}</span>
                              </label>
                            ))}
                          </div>
                        </fieldset>
                        <FieldError name="topic" />
                        <label>
                          Your question
                          <FieldTextarea
                            name="question"
                            required
                            maxLength={300}
                            rows={3}
                            placeholder="Where are you getting stuck?"
                          />
                        </label>
                        <FieldError name="question" />
                        {error && (
                          <p role="alert" className="form-error">
                            {error}
                          </p>
                        )}
                        {!selectedStudentRoom.open && (
                          <p className="form-error">
                            This room is paused. Check back in a moment.
                          </p>
                        )}
                        <button
                          className="button primary full-button"
                          disabled={pending || !selectedStudentRoom.open}
                        >
                          Take a seat <ArrowRight size={17} />
                        </button>
                      </ValidatedForm>
                    ) : (
                      <ValidatedForm
                        onSubmit={(e) => {
                          e.preventDefault();
                          void runAction(async () => {
                            const found = await backend.lookup(joinCode);
                            setStudentRoom(found.code);
                            setError("");
                          });
                        }}
                      >
                        <span className="student-door">
                          <DoorOpen size={27} />
                        </span>
                        <h2>Come on in.</h2>
                        <p>Enter the code from your TA or instructor.</p>
                        <label>
                          Room code
                          <FieldInput
                            name="roomCode"
                            className="code-input"
                            placeholder="ABC123"
                            value={joinCode}
                            onChange={(e) =>
                              setJoinCode(e.target.value.trim().toUpperCase())
                            }
                            required

                            autoCapitalize="characters"
                            autoComplete="off"
                          />
                        </label>
                        <FieldError name="roomCode" />
                        {error && (
                          <p role="alert" className="form-error">
                            {error}
                          </p>
                        )}
                        <button className="button primary full-button">
                          Find my room <ArrowRight size={17} />
                        </button>
                        {ownedCodes.includes(room.code) && (
                          <button
                            type="button"
                            className="try-demo"
                            onClick={() => setJoinCode(room.code)}
                          >
                            Trying it out? Use <b>{room.code}</b>
                          </button>
                        )}
                      </ValidatedForm>
                    )}
                  </div>
                  <div className="student-welcome">
                    <Classroom />
                    <h2>No question too small.</h2>
                    <p>
                      Pick a topic. Keep your place.
                      <br />
                      We’ll figure out the rest together.
                    </p>
                    <div className="local-notice">
                      <span className="status-dot" /> Your room updates live.
                      <br />
                      Your question is shared with your host, not other
                      students.
                    </div>
                  </div>
                </div>
              </main>
            )}
          </div>
        </>
      )}
      {toast && (
        <div className="toast" role="status">
          <Check size={17} />
          {toast}
          <button
            aria-label="Dismiss notification"
            onClick={() => setToast("")}
          >
            <X size={16} />
          </button>
        </div>
      )}
      <dialog
        aria-labelledby="room-dialog-title"
        ref={dialogRef}
        onCancel={() => setModal(null)}
        onClick={(e) => {
          if (e.target === e.currentTarget) setModal(null);
        }}
      >
        <button
          className="close-dialog"
          onClick={() => setModal(null)}
          aria-label="Close dialog"
        >
          <X size={20} />
        </button>
        {modal === "room" && (
          <ValidatedForm
            onSubmit={(e) => {
              e.preventDefault();
              const data = new FormData(e.currentTarget);
              void runAction(async () => {
                const result = await controllers.rooms.create({
                  course: String(data.get("course") || ""),
                  title: String(data.get("title") || ""),
                });
                setActiveCode(result.code);
                setFilter("all");
                setSearch("");
                setView("instructor");
                setModal(null);
                setToast("Your room is ready. Share the code to get started.");
              });
            }}
          >
            <span className="eyebrow">MAKE SOME ROOM</span>
            <h2 id="room-dialog-title">A new place for questions.</h2>
            <p>Set up your office hours. We’ll handle the line.</p>
            <label>
              Course or room name
              <FieldInput
                name="course"
                required
                maxLength={60}
                placeholder="CS 241 · Office hours"
              />
            </label>
            <FieldError name="course" />
            <label>
              A welcome for your students
              <FieldInput
                name="title"
                required
                maxLength={75}
                defaultValue="Let’s figure it out, together."
              />
            </label>
            <FieldError name="title" />
            {error && (
              <p role="alert" className="form-error">
                {error}
              </p>
            )}
            <button
              className="button primary full-button"
              disabled={pending || loading || !connected}
            >
              Create room <Plus size={16} />
            </button>
          </ValidatedForm>
        )}
        {modal === "settings" && (
          <DeleteRoom
            key={room.code}
            room={room}
            pending={pending}
            onDelete={() => {
              void runAction(async () => {
                await controllers.rooms.delete(room.code);
                setModal(null);
                setToast("Room deleted.");
              });
            }}
          >
            <SettingsForm
              room={room}
              onSave={(next) => {
                void runAction(async () => {
                  await controllers.rooms.save(
                    room.code,
                    next,
                    next.topics,
                    next.settingsVersion,
                  );
                  setModal(null);
                  setToast("Room settings saved.");
                  setFilter("all");
                });
              }}
              error={error}
              pending={pending}
            />
          </DeleteRoom>
        )}
        {modal === "about" && (
          <div className="about">
            <PixelPlant small />
            <span className="eyebrow">A LITTLE HELP</span>
            <h2 id="room-dialog-title">Everyone gets a seat.</h2>
            <p>
              Create a room and share its six-character code. Students join,
              choose a topic, and keep their place in line.
            </p>
            <p>
              Use <b>By topic</b> to bring similar questions together.{" "}
              <b>Help</b> calls a student to your table; <b>Mark as helped</b>{" "}
              finishes their visit.
            </p>
            <div className="about-note">
              <strong>A shared office-hours queue.</strong>
              <p>
                Students join the same room from their own browsers. Your
                anonymous browser identity keeps access to your rooms and
                ticket. Clearing browser data removes that identity; keep this
                browser for your session.
              </p>
            </div>
            <button
              className="button primary full-button"
              onClick={() => setModal(null)}
            >
              Got it <Check size={16} />
            </button>
          </div>
        )}
      </dialog>
    </div>
  );
}
function DeleteRoom({
  room,
  pending,
  onDelete,
  children,
}: {
  room: Room;
  pending: boolean;
  onDelete: () => void;
  children: React.ReactNode;
}) {
  const [confirming, setConfirming] = useState(false);
  const active = room.students.filter(isActive).length;
  return (
    <>
      {children}
      <div className="delete-room">
        {confirming ? (
          <>
            <p role="alert">
              Delete <b>{room.course}</b> ({room.code})? This permanently
              removes the room, its queue and its history. Students still in the
              queue: {active}. This cannot be undone.
            </p>
            <button
              type="button"
              className="button neutral"
              autoFocus
              onClick={() => setConfirming(false)}
            >
              Keep room
            </button>
            <button
              type="button"
              className="button danger"
              disabled={pending}
              onClick={onDelete}
            >
              Delete permanently
            </button>
          </>
        ) : (
          <button
            type="button"
            className="text-button danger-text"
            onClick={() => setConfirming(true)}
          >
            Delete room
          </button>
        )}
      </div>
    </>
  );
}
function SettingsForm({
  room,
  onSave,
  error,
  pending,
}: {
  room: Room;
  onSave: (room: Room) => void;
  error: string;
  pending: boolean;
}) {
  const [topics, setTopics] = useState(room.topics.map((t) => ({ ...t })));
  const [topicName, setTopicName] = useState("");
  const [settingsVersion] = useState(room.settingsVersion || 0);
  const topicError =
    topicName && !topicName.trim()
      ? "Enter a topic name."
      : topicName &&
          topics.some(
            (t) => t.name.toLowerCase() === topicName.trim().toLowerCase(),
          )
        ? "A topic with this name already exists."
        : topicName && topics.length >= 8
          ? "This room already has eight topics."
          : "";
  return (
    <ValidatedForm
      onSubmit={(e) => {
        e.preventDefault();
        const data = new FormData(e.currentTarget);
        const course = String(data.get("course")).trim();
        const title = String(data.get("title")).trim();
        onSave({ ...room, course, title, topics, settingsVersion });
      }}
    >
      <span className="eyebrow">MAKE IT YOURS</span>
      <h2 id="room-dialog-title">Room settings</h2>
      <label>
        Course or room name
        <FieldInput
          name="course"
          required
          maxLength={60}
          defaultValue={room.course}
        />
      </label>
      <FieldError name="course" />
      <label>
        Welcome message
        <FieldInput
          name="title"
          required
          maxLength={75}
          defaultValue={room.title}
        />
      </label>
      <FieldError name="title" />
      <label>Help topics</label>
      <div className="editable-topics">
        {topics.map((t) => {
          const used = room.students.some(
            (s) => s.topicId === t.id && isActive(s),
          );
          return (
            <div key={t.id}>
              <span className={`tag ${t.color}`}>{t.name}</span>
              <button
                type="button"
                disabled={used || topics.length === 1}
                title={
                  used ? "This topic has students in the queue" : "Remove topic"
                }
                aria-label={`Remove ${t.name}`}
                onClick={() => setTopics(topics.filter((x) => x.id !== t.id))}
              >
                <X size={16} />
              </button>
            </div>
          );
        })}
      </div>
      <div className="topic-input">
        <input
          aria-invalid={Boolean(topicError)}
          aria-describedby={topicError ? "new-topic-error" : undefined}
          aria-label="New topic name"
          value={topicName}
          maxLength={30}
          placeholder="Add a topic…"
          onChange={(e) => setTopicName(e.target.value)}
        />
        <button
          type="button"
          className="button neutral"
          disabled={
            !topicName.trim() ||
            topics.length >= 8 ||
            topics.some(
              (t) => t.name.toLowerCase() === topicName.trim().toLowerCase(),
            )
          }
          onClick={() => {
            setTopics([
              ...topics,
              {
                id: crypto.randomUUID(),
                name: topicName.trim(),
                color: COLORS[topics.length % 4],
              },
            ]);
            setTopicName("");
          }}
        >
          <Plus size={16} /> Add
        </button>
      </div>
      {topicError && (
        <p className="form-error" role="alert" id="new-topic-error">
          {topicError}
        </p>
      )}
      <p className="form-hint">
        Up to 8 topics. Topics with waiting students stay available.
      </p>
      {error && (
        <p role="alert" className="form-error">
          {error}
        </p>
      )}
      <button className="button primary full-button" disabled={pending}>
        Save changes <Check size={16} />
      </button>
    </ValidatedForm>
  );
}

const root = createRoot(document.getElementById("root")!);
try {
  const backend = createFirebaseBackend(readBackendConfig(import.meta.env));
  root.render(
    <React.StrictMode>
      <App backend={backend} />
    </React.StrictMode>,
  );
} catch (reason) {
  root.render(
    <main className="setup-error">
      <h1>Could not connect to office hours</h1>
      <p role="alert">
        {reason instanceof Error
          ? reason.message
          : "Check the application configuration."}
      </p>
    </main>,
  );
}
