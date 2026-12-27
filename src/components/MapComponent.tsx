import { useEffect, useRef } from "react";

const BANIKOARA_LAT = 11.3;
const BANIKOARA_LNG = 2.44;

const MapComponent = () => {
  const mapRef = useRef<HTMLDivElement>(null);
  const mapInstanceRef = useRef<any>(null);

  useEffect(() => {
    if (!document.getElementById("leaflet-css")) {
      const link = document.createElement("link");
      link.id = "leaflet-css";
      link.rel = "stylesheet";
      link.href = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css";
      document.head.appendChild(link);
    }

    if (!document.getElementById("leaflet-js")) {
      const script = document.createElement("script");
      script.id = "leaflet-js";
      script.src = "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js";
      script.async = true;
      script.onload = initializeMap;
      document.head.appendChild(script);
    } else if ((window as any).L) {
      initializeMap();
    }

    return () => {
      if (mapInstanceRef.current) {
        mapInstanceRef.current.remove();
        mapInstanceRef.current = null;
      }
    };
  }, []);

  const initializeMap = () => {
    if (!mapRef.current || !((window as any).L)) return;
    if (mapInstanceRef.current) return; // prevent double-init

    const L = (window as any).L;

    const map = L.map(mapRef.current, {
      zoomControl: true,
      attributionControl: true,
      scrollWheelZoom: false,
    }).setView([BANIKOARA_LAT, BANIKOARA_LNG], 12);

    mapInstanceRef.current = map;

    // Tile layer — OpenStreetMap
    L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
      attribution:
        '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors',
      maxZoom: 19,
    }).addTo(map);

    L.marker([BANIKOARA_LAT, BANIKOARA_LNG], {
      title: "Banikoara",
      icon: L.divIcon({ className: "mil-repere", html: "<i></i><b>Banikoara</b>", iconSize: [34, 34], iconAnchor: [17, 17] }),
    }).addTo(map);
  };

  return (
    <div
      ref={mapRef}
      className="w-full h-full"
      style={{ minHeight: "320px" }}
    />
  );
};

export default MapComponent;
