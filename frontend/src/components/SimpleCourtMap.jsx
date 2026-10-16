import { useState, useEffect, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { pickleballCourtService } from "../services/pickleballCourtService";

const DEFAULT_CENTER = [39.8283, -98.5795];
const DEFAULT_ZOOM = 4;

const courtIcon = (isSelected = false) => new L.DivIcon({
  className: "",
  html: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="38" viewBox="0 0 32 38">
    <defs>
      <filter id="shadow" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1" stdDeviation="2" flood-color="#000" flood-opacity="0.25"/>
      </filter>
    </defs>
    <g filter="url(#shadow)">
      <path d="M16 2 C8.3 2 2 8.3 2 16 C2 22.5 8 28 16 36 C24 28 30 22.5 30 16 C30 8.3 23.7 2 16 2 Z" 
            fill="${isSelected ? '#1e3a5f' : '#84cc16'}" 
            stroke="${isSelected ? '#0d1b2e' : '#3f6212'}" 
            stroke-width="1.5"/>
      <circle cx="16" cy="16" r="6" fill="none" stroke="white" stroke-width="1.5" opacity="0.7"/>
      <line x1="16" y1="10" x2="16" y2="22" stroke="white" stroke-width="1.5" opacity="0.7"/>
      <line x1="10" y1="16" x2="22" y2="16" stroke="white" stroke-width="1.5" opacity="0.7"/>
    </g>
  </svg>`,
  iconSize: [32, 38], iconAnchor: [16, 38], popupAnchor: [0, -36],
});

const userIcon = new L.DivIcon({
  className: "",
  html: `<div style="width:16px;height:16px;border-radius:50%;background:#3b82f6;border:3px solid #fff;box-shadow:0 0 0 2px #3b82f6,0 2px 6px rgba(0,0,0,0.4)"></div>`,
  iconSize: [16, 16], iconAnchor: [8, 8], popupAnchor: [0, -12],
});

function MapController({ userLocation, courts }) {
  const map = useMap();

  useEffect(() => {
    if (userLocation) {
      map.setView(userLocation, 13);
    } else if (courts.length > 0) {
      const points = courts
        .filter(c => c.latitude && c.longitude)
        .map(c => [parseFloat(c.latitude), parseFloat(c.longitude)]);
      if (points.length > 0) {
        const bounds = L.latLngBounds(points);
        if (bounds.isValid()) map.fitBounds(bounds, { padding: [50, 50] });
      }
    }
  }, [userLocation, courts, map]);

  return null;
}

export function CourtMapWrapper({ initialLat, initialLng, onCourtSelect, userLocation }) {
  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selectedCourt, setSelectedCourt] = useState(null);

  const center = userLocation
    ? userLocation
    : initialLat && initialLng
    ? [initialLat, initialLng]
    : DEFAULT_CENTER;

  const zoom = initialLat && initialLng ? 13 : DEFAULT_ZOOM;

  const loadCourts = useCallback(async () => {
    try {
      const result = await pickleballCourtService.list({ status: "active", limit: 200 });
      setCourts(result.courts || result.data?.courts || []);
    } catch (err) {
      console.error("Failed to load courts:", err);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { loadCourts(); }, [loadCourts]);

  return (
    <div className="simple-court-map" style={{ position: "relative" }}>
      {loading && (
        <div style={{ position: "absolute", top: 10, left: "50%", transform: "translateX(-50%)", zIndex: 1000, background: "white", padding: "6px 14px", borderRadius: 6, boxShadow: "0 2px 6px rgba(0,0,0,0.2)", fontSize: 13 }}>
          Loading courts...
        </div>
      )}
      <MapContainer
        center={center}
        zoom={zoom}
        style={{ width: "100%", height: "100%", minHeight: "600px" }}
        scrollWheelZoom={true}
        zoomControl={true}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />
        <MapController userLocation={userLocation} courts={courts} />
        {userLocation && (
          <Marker position={userLocation} icon={userIcon} zIndexOffset={1000}>
            <Popup><strong>Your Location</strong></Popup>
          </Marker>
        )}
        {courts.map((court) =>
          court.latitude && court.longitude ? (
            <Marker
              key={court.id}
              position={[parseFloat(court.latitude), parseFloat(court.longitude)]}
              icon={courtIcon(court.id === selectedCourt)}
              eventHandlers={{ click: () => setSelectedCourt(court.id) }}
            >
              <Popup onClose={() => setSelectedCourt(null)}>
                <div className="court-popup">
                  <h4 className="popup-title">{court.name}</h4>
                  <p className="popup-address">
                    <i className="bi bi-geo-alt" /> {[court.address, court.city, court.state].filter(Boolean).join(", ")}
                  </p>
                  <p className="popup-details">
                    {court.surface_type && <span>{court.surface_type}</span>}
                    {court.lighting && <span> · Lights</span>}
                    {court.indoor && <span> · Indoor</span>}
                  </p>
                  <button className="popup-btn" onClick={() => window.open(`https://www.google.com/maps/search/${encodeURIComponent(court.name)}/@${parseFloat(court.latitude)},${parseFloat(court.longitude)},17z`, "_blank")}>Check on Google Maps</button>
                </div>
              </Popup>
            </Marker>
          ) : null
        )}
      </MapContainer>
    </div>
  );
}
