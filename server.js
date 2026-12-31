const http = require("http");
const express = require("express");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = process.env.PORT || 3000;

// Serve local Leaflet assets from node_modules (no CDN)
app.use(
  "/leaflet",
  express.static(path.join(__dirname, "node_modules/leaflet/dist")),
);

// Serve separate frontend files (index.html, style.css, script.js)
app.use(express.static(path.join(__dirname, "public")));

io.on("connection", (socket) => {
  console.log(`Connected: ${socket.id}`);

  socket.on("send-location", (data) => {
    if (
      !data ||
      typeof data.latitude !== "number" ||
      typeof data.longitude !== "number"
    ) {
      return;
    }

    io.emit("receive-location", {
      id: socket.id,
      latitude: data.latitude,
      longitude: data.longitude,
      timestamp: Date.now(),
    });
  });

  socket.on("disconnect", () => {
    console.log(`Disconnected: ${socket.id}`);
    io.emit("user-disconnected", socket.id);
  });
});

server.listen(PORT, () => {
  console.log(`Server running at http://localhost:${PORT}`);
});
