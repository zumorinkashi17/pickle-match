import { useState, useEffect } from "react";
import { useSearchParams } from "react-router-dom";
import { CourtMapWrapper } from "../components/SimpleCourtMap";

export function Venues() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [initialLat, setInitialLat] = useState(null);
  const [initialLng, setInitialLng] = useState(null);
  const [userLocation, setUserLocation] = useState(null);
  const [locationRequested, setLocationRequested] = useState(false);

  useEffect(() => {
    const lat = searchParams.get("lat");
    const lng = searchParams.get("lng");
    if (lat && lng) {
      setInitialLat(parseFloat(lat));
      setInitialLng(parseFloat(lng));
    }
  }, [searchParams]);

  // Auto-get user location on page load
  useEffect(() => {
    if (!locationRequested && !initialLat && !initialLng && navigator.geolocation) {
      setLocationRequested(true);
      navigator.geolocation.getCurrentPosition(
        (pos) => {
          const lat = pos.coords.latitude;
          const lng = pos.coords.longitude;
          setInitialLat(lat);
          setInitialLng(lng);
          setUserLocation([lat, lng]);
          const params = new URLSearchParams();
          params.set("lat", lat.toString());
          params.set("lng", lng.toString());
          setSearchParams(params, { replace: true });
        },
        (err) => {
          console.warn("Geolocation failed:", err.message);
          // Fallback: show map with default center and all courts
          setLocationRequested(true);
        },
        { timeout: 10000, maximumAge: 0 }
      );
    }
  }, [locationRequested, initialLat, initialLng, searchParams, setSearchParams]);

  // Always show the map - it loads all courts from the database
  // with lime green icons automatically

  return (
    <div className="venues-page">
      <header className="page-header">
        <div className="header-content">
          <h1 className="page-title">Pickleball Courts</h1>
          <p className="page-subtitle">Discover courts from our community database</p>
        </div>
      </header>

      <CourtMapWrapper
        initialLat={initialLat}
        initialLng={initialLng}
        userLocation={userLocation}
        onCourtSelect={(court) => {
          console.log("Selected court:", court);
        }}
      />
    </div>
  );
}