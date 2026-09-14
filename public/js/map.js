if (typeof mapToken !== "undefined" && mapToken && mapToken.trim() !== "" && mapToken !== "your_map_api_token") {
    try {
        mapboxgl.accessToken = mapToken;
        const map = new mapboxgl.Map({
            container: 'map',
            style: "mapbox://styles/mapbox/streets-v12",
            center: coordinates,
            zoom: 9
        });

        new mapboxgl.Marker({ color: "red" })
            .setLngLat(coordinates)
            .addTo(map);
    } catch (err) {
        console.warn("Mapbox initialization skipped:", err);
    }
} else {
    const mapDiv = document.getElementById("map");
    if (mapDiv) {
        mapDiv.innerHTML = `
            <div class="card p-4 text-center bg-light border-0 shadow-sm" style="border-radius: 12px;">
                <i class="fa-solid fa-map-location-dot fa-2x text-muted mb-2"></i>
                <h6 class="text-secondary mb-1">Interactive Map Available</h6>
                <small class="text-muted">Set a valid <code>MAP_TOKEN</code> in your <code>.env</code> file to enable live Mapbox navigation.</small>
            </div>
        `;
    }
}