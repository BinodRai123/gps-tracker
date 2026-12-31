const UPDATE_INTERVAL_MS = 5000;

const socket = io();

const map = L.map("map").setView([0, 0], 15);

L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
  attribution: "OpenStreetMap",
}).addTo(map);

const markers = {};
let lastEmitTime = 0;
let hasCenteredInitially = false;

function emitLocation(latitude, longitude) {
  lastEmitTime = Date.now();
  socket.emit("send-location", { latitude, longitude });
}

if ("geolocation" in navigator) {
  navigator.geolocation.watchPosition(
    (position) => {
      const { latitude, longitude } = position.coords;
      const now = Date.now();

      // Emit immediately on first fix, then at most once every 5 seconds
      if (lastEmitTime === 0 || now - lastEmitTime >= UPDATE_INTERVAL_MS) {
        emitLocation(latitude, longitude);
      }
    },
    (error) => {
      console.error("Geolocation error:", error.message);
    },
    {
      enableHighAccuracy: true,
      timeout: 5000,
      maximumAge: 0,
    },
  );
} else {
  console.error("Geolocation is not supported by this browser.");
}

socket.on("receive-location", ({ id, latitude, longitude }) => {
  if (!hasCenteredInitially && id === socket.id) {
    map.setView([latitude, longitude], 16);
    hasCenteredInitially = true;
  }

  if (markers[id]) {
    markers[id].setLatLng([latitude, longitude]);
  } else {
    markers[id] = L.marker([latitude, longitude]).addTo(map);
  }
});

socket.on("user-disconnected", (id) => {
  if (markers[id]) {
    map.removeLayer(markers[id]);
    delete markers[id];
  }
});
