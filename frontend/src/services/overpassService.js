const OVERPASS_URL = "https://overpass-api.de/api/interpreter";
const NOMINATIM_URL = "https://nominatim.openstreetmap.org/reverse";

const SPORT_TYPES = {
  tennis: { color: "#22c55e", label: "Tennis", compatible: true },
  basketball: { color: "#f97316", label: "Basketball", compatible: true },
  pickleball: { color: "#84cc16", label: "Pickleball", compatible: true },
  "multi-sport": { color: "#06b6d4", label: "Multi-sport", compatible: true },
  badminton: { color: "#a855f7", label: "Badminton", compatible: true },
  volleyball: { color: "#ec4899", label: "Volleyball", compatible: true },
  futsal: { color: "#eab308", label: "Futsal", compatible: true },
};

const EXCLUDED_SPORTS = ["baseball", "soccer", "football", "equestrian", "boules", "cricket", "rugby", "hockey", "golf", "swimming", "athletics"];

function buildOverpassQuery(lat, lng, radiusMeters) {
  const sportsFilter = Object.keys(SPORT_TYPES)
    .map(s => `["sport"="${s}"]`)
    .join("");

  return `
    [out:json][timeout:25];
    (
      way["leisure"="pitch"]${sportsFilter}(around:${radiusMeters},${lat},${lng});
      relation["leisure"="pitch"]${sportsFilter}(around:${radiusMeters},${lat},${lng});
    );
    out body;
    >;
    out skel qt;
  `;
}

function calculateArea(coords) {
  if (!coords || coords.length < 3) return 0;
  let area = 0;
  for (let i = 0; i < coords.length; i++) {
    const j = (i + 1) % coords.length;
    area += coords[i][0] * coords[j][1];
    area -= coords[j][0] * coords[i][1];
  }
  area = Math.abs(area) / 2;
  const lat = coords[0][1];
  const metersPerDegreeLat = 111320;
  const metersPerDegreeLng = 111320 * Math.cos(lat * Math.PI / 180);
  return area * metersPerDegreeLat * metersPerDegreeLng;
}

function metersToFeet(meters) {
  return Math.round(meters * 3.28084);
}

export async function fetchCourts(lat, lng, radiusMiles = 5) {
  const radiusMeters = Math.round(radiusMiles * 1609.34);
  const query = buildOverpassQuery(lat, lng, radiusMeters);

  const response = await fetch(OVERPASS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: `data=${encodeURIComponent(query)}`,
  });

  if (!response.ok) {
    throw new Error(`Overpass API error: ${response.status}`);
  }

  const data = await response.json();
  const nodes = {};
  data.elements.forEach(el => {
    if (el.type === "node") {
      nodes[el.id] = [el.lon, el.lat];
    }
  });

  const courts = [];
  for (const element of data.elements) {
    if (element.type !== "way" && element.type !== "relation") continue;

    const tags = element.tags || {};
    const sport = tags.sport;
    if (!sport || !SPORT_TYPES[sport]) continue;
    if (EXCLUDED_SPORTS.includes(sport)) continue;

    let coords = [];
    if (element.geometry) {
      coords = element.geometry.map(g => [g.lon, g.lat]);
    } else if (element.nodes) {
      coords = element.nodes.map(n => nodes[n]).filter(Boolean);
    }

    if (coords.length < 3) continue;

    const areaSqM = calculateArea(coords);
    const areaSqFt = Math.round(areaSqM * 10.764);

    const centerLon = coords.reduce((sum, c) => sum + c[0], 0) / coords.length;
    const centerLat = coords.reduce((sum, c) => sum + c[1], 0) / coords.length;

    courts.push({
      id: `${element.type}-${element.id}`,
      osmId: element.id,
      type: element.type,
      sport,
      sportInfo: SPORT_TYPES[sport],
      name: tags.name || `${sport} court`,
      coords,
      center: [centerLat, centerLon],
      areaSqM,
      areaSqFt,
      address: null,
      tags,
    });
  }

  return courts;
}

export async function reverseGeocode(lat, lng) {
  try {
    const response = await fetch(
      `${NOMINATIM_URL}?format=json&lat=${lat}&lon=${lng}&addressdetails=1`,
      { headers: { "User-Agent": "PickleMatch/1.0" } }
    );
    if (!response.ok) return null;
    const data = await response.json();
    return data.display_name || null;
  } catch {
    return null;
  }
}

export function getGoogleMapsUrl(lat, lng, zoom = 18) {
  return `https://www.google.com/maps/@${lat},${lng},${zoom}z/data=!3m1!1e3`;
}