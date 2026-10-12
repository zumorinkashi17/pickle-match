import { useEffect, useRef, useState, useCallback } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { pickleballCourtService } from "../services/pickleballCourtService";
import { CourtSearchFilters, CourtList, CourtPagination } from "./CourtSearch";

const DEFAULT_CENTER = [39.8283, -98.5795];
const DEFAULT_ZOOM = 4;

const courtIcon = (isSelected = false) => new L.Icon({
  iconUrl: `https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-${isSelected ? 'red' : 'green'}.png`,
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41], iconAnchor: [12, 41], popupAnchor: [1, -34], shadowSize: [41, 41],
});

function FitBounds({ courts, mapRef }) {
  const map = useMapEvents({ moveend: () => {} });
  useEffect(() => {
    if (courts.length > 0 && mapRef.current?.leafletElement) {
      const bounds = L.latLngBounds(courts.filter(c => c.latitude && c.longitude).map(c => [c.latitude, c.longitude]));
      if (bounds.isValid()) mapRef.current.leafletElement.fitBounds(bounds, { padding: [50, 50] });
    }
  }, [courts, mapRef]);
  return null;
}

export function PickleballCourtMap({
  courts = [],
  selectedCourtId = null,
  onCourtClick,
  center = DEFAULT_CENTER,
  zoom = DEFAULT_ZOOM,
  onMapMove,
}) {
  const [map, setMap] = useState(null);
  const mapRef = useRef(null);
  const [selectedCourt, setSelectedCourt] = useState(null);

  const handleMarkerClick = (court) => {
    setSelectedCourt(court);
    onCourtClick?.(court);
  };

  const handlePopupClose = () => setSelectedCourt(null);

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
      <FitBounds courts={courts} mapRef={mapRef} />
      {courts.map((court) => (
        court.latitude && court.longitude && (
          <Marker
            key={court.id}
            position={[court.latitude, court.longitude]}
            icon={courtIcon(court.id === selectedCourtId)}
            onClick={() => handleMarkerClick(court)}
          >
            {court.id === selectedCourtId && (
              <Popup autoClose={false} closeOnClick={false} onClose={handlePopupClose}>
                <div className="court-popup">
                  <h4 className="popup-title">{court.name}</h4>
                  <p className="popup-address"><i className="bi bi-geo-alt" /> {court.address}, {court.city}, {court.state}</p>
                  <p className="popup-details">
                    <span>{court.court_count} court{court.court_count !== 1 ? 's' : ''}</span>
                    {court.surface_type && <span> · {court.surface_type}</span>}
                    {court.lighting && <span> · Lights</span>}
                    {court.indoor && <span> · Indoor</span>}
                    <span className={court.free_to_play ? 'free' : 'paid'}>
                      {court.free_to_play ? 'Free' : 'Fee Required'}
                    </span>
                  </p>
                  <button className="popup-btn" onClick={() => onCourtClick?.(court)}>View Details</button>
                </div>
              </Popup>
            )}
          </Marker>
        )
      ))}
    </MapContainer>
  );
}

export function CourtMapWrapper({ initialLat, initialLng, onCourtSelect }) {
  const [center, setCenter] = useState(initialLat && initialLng ? [initialLat, initialLng] : DEFAULT_CENTER);
  const [zoom, setZoom] = useState(initialLat && initialLng ? 13 : DEFAULT_ZOOM);
  const [courts, setCourts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [totalResults, setTotalResults] = useState(0);
  const [filters, setFilters] = useState({ status: "active", page: 1, limit: 50 });
  const [selectedCourt, setSelectedCourt] = useState(null);
  const [map, setMap] = useState(null);
  const mapRef = useRef(null);

  const loadCourts = useCallback(async () => {
    setLoading(true);
    try {
      const result = await pickleballCourtService.list({ ...filters, status: "active" });
      setCourts(result.data.courts || result.courts);
      setTotalResults(result.pagination?.total || result.data?.pagination?.total || 0);
    } catch (err) {
      console.error("Failed to load courts:", err);
    } finally { setLoading(false); }
  }, [filters]);

  useEffect(() => { loadCourts(); }, [loadCourts]);

  const handleFilterChange = (newFilters) => {
    setFilters(prev => ({ ...prev, ...newFilters, page: 1 }));
  };

  const handlePageChange = (page) => {
    setFilters(prev => ({ ...prev, page }));
  };

  const handleCourtClick = (court) => {
    setSelectedCourt(court.id);
    onCourtSelect?.(court);
  };

  const handleMapMove = useCallback(() => {
    if (!map) return;
    const bounds = map.getBounds();
    const newCenter = map.getCenter();
    setCenter([newCenter.lat, newCenter.lng]);
    setZoom(map.getZoom());
    // Optionally auto-search new bounds
  }, [map]);

  return (
    <div className="court-map-wrapper">
      <div className="map-split">
        <div className="map-sidebar">
          <CourtSearchFilters
            onSearch={handleFilterChange}
            initialFilters={filters}
            totalResults={totalResults}
          />
          <CourtList
            courts={courts}
            onCourtClick={handleCourtClick}
            loading={loading}
          />
          <CourtPagination pagination={{ page: filters.page, totalPages: Math.ceil(totalResults / filters.limit), total: totalResults }} onPageChange={handlePageChange} />
        </div>
        <div className="map-main">
          <PickleballCourtMap
            ref={mapRef}
            courts={courts}
            selectedCourtId={selectedCourt}
            onCourtClick={handleCourtClick}
            center={center}
            zoom={zoom}
            whenCreated={setMap}
          />
        </div>
      </div>
    </div>
  );
}