// routes/dashboardRoutes.js
const express = require('express');
const router = express.Router();
const { calculateLiquidityForecast } = require('../services/predictionEngine');
const { getAgentData } = require('../data/mockTransactions');

// GET /api/dashboard
// Pass ?spike=true to simulate a demand spike for the demo, e.g.
// GET /api/dashboard?spike=true
router.get('/', (req, res) => {
  const spike = req.query.spike === 'true';
  const now = new Date();
  const agentData = getAgentData(spike, now);
  const forecast = calculateLiquidityForecast(agentData, now);

  res.json({
    success: true,
    data: {
      agentId: agentData.agentId,
      agentName: agentData.agentName,
      currentCashBalance: agentData.currentCashBalance,
      safetyThreshold: agentData.safetyThreshold,
      netBurnRatePerHour: agentData.withdrawalRatePerHour - agentData.depositRatePerHour,
      liquidityScore: forecast.liquidityScore,
      riskLevel: forecast.riskLevel,
      projectedShortageHours: forecast.hoursRemaining,
      estimatedShortageTime: forecast.projectedExhaustionTime,
      status: forecast.status,
      lastUpdated: agentData.lastUpdated
    }
  });
});

module.exports = router;