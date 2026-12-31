import { create } from "zustand";

export type Message = {
  id: string;
  content: string;
  /** Your own id, or "stranger". */
  senderId: string;
  createdAt: string;
};

type MatchState = {
  finding: boolean;
  sessionId: string | null;
  messages: Message[];
  /** Messages from the stranger that arrived while the chat was off screen. */
  unread: number;
  /** The chat page is open. */
  viewing: boolean;
  setViewing: (viewing: boolean) => void;
  matchMode: "normal" | "opposite";
  startFinding: (mode: "normal" | "opposite") => void;
  setFound: (sessionId: string) => void;
  addMessage: (message: Message, mine: boolean) => void;
  /** The session this browser ended last: a late reply must not reopen it. */
  closed: string | null;
  /** Take the server's copy after a reconnect or a reload. */
  resume: (sessionId: string, messages: Message[], myId: string | undefined) => void;
  endSession: () => void;
};

export const useMatchStore = create<MatchState>((set) => ({
  finding: false,
  sessionId: null,
  messages: [],
  unread: 0,
  viewing: false,
  setViewing: (viewing) => set(viewing ? { viewing, unread: 0 } : { viewing }),
  matchMode: "normal",
  startFinding: (mode) => set({ finding: true, sessionId: null, messages: [], unread: 0, matchMode: mode }),
  setFound: (sessionId) => set({ finding: false, sessionId, messages: [], unread: 0 }),
  addMessage: (message, mine) => set((state) => {
    // Check if message already exists to avoid duplicates
    const exists = state.messages.some((m) => m.id === message.id);
    if (exists) return state;
    return {
      messages: [...state.messages, message],
      unread: mine || state.viewing ? state.unread : state.unread + 1,
    };
  }),
  closed: null,
  resume: (sessionId, stored, myId) => set((state) => {
    const same = state.sessionId === sessionId;
    const known = new Set(same ? state.messages.map((m) => m.id) : []);
    // After a reload nothing says what was read, so count what came since your last message.
    const lastMine = stored.findLastIndex((m) => m.senderId === myId);
    const missed = stored.filter((m, index) => m.senderId !== myId && (same ? !known.has(m.id) : index > lastMine));
    const all = new Map([...(same ? state.messages : []), ...stored].map((m) => [m.id, m]));
    return {
      finding: false,
      sessionId,
      messages: [...all.values()].sort((a, b) => a.createdAt.localeCompare(b.createdAt)),
      unread: state.viewing ? 0 : (same ? state.unread : 0) + missed.length,
    };
  }),
  endSession: () => set((state) => ({ finding: false, sessionId: null, messages: [], unread: 0, closed: state.sessionId ?? state.closed })),
}));
