import { create } from "zustand";
import { io, Socket } from "socket.io-client";
import { SOCKET_BASE_URL } from "@/lib/utils/url";

interface SocketState {
  socket: Socket | null;
  /** The login the socket belongs to. */
  token: string | null;
  /** Safe to call from any page: one login shares one socket. Only the app shell disconnects. */
  connect: (token: string) => void;
  disconnect: () => void;
}

export const useSocketStore = create<SocketState>((set, get) => ({
  socket: null,
  token: null,
  connect: (token: string) => {
    const current = get();
    if (current.socket && current.token === token) return;
    current.socket?.disconnect();
    const socket = io(SOCKET_BASE_URL, {
      auth: { token },
      // Keep polling available when the WebSocket upgrade is blocked.
      transports: ["polling", "websocket"],
      tryAllTransports: true,
      withCredentials: false,
    });
    set({ socket, token });
  },
  disconnect: () => {
    const s = get().socket;
    if (s) {
      s.disconnect();
      set({ socket: null, token: null });
    }
  },
}));
