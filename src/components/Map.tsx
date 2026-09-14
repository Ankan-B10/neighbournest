"use client";

import { useEffect, useRef, useState } from "react";
import { MapPin, Navigation } from "lucide-react";
import { Coordinates } from "@/types";

interface MapProps {
  coordinates?: Coordinates;
  locationName?: string;
  country?: string;
}

declare global {
  interface Window {
    mapboxgl?: any;
  }
}

export default function Map({ coordinates, locationName, country }: MapProps) {
  const mapContainer = useRef<HTMLDivElement>(null);
  const [tokenAvailable, setTokenAvailable] = useState<boolean>(false);

  const lat = coordinates?.lat || 28.6139;
  const lng = coordinates?.lng || 77.2090;

  useEffect(() => {
    const token = process.env.NEXT_PUBLIC_MAPBOX_TOKEN;
    if (token && token.trim() !== "") {
      setTokenAvailable(true);
      if (typeof window !== "undefined" && window.mapboxgl && mapContainer.current) {
        window.mapboxgl.accessToken = token;
        const map = new window.mapboxgl.Map({
          container: mapContainer.current,
          style: "mapbox://styles/mapbox/streets-v12",
          center: [lng, lat],
          zoom: 12
        });

        new window.mapboxgl.Marker({ color: "#ff385c" })
          .setLngLat([lng, lat])
          .addTo(map);

        return () => map.remove();
      }
    }
  }, [lat, lng]);

  const osmUrl = `https://www.openstreetmap.org/export/embed.html?bbox=${lng - 0.05}%2C${lat - 0.05}%2C${lng + 0.05}%2C${lat + 0.05}&layer=mapnik&marker=${lat}%2C${lng}`;

  return (
    <div className="rounded-2xl overflow-hidden border border-slate-200 dark:border-[#2A303B] shadow-sm bg-white dark:bg-[#151922]">
      <div className="p-3.5 px-4.5 bg-white dark:bg-[#151922] flex items-center justify-between border-b border-slate-100 dark:border-[#252B35]">
        <div className="flex items-center gap-2">
          <MapPin size={18} className="text-[#ff385c]" />
          <span className="font-bold text-sm text-slate-800 dark:text-[#F5F7FA]">
            {locationName ? `${locationName}, ${country}` : "Stay Location"}
          </span>
        </div>
        <span className="text-xs text-slate-500 dark:text-[#8F97A4] flex items-center gap-1">
          <Navigation size={13} />
          {lat.toFixed(4)}, {lng.toFixed(4)}
        </span>
      </div>

      <div className="relative w-full h-[320px] bg-slate-100 dark:bg-[#181D26]">
        {tokenAvailable ? (
          <div ref={mapContainer} className="w-full h-full" />
        ) : (
          <iframe
            title="Location Map"
            src={osmUrl}
            className="w-full h-full border-none"
            loading="lazy"
          />
        )}
      </div>
    </div>
  );
}
