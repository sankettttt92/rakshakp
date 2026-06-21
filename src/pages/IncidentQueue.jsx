import { useMemo, useState } from "react";
import { Search } from "lucide-react";

const TABS = ["ALL", "CRITICAL", "HIGH", "MEDIUM", "LOW"];

const PRIORITY_TONE = { CRITICAL: "red", HIGH: "orange", MEDIUM: "blue", LOW: "muted" };
const STATUS_TONE = {
  SOS_SENT: "red", VALIDATED: "orange", VERIFIED: "green",
  ASSIGNED: "blue", RESCUED: "green", REJECTED: "muted",
};

function timeOf(iso) {
  try { return new Date(iso).toLocaleTimeString([], { hour: "2-digit", minute: "2-digit", second: "2-digit" }); }
  catch { return ""; }
}

export default function IncidentQueue({ incidents }) {
  const [tab, setTab] = useState("ALL");
  const [query, setQuery] = useState("");
  const [selected, setSelected] = useState(null);

  const filtered = useMemo(() => {
    return incidents
      .filter((i) => i.status !== "REJECTED")
      .filter((i) => tab === "ALL" || i.priority === tab)
      .filter((i) => {
        if (!query.trim()) return true;
        const q = query.toLowerCase();
        return i.id.toLowerCase().includes(q) || i.victim_name.toLowerCase().includes(q) || i.location_text.toLowerCase().includes(q);
      });
  }, [incidents, tab, query]);

  return (
    <div className="page">
      <div className="page-heading">
        <div>
          <h1>Incident Queue</h1>
          <p>All active and recently closed incidents · prioritized by validation risk score</p>
        </div>
        <div className="search-box">
          <Search size={15} />
          <input
            placeholder="Search ID, victim, location…"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
        </div>
      </div>

      <div className="tabs">
        {TABS.map((t) => (
          <button key={t} className={"tab" + (tab === t ? " tab--active" : "")} onClick={() => setTab(t)}>
            {t}
          </button>
        ))}
        <span className="tab-count mono">{filtered.length} results</span>
      </div>

      <div className="table-card">
        <table className="data-table">
          <thead>
            <tr>
              <th>ID</th><th>VICTIM</th><th>PHONE</th><th>LOCATION</th>
              <th>PRIORITY</th><th>TRUST</th><th>RISK</th><th>PEOPLE</th>
              <th>MEDICAL</th><th>STATUS</th><th>WHEN</th>
            </tr>
          </thead>
          <tbody>
            {filtered.map((inc) => (
              <tr key={inc.id} onClick={() => setSelected(inc)} className="data-row">
                <td className="mono link-cell">{inc.id}</td>
                <td>{inc.victim_name}</td>
                <td className="mono">{inc.phone}</td>
                <td>{inc.location_text}</td>
                <td><span className={`pill pill--${PRIORITY_TONE[inc.priority]}`}>{inc.priority}</span></td>
                <td className="mono">{inc.trust_score?.toFixed(1)}</td>
                <td className="mono">{inc.risk_score?.toFixed(1)}</td>
                <td>{inc.people_count}</td>
                <td>{inc.medical_needed ? <span className="pill pill--red">YES</span> : "—"}</td>
                <td><span className={`pill pill--${STATUS_TONE[inc.status]}`}>{inc.status.replace("_", " ")}</span></td>
                <td className="mono">{timeOf(inc.created_at)}</td>
              </tr>
            ))}
            {filtered.length === 0 && (
              <tr><td colSpan={11} className="empty-row">No incidents match this filter.</td></tr>
            )}
          </tbody>
        </table>
      </div>

      {selected && (
        <div className="drawer-backdrop" onClick={() => setSelected(null)}>
          <div className="drawer" onClick={(e) => e.stopPropagation()}>
            <div className="drawer-header">
              <span className="mono">{selected.id}</span>
              <button onClick={() => setSelected(null)} className="drawer-close">✕</button>
            </div>
            <h2>{selected.victim_name}</h2>
            <p className="text-secondary">{selected.location_text} · {selected.phone}</p>
            <div className="drawer-scores">
              <div><span className="text-secondary">Trust score</span><div className="mono drawer-score">{selected.trust_score?.toFixed(1)}</div></div>
              <div><span className="text-secondary">Risk score</span><div className="mono drawer-score">{selected.risk_score?.toFixed(1)}</div></div>
            </div>
            <h3>Validation notes</h3>
            <ul className="validation-notes">
              {selected.validation_notes?.map((note, idx) => <li key={idx}>{note}</li>)}
            </ul>
            {selected.description && (
              <>
                <h3>Report description</h3>
                <p>{selected.description}</p>
              </>
            )}
          </div>
        </div>
      )}
    </div>
  );
}