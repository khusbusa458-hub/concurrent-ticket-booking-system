const express = require("express");
const app = express();

app.use(express.json());

const TOTAL_SEATS = 10;

let seats = {};

for (let i = 1; i <= TOTAL_SEATS; i++) {
  seats[i] = {
    status: "available",
    lockExpiration: null
  };
}

function expireLock(seatId) {
  const seat = seats[seatId];

  if (
    seat &&
    seat.status === "locked" &&
    seat.lockExpiration &&
    Date.now() > seat.lockExpiration
  ) {
    seat.status = "available";
    seat.lockExpiration = null;
  }
}

app.get("/seats", (req, res) => {
  for (let id in seats) {
    expireLock(id);
  }

  res.status(200).json(seats);
});

app.post("/lock/:id", (req, res) => {
  const seatId = req.params.id;
  const seat = seats[seatId];

  if (!seat) {
    return res.status(404).json({ message: "Seat not found" });
  }

  expireLock(seatId);

  if (seat.status === "booked") {
    return res.status(400).json({
      message: `Seat ${seatId} is already booked`
    });
  }

  if (seat.status === "locked") {
    return res.status(400).json({
      message: `Seat ${seatId} is already locked`
    });
  }

  seat.status = "locked";
  seat.lockExpiration = Date.now() + 60 * 1000; // 1 minute lock

  res.status(200).json({
    message: `Seat ${seatId} locked successfully. Confirm within 1 minute.`
  });
});

app.post("/confirm/:id", (req, res) => {
  const seatId = req.params.id;
  const seat = seats[seatId];

  if (!seat) {
    return res.status(404).json({ message: "Seat not found" });
  }

  expireLock(seatId);

  if (seat.status !== "locked") {
    return res.status(400).json({
      message: `Seat ${seatId} is not locked and cannot be booked`
    });
  }

  seat.status = "booked";
  seat.lockExpiration = null;

  res.status(200).json({
    message: `Seat ${seatId} booked successfully!`
  });
});

const PORT = 3000;
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});