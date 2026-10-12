import { useEffect, useRef, useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup, Circle, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { fetchCourts, reverseGeocode, getGoogleMapsUrl } from "../services/overpassService";

const DEFAULT_CENTER = [37.7749, -122.4194];
const DEFAULT_ZOOM = 13;

const customIcon = (color) => new L.Icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-${color}.png`,
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

const sportIcons = {
  tennis: customIcon("green"),
  basketball: customIcon("orange"),
  pickleball: customIcon("green"),
  "multi-sport": customIcon("blue"),
  badminton: customIcon("violet"),
  volleyball: customIcon("red"),
  futsal: customIcon("gold"),
};

function FitBounds({ courts, mapRef }) {
  const map = useMapEvents({ moveend: () => {} });
  useEffect(() => {
    if (courts.length > 0 && mapRef.current?.leafletElement) {
      const bounds = L.latLngBounds(
        courts
          .filter(c => c.center)
          .map(c => c.center)
      );
      if (bounds.isValid()) {
        mapRef.current.leafletElement.fitBounds(bounds, { padding: [50, 50] });
      }
    }
  }, [courts, mapRef]);
  return null;
}

function SatelliteOverlay({ court, map }) {
  const overlayRef = useRef(null);
  useEffect(() => {
    if (!court || !map) return;
    const { center, noiseRadius } = court;
    const radiusM = noiseRadius * 0.3048;
    const bounds = L.latLngBounds(
      [center[0] - radiusM / 111320, center[1] - radiusM / (111320 * Math.cos(center[0] * Math.PI / 180))],
      [center[0] + radiusM / 111320, center[1] + radiusM / (111320 * Math.cos(center[0] * Math.PI / 180))]
    );
    overlayRef.current = L.imageOverlay(
      `https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}`,
      bounds,
      { opacity: 0.7, interactive: false }
    ).addTo(map);
    return () => { if (overlayRef.current) map.removeLayer(overlayRef.current); };
  }, [court, map]);
  return null;
}

export function OSMCourtMap({
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  searchRadius = 5,
  noiseRadius = 400,
  minCourtSize = 0,
  onCourtsLoaded,
  onCourtClick,
}) {
  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [addresses, setAddresses] = useState({});
  const [map, setMap] = useState(null);
  const mapRef = useRef(null);
  const [error, setError] = useState(null);

  const loadCourts = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await fetchCourts(center[0], center[1], searchRadius);
      const filtered = data.filter(c => c.areaSqFt >= minCourtSize);
      setCourts(filtered);
      onCourtsLoaded?.(filtered);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [center, searchRadius, minCourtSize, onCourtsLoaded]);

  useEffect(() => { loadCourts(); }, [loadCourts]);

  const handleCourtClick = async (court) => {
    setSelectedCourt(court);
    onCourtClick?.(court);
    if (!addresses[court.id]) {
      const addr = await reverseGeocode(court.center[0], court.center[1]);
      setAddresses(prev => ({ ...prev, [court.id]: addr }));
    }
  };

  const handlePopupClose = () => setSelectedCourt(null);

  if (loading) {
    return (
      <div className="map-loading">
        <div className="spinner" />
        <p>Loading courts from OpenStreetMap...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="map-error">
        <i className="bi bi-exclamation-triangle" />
        <p>Failed to load courts: {error}</p>
        <button onClick={loadCourts} className="btn btn-primary">Retry</button>
      </div>
    );
  }

  return (
    <MapContainer
      ref={mapRef}
      center={center}
      zoom={zoom}
      style={{ width: "100%", height: "100%", minHeight: "500px" }}
      scrollWheelZoom={true}
      zoomControl={true}
      whenCreated={setMap}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <TileLayer
        url="https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}"
        attribution="Tiles &copy; Esri"
        maxZoom={19}
        opacity={0.3}
      />
      <FitBounds courts={courts} mapRef={mapRef} />

      {courts.map((court) => {
        const sportInfo = court.sportInfo;
        const icon = sportIcons[court.sport] || customIcon("blue");
        const isSelected = selectedCourt?.id === court.id;
        const radiusM = noiseRadius * 0.3048;

        return (
          <>
            <Circle
              key={`circle-${court.id}`}
              center={court.center}
              radius={radiusM}
              color={sportInfo.color}
              fillColor={sportInfo.color}
              fillOpacity={0.1}
              weight={1}
              dashArray="5, 10"
            />
            <Marker
              key={`marker-${court.id}`}
              position={court.center}
              icon={icon}
              onClick={() => handleCourtClick(court)}
            >
              {isSelected && (
                <Popup
                  autoClose={false}
                  closeOnClick={false}
                  onClose={handlePopupClose}
                >
                  <div className="court-popup">
                    <h4 className="popup-title">{court.name}</h4>
                    <span className="popup-sport" style={{ background: sportInfo.color }}>
                      {sportInfo.label}
                    </span>
                    <p className="popup-address">
                      <i className="bi bi-geo-alt" /> {addresses[court.id] || "Loading address..."}
                    </p>
                    <p className="popup-area">
                      <i className="bi bi-rulers" /> {court.areaSqFt.toLocaleString()} sq ft
                    </p>
                    <a
                      href={getGoogleMapsUrl(court.center[0], court.center[1])}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="popup-btn"
                    >
                      <i className="bi bi-google" /> Google Maps Satellite
                    </a>
                  </div>
                </Popup>
              )}
            </Marker>
          </>
        );
      })}

      {selectedCourt && <SatelliteOverlay court={{ ...selectedCourt, noiseRadius }} map={map} />}
    </MapContainer>
  );
}

export function OSMCourtMapWrapper({ initialLat, initialLng, locationName = "Your Area" }) {
  const [center, setCenter] = useState(initialLat && initialLng ? [initialLat, initialLng] : DEFAULT_CENTER);
  const [searchRadius, setSearchRadius] = useState(5);
  const [noiseRadius, setNoiseRadius] = useState(400);
  const [minCourtSize, setMinCourtSize] = useState(0);
  const [courtCount, setCourtCount] = useState(0);
  const [lastLoadedCenter, setLastLoadedCenter] = useState(null);

  const handleCourtsLoaded = (courts) => {
    setCourtCount(courts.length);
    setLastLoadedCenter(center);
  };

  const handleSearch = () => {
    if (initialLat && initialLng) {
      setCenter([initialLat, initialLng]);
    }
  };

  return (
    <div className="osm-court-map-page">
      <header className="map-header">
        <div className="header-content">
          <h1 className="map-title">Sports Courts Map</h1>
          <p className="map-subtitle">Potential pickleball sites near {locationName}</p>
        </div>
        <div className="court-count">
          {courtCount > 0 ? `${courtCount} court${courtCount !== 1 ? "s" : ""} found` : "No courts loaded"}
        </div>
      </header>

      <div className="map-controls">
        <div className="control-group">
          <label htmlFor="search-radius">Search Radius (miles)</label>
          <input
            id="search-radius"
            type="range"
            min="1"
            max="15"
            value={searchRadius}
            onChange={(e) => setSearchRadius(Number(e.target.value))}
          />
          <span className="radius-value">{searchRadius} mi</span>
        </div>

        <div className="control-group">
          <label htmlFor="noise-radius">Noise Impact Radius (ft)</label>
          <input
            id="noise-radius"
            type="range"
            min="200"
            max="1000"
            step="50"
            value={noiseRadius}
            onChange={(e) => setNoiseRadius(Number(e.target.value))}
          />
          <span className="radius-value">{noiseRadius} ft</span>
        </div>

        <div className="control-group">
          <label htmlFor="min-size">Min Court Size (sq ft)</label>
          <input
            id="min-size"
            type="number"
            min="0"
            max="100000"
            step="100"
            value={minCourtSize}
            onChange={(e) => setMinCourtSize(Number(e.target.value))}
          />
        </div>

        <button onClick={handleSearch} className="btn btn-primary" disabled={loading}>
          <i className="bi bi-search" /> Search
        </button>
      </div>

      <div className="map-container-wrapper" style={{ height: "70vh", minHeight: "500px" }}>
        <OSMCourtMap
          center={center}
          zoom={13}
          searchRadius={searchRadius}
          noiseRadius={noiseRadius}
          minCourtSize={minCourtSize}
          onCourtsLoaded={handleCourtsLoaded}
        />
      </div>

      <div className="map-legend">
        <h4>Court Types</h4>
        <div className="legend-items">
          {Object.entries({
            tennis: "#22c55e",
            basketball: "#f97316",
            pickleball: "#84cc16",
            "multi-sport": "#06b6d4",
            badminton: "#a855f7",
            volleyball: "#ec4899",
            futsal: "#eab308",
          }).map(([sport, color]) => (
            <span key={sport} className="legend-item">
              <span className="legend-color" style={{ background: color }} />
              {sport.charAt(0).toUpperCase() + sport.slice(1)}
            </span>
          ))}
        </div>
        <p className="legend-note">
          Dashed circles show noise impact radius ({noiseRadius} ft). Satellite imagery clipped to impact area.
        </p>
      </div>
    </div>
  );
}