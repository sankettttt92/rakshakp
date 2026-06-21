/**
 * lib/api.js
 * Single source of truth for all backend calls and the shared Socket.IO instance.
 */
import { io } from "socket.io-client";

export const API_BASE = import.meta.env.VITE_API_BASE || "http://localhost:8000";

export const socket = io(API_BASE, {
  autoConnect: true,
  transports: ["websocket", "polling"],
});

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { "Content-Type": "application/json" },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text().catch(() => "");
    throw new Error(`${res.status} ${res.statusText} — ${text}`);
  }
  return res.json();
}

export const api = {
  // ── Incidents ────────────────────────────────────────────────────────────
  // GET /incidents/active — matches FastAPI router
  getIncidents: () => request("/incidents/active"),

  // PATCH /incidents/{id}/status
  updateIncidentStatus: (id, status) =>
    request(`/incidents/${id}/status`, {
      method: "PATCH",
      body: JSON.stringify({ status }),
    }),

  // ── Stubs — these backend routes don't exist yet.
  // Returns empty data so App.jsx doesn't crash while calling them.
  // Wire up real endpoints later and remove the stubs.
  getStats: () => Promise.resolve({}),
  getTeams: () => Promise.resolve([]),
  getActivity: () => Promise.resolve([]),
};