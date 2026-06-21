import { MapContainer, TileLayer, CircleMarker, Tooltip } from "react-leaflet";
import "leaflet/dist/leaflet.css";

const DELHI_CENTER = [28.6139, 77.2090];

const SEVERITY_COLOR = {
  CRITICAL: "#D93A3A",
  HIGH: "#C9740B",
  MODERATE: "#2A5BE0",
  LOW: "#9AA1AC",
};

function hasValidCoords(obj) {
  return (
    typeof obj.latitude === "number" &&
    typeof obj.longitude === "number" &&
    !Number.isNaN(obj.latitude) &&
    !Number.isNaN(obj.longitude)
  );
}

export default function IncidentMap({ incidents, teams }) {
  const plottableIncidents = incidents.filter(hasValidCoords);
  const plottableTeams = teams.filter(hasValidCoords);

  return (
    <div className="map-card">
      <div className="map-card-header">
        <span>LIVE INCIDENT MAP · DELHI NCR</span>
        <span className="map-marker-count mono">{plottableIncidents.length} markers</span>
      </div>
      <div className="map-wrap">
        <MapContainer
          center={DELHI_CENTER}
          zoom={11}
          scrollWheelZoom={false}
          style={{ height: "100%", width: "100%" }}
        >
          <TileLayer
            attribution='&copy; OpenStreetMap contributors'
            url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
          />
          {plottableIncidents.map((inc) => (
            <CircleMarker
              key={inc.id}
              center={[inc.latitude, inc.longitude]}
              radius={8}
              pathOptions={{
                color: "#fff",
                weight: 2,
                fillColor: SEVERITY_COLOR[inc.severity] || "#9AA1AC",
                fillOpacity: 1,
              }}
            >
              <Tooltip>
                {String(inc.id).slice(0, 8).toUpperCase()} · {inc.user_id} · {inc.severity}
              </Tooltip>
            </CircleMarker>
          ))}
          {plottableTeams.map((team) => (
            <CircleMarker
              key={team.id}
              center={[team.latitude, team.longitude]}
              radius={7}
              pathOptions={{
                color: "#fff",
                weight: 2,
                fillColor: team.status === "AVAILABLE" ? "#2A5BE0" : "#1A8754",
                fillOpacity: 1,
              }}
            >
              <Tooltip>{team.name} · {team.status}</Tooltip>
            </CircleMarker>
          ))}
        </MapContainer>

        <div className="map-legend">
          <div><span className="dot" style={{ background: SEVERITY_COLOR.CRITICAL }} /> Critical Incident</div>
          <div><span className="dot" style={{ background: SEVERITY_COLOR.HIGH }} /> High</div>
          <div><span className="dot" style={{ background: "#2A5BE0" }} /> Rescue Team</div>
          <div><span className="dot" style={{ background: "#1A8754" }} /> Medical Unit</div>
        </div>
      </div>
    </div>
  );
}