/**
 * CommandDashboard.jsx
 * Main ops dashboard. Loads incidents from Postgres on mount, then stays
 * live via Socket.IO — new SOS calls pushed from the backend appear instantly
 * without polling.
 */
import { useEffect, useState, useMemo, useCallback } from "react";
import { AlertTriangle, Flame, Users, CheckCircle2, Boxes, Clock } from "lucide-react";
import StatCard from "../components/StatCard";
import IncidentMap from "../components/IncidentMap";
import ActiveMissionsPanel from "../components/ActiveMissionPanel";
import { api, socket } from "../lib/api";

export default function CommandDashboard({ teams = [] }) {
  const [incidents, setIncidents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [connected, setConnected] = useState(false);

  // ── Initial load from Postgres ──────────────────────────────────────────
  const fetchIncidents = useCallback(async () => {
    try {
      const data = await api.getIncidents();
      setIncidents(data);
      setError(null);
    } catch (err) {
      console.error("Failed to fetch incidents:", err);
      setError("Could not reach the server. Is the backend running?");
    } finally {
      setLoading(false);
    }
  }, []);

  // ── Socket.IO real-time updates ─────────────────────────────────────────
  useEffect(() => {
    fetchIncidents();

    // incident:new — emitted by socket_manager.emit_incident() after every
    // validated SOS. Upsert so re-emits don't duplicate rows.
    const onIncident = (incident) => {
      setIncidents((prev) => {
        const exists = prev.some((i) => i.id === incident.id);
        const next = exists
          ? prev.map((i) => (i.id === incident.id ? incident : i))
          : [incident, ...prev];
        return next.sort((a, b) => b.priority - a.priority);
      });
    };

    const onConnect = () => setConnected(true);
    const onDisconnect = () => setConnected(false);
    const onConnectError = (err) => {
      console.warn("Socket connection failed, falling back to polling:", err.message);
      setConnected(false);
    };

    socket.on("incident:new", onIncident);
    socket.on("connect", onConnect);
    socket.on("disconnect", onDisconnect);
    socket.on("connect_error", onConnectError);

    // Fallback poll every 30s in case the socket drops.
    const pollId = setInterval(fetchIncidents, 30000);

    return () => {
      socket.off("incident:new", onIncident);
      socket.off("connect", onConnect);
      socket.off("disconnect", onDisconnect);
      socket.off("connect_error", onConnectError);
      clearInterval(pollId);
    };
  }, [fetchIncidents]);

  // ── Derived stats ───────────────────────────────────────────────────────
  const stats = useMemo(() => {
    const critical = incidents.filter((i) => i.severity === "CRITICAL").length;
    const resolvedToday = incidents.filter((i) => {
      if (i.status !== "RESOLVED") return false;
      const updated = new Date(i.updated_at);
      return updated.toDateString() === new Date().toDateString();
    }).length;

    return {
      active_incidents: incidents.length,
      critical_incidents: critical,
      teams_deployed: teams.filter((t) => t.status === "deployed").length,
      teams_total: teams.length,
      rescued_today: resolvedToday,
    };
  }, [incidents, teams]);

  // ── Render ──────────────────────────────────────────────────────────────
  if (loading) {
    return <div className="page"><p>Loading incidents…</p></div>;
  }

  return (
    <div className="page">
      {/* Connection status pill */}
      <div className="dashboard-topbar">
        <span className={`socket-pill ${connected ? "socket-pill--live" : "socket-pill--offline"}`}>
          {connected ? "● LIVE" : "○ Reconnecting…"}
        </span>
      </div>

      {error && (
        <div className="banner-error">
          {error} <button onClick={fetchIncidents}>Retry</button>
        </div>
      )}

      <div className="stat-grid">
        <StatCard
          icon={AlertTriangle}
          label="ACTIVE INCIDENTS"
          value={stats.active_incidents ?? "—"}
          sub="Live across all zones"
          tone="neutral"
        />
        <StatCard
          icon={Flame}
          label="CRITICAL"
          value={stats.critical_incidents ?? "—"}
          sub="Tier-1 priority"
          tone="red"
        />
        <StatCard
          icon={Users}
          label="TEAMS ACTIVE"
          value={`${stats.teams_deployed ?? 0} / ${stats.teams_total ?? 0}`}
          sub="Deployed / total"
          tone="blue"
        />
        <StatCard
          icon={CheckCircle2}
          label="RESCUED TODAY"
          value={stats.rescued_today ?? "—"}
          sub="Closed missions"
          tone="green"
        />
        <StatCard
          icon={Boxes}
          label="AVAILABLE RESOURCES"
          value="—"
          sub="Boats, medics, shelters"
          tone="neutral"
        />
        <StatCard
          icon={Clock}
          label="AVG RESPONSE"
          value="—"
          sub="Last 24 hours"
          tone="blue"
        />
      </div>

      <div className="dashboard-main-grid">
        <IncidentMap incidents={incidents} teams={teams} />
        <ActiveMissionsPanel incidents={incidents} />
      </div>
    </div>
  );
}