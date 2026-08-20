// routes/interventionRoutes.js
const express = require('express');
const router = express.Router();
const { sendSMSAlert } = require('../services/smsService');
const { generateAIExplanation } = require('../services/aiExplanation');
const { calculateLiquidityForecast } = require('../services/predictionEngine');
const { getAgentData } = require('../data/mockTransactions');

// GET /api/interventions/recommend
// Pass ?spike=true to match the same demand spike used in /api/dashboard
router.get('/recommend', async (req, res) => {
  try {
    const spike = req.query.spike === 'true';
    const now = new Date();
    const agentData = getAgentData(spike, now);
    const forecast = calculateLiquidityForecast(agentData, now);

    // Single shared explanation service (was previously duplicated with its
    // own inline Gemini call using an unverified model name). This one has
    // a tested fallback and stays consistent with the dashboard's forecast.
    const aiExplanation = await generateAIExplanation(forecast, agentData);

    res.json({
      success: true,
      forecast: {
        projectedShortageHours: forecast.hoursRemaining,
        estimatedShortageTime: forecast.projectedExhaustionTime,
        riskLevel: forecast.riskLevel,
        status: forecast.status,
        aiExplanation
      },
      interventions: [
        {
          id: "INT_REPLENISH",
          type: "CASH_DISPATCH",
          title: "Cash Replenishment",
          subtitle: "Request N100,000 physical cash via ALAT dispatch rider.",
          estimatedTime: "25-30 mins",
          actionText: "DISPATCH"
        },
        {
          id: "INT_OVERDRAFT",
          type: "MICRO_OVERDRAFT",
          title: "Short-Term Financing",
          subtitle: "Apply for a N100,000 instant micro-overdraft credit line.",
          estimatedTime: "Instant",
          actionText: "DISPATCH"
        },
        {
          id: "INT_PARTNER",
          type: "NETWORK_ROUTING",
          title: "Nearby Partner Node",
          subtitle: "Connect with nearby agent hub (0.8km away) for liquidity trade.",
          estimatedTime: "10 mins",
          actionText: "DISPATCH"
        }
      ]
    });
  } catch (error) {
    console.error("Intervention error:", error.message);
    res.status(500).json({ success: false, error: error.message });
  }
});

// POST /api/interventions/request
router.post('/request', async (req, res) => {
  const { interventionId, agentPhone } = req.body;
  const targetPhone = agentPhone || process.env.AGENT_PHONE_NUMBER || "+2348000000000";

  // Trigger internal SMS fallback alert
  const smsBody = `[ALAT AgentPro Alert] Request for ${interventionId || 'Cash Replenishment'} approved. Dispatch ETA: 25 mins. Prevented Loss: ~N45,000.`;
  await sendSMSAlert(targetPhone, smsBody);

  res.json({
    success: true,
    status: "DISPATCHED",
    interventionId: interventionId || "INT_REPLENISH",
    message: "Intervention successfully requested.",
    preventedLossMetric: "N42,000 projected loss saved",
    estimatedTimeOfArrival: "25 minutes"
  });
});

module.exports = router;