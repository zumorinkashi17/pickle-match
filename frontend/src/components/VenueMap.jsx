import { useEffect, useRef, useState } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from "react-leaflet";
import L from "leaflet";
import "leaflet/dist/leaflet.css";

const DEFAULT_CENTER = [37.7749, -122.4194];
const DEFAULT_ZOOM = 12;

const customIcon = new L.Icon({
  iconUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

function MapView({ venues, selectedVenue, onVenueClick, center, zoom }) {
  const mapRef = useRef(null);

  const FitBounds = ({ venues }) => {
    const map = useMapEvents({
      moveend: () => {},
    });
    useEffect(() => {
      if (venues.length > 0 && mapRef.current) {
        const bounds = L.latLngBounds(
          venues
            .filter((v) => v.latitude && v.longitude)
            .map((v) => [parseFloat(v.latitude), parseFloat(v.longitude)])
        );
        if (bounds.isValid()) {
          mapRef.current.fitBounds(bounds, { padding: [50, 50] });
        }
      }
    }, [venues, mapRef.current]);
    return null;
  };

  return (
    <MapContainer
      ref={mapRef}
      center={center || DEFAULT_CENTER}
      zoom={zoom || DEFAULT_ZOOM}
      style={{ width: "100%", height: "100%", minHeight: "400px" }}
      scrollWheelZoom={true}
      zoomControl={true}
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <FitBounds venues={venues} />
      {venues
        .filter((v) => v.latitude && v.longitude)
        .map((venue) => (
          <Marker
            key={venue.id}
            position={[parseFloat(venue.latitude), parseFloat(venue.longitude)]}
            icon={customIcon}
            onClick={() => onVenueClick?.(venue)}
          >
            <Popup autoClose={false} closeOnClick={false}>
              <div className="map-popup">
                <h4 className="popup-title">{venue.venue_name}</h4>
                <p className="popup-address">
                  <i className="bi bi-geo-alt" /> {venue.address}, {venue.city_or_area}
                </p>
                {venue.contact_information && (
                  <p className="popup-phone">
                    <i className="bi bi-telephone" /> {venue.contact_information}
                </p>
                )}
                <button
                  className="popup-btn"
                  onClick={(e) => {
                    e.stopPropagation();
                    onVenueClick?.(venue);
                  }}
                >
                  View Sessions
                </button>
              </div>
            </Popup>
          </Marker>
        ))}
    </MapContainer>
  );
}

function MapPlaceholder() {
  return (
    <div className="map-placeholder">
      <div className="placeholder-content">
        <i className="bi bi-map" />
        <h4>Map View</h4>
        <p>Add venue coordinates to display on map</p>
      </div>
    </div>
  );
}

export function VenueMap({ venues, selectedVenue, onVenueClick }) {
  const [mapReady, setMapReady] = useState(false);
  const [center, setCenter] = useState(null);
  const [zoom, setZoom] = useState(12);

  useEffect(() => {
    const venuesWithCoords = venues.filter((v) => v.latitude && v.longitude);
    if (venuesWithCoords.length > 0) {
      const first = venuesWithCoords[0];
      setCenter([parseFloat(first.latitude), parseFloat(first.longitude)]);
      setMapReady(true);
    } else {
      setMapReady(false);
    }
  }, [venues]);

  if (!mapReady) {
    return <MapPlaceholder />;
  }

  return (
    <MapView
      venues={venues}
      selectedVenue={selectedVenue}
      onVenueClick={onVenueClick}
      center={center}
      zoom={zoom}
    />
  );
}