// routes/networkRoutes.js
const express = require('express');
const router = express.Router();

// GET /api/network/nearby
router.get('/nearby', (req, res) => {
  res.json({
    success: true,
    count: 2,
    hubs: [
      {
        agentId: "AGENT_9981",
        name: "Ikeja Central Hub - Wema Partner",
        distanceKm: 0.8,
        estimatedDriveTime: "6 mins",
        availableCash: 450000,
        status: "SURPLUS_AVAILABLE",
        location: { lat: 6.6018, lng: 3.3515 }
      },
      {
        agentId: "AGENT_4412",
        name: "Allen Avenue POS Node",
        distanceKm: 1.4,
        estimatedDriveTime: "12 mins",
        availableCash: 280000,
        status: "SURPLUS_AVAILABLE",
        location: { lat: 6.6050, lng: 3.3590 }
      }
    ]
  });
});

module.exports = router;// routes/networkRoutes.js

// Requesting agent's location (matches the demo agent in data/mockTransactions.js)
const REQUESTING_AGENT_LOCATION = { lat: 6.6115, lng: 3.3421 };

// Candidate liquidity sources -- each has its own balance/threshold so
// surplus and health can be computed rather than hardcoded.
const candidates = [
  {
    agentId: "AGENT_9981",
    name: "Ikeja Central Hub - Wema Partner",
    type: "agent",
    currentCashBalance: 450000,
    safetyThreshold: 50000,
    location: { lat: 6.6018, lng: 3.3515 }
  },
  {
    agentId: "AGENT_4412",
    name: "Allen Avenue POS Node",
    type: "agent",
    currentCashBalance: 280000,
    safetyThreshold: 50000,
    location: { lat: 6.6050, lng: 3.3590 }
  },
  {
    agentId: "BRANCH_014",
    name: "Wema Branch - Ogba",
    type: "branch",
    currentCashBalance: 950000,
    safetyThreshold: 200000,
    location: { lat: 6.6098, lng: 3.3390 }
  },
  {
    agentId: "ATM_221",
    name: "Wema ATM - Ogba Bus Stop",
    type: "atm",
    currentCashBalance: 320000,
    safetyThreshold: 50000,
    location: { lat: 6.6140, lng: 3.3480 }
  }
];

function haversineDistanceKm(lat1, lon1, lat2, lon2) {
  const R = 6371;
  const toRad = deg => (deg * Math.PI) / 180;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

// GET /api/network/nearby
// Ranks candidates by a blend of surplus liquidity and proximity, computed
// live rather than returned as fixed JSON.
router.get('/nearby', (req, res) => {
  const ranked = candidates
    .map(c => {
      const surplus = c.currentCashBalance - c.safetyThreshold;
      const distanceKm = haversineDistanceKm(
        REQUESTING_AGENT_LOCATION.lat, REQUESTING_AGENT_LOCATION.lng,
        c.location.lat, c.location.lng
      );
      const normalizedSurplus = Math.min(surplus / 500000, 1);
      const proximityScore = Math.max(1 - distanceKm / 5, 0);
      const score = normalizedSurplus * 0.6 + proximityScore * 0.4;

      return {
        agentId: c.agentId,
        name: c.name,
        distanceKm: Math.round(distanceKm * 10) / 10,
        estimatedDriveTime: `${Math.max(Math.round(distanceKm * 4), 3)} mins`, // rough estimate for demo purposes
        availableCash: surplus,
        status: surplus > 0 ? "SURPLUS_AVAILABLE" : "LOW_LIQUIDITY",
        location: c.location,
        _score: score
      };
    })
    .sort((a, b) => b._score - a._score)
    .map(({ _score, ...rest }) => rest); // strip internal ranking score before responding

  res.json({ success: true, count: ranked.length, hubs: ranked });
});

module.exports = router;