// services/predictionEngine.js
//
// v2: internally computes the forecast from real timestamped transaction
// data (velocity + historical-baseline spike detection), replacing the
// original flat-rate formula. The public function name and return shape
// are kept identical to v1 (calculateLiquidityForecast, same field names)
// so routes/dashboardRoutes.js and routes/interventionRoutes.js do not need
// to change at all -- this is a drop-in internals swap, not an API change.
//
// Extra fields (isSpike, demandRatio, currentHourlyDemand, etc.) are added
// alongside the original fields, not instead of them -- safe to ignore if
// unused, available if the frontend wants richer detail later.

const MS_PER_HOUR = 1000 * 60 * 60;

/**
 * @param {Object} agentData
 * @param {number} agentData.currentCashBalance
 * @param {number} agentData.safetyThreshold
 * @param {Array}  [agentData.transactions] - timestamped transactions, preferred input.
 *        Each item: { type: 'withdrawal' | 'deposit', amount: number, timestamp: ISOString }
 * @param {number} [agentData.withdrawalRatePerHour] - fallback if no transactions array given
 * @param {number} [agentData.depositRatePerHour] - fallback if no transactions array given
 * @param {Date}   [now] - override "current time", for reliable demo timing
 */
function calculateLiquidityForecast(agentData, now = new Date()) {
  const { currentCashBalance, safetyThreshold, transactions, historicalAverageDemand } = agentData;

  // Prefer real transaction-array analysis for the CURRENT reading. The
  // baseline uses the agent's known historical average directly when
  // provided (deterministic, reliable for a live demo) rather than
  // re-deriving it by bucket-averaging noisy transaction data every call.
  const { currentHourlyDemand, baselineHourlyDemand, demandRatio, isSpike } =
    Array.isArray(transactions) && transactions.length > 0
      ? analyzeTransactions(transactions, now, historicalAverageDemand)
      : legacyRateAnalysis(agentData);

  const netHourlyBurn = currentHourlyDemand;

  if (netHourlyBurn <= 0) {
    return {
      status: "SAFE",
      hoursRemaining: null,
      projectedExhaustionTime: "No shortage anticipated",
      riskLevel: "LOW",
      liquidityScore: 95,
      currentHourlyDemand: round(netHourlyBurn),
      baselineHourlyDemand: round(baselineHourlyDemand),
      demandRatio: round(demandRatio, 2),
      isSpike
    };
  }

  const usableCash = currentCashBalance - safetyThreshold;

  if (usableCash <= 0) {
    return {
      status: "CRITICAL",
      hoursRemaining: 0,
      projectedExhaustionTime: "Immediate",
      riskLevel: "HIGH",
      liquidityScore: 25,
      currentHourlyDemand: round(netHourlyBurn),
      baselineHourlyDemand: round(baselineHourlyDemand),
      demandRatio: round(demandRatio, 2),
      isSpike
    };
  }

  const hoursRemaining = usableCash / netHourlyBurn;
  const projectedDate = new Date(now.getTime() + hoursRemaining * MS_PER_HOUR);
  const projectedExhaustionTime = projectedDate.toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit'
  });

  let riskLevel = "LOW";
  let liquidityScore = 85;

  if (hoursRemaining <= 1.5) {
    riskLevel = "HIGH";
    liquidityScore = 42;
  } else if (hoursRemaining <= 3) {
    riskLevel = "MEDIUM";
    liquidityScore = 68;
  }

  return {
    status: "WARNING",
    usableCash,
    hoursRemaining: hoursRemaining.toFixed(2),
    projectedExhaustionTime,
    riskLevel,
    liquidityScore,
    currentHourlyDemand: round(netHourlyBurn),
    baselineHourlyDemand: round(baselineHourlyDemand),
    demandRatio: round(demandRatio, 2),
    isSpike
  };
}

/**
 * Real analysis: net demand from the trailing 1.5-hour window of actual
 * transactions. Compared against an explicit historical baseline when
 * given (deterministic, demo-safe); otherwise falls back to estimating it
 * from the transaction array's own same-day-of-week/hour history.
 */
function analyzeTransactions(transactions, now, explicitBaseline) {
  const LOOKBACK_HOURS = 1.5;
  const windowStart = new Date(now.getTime() - LOOKBACK_HOURS * MS_PER_HOUR);

  const recent = transactions.filter(t => new Date(t.timestamp) >= windowStart);
  const recentWithdrawals = sum(recent.filter(t => t.type === "withdrawal").map(t => t.amount));
  const recentDeposits = sum(recent.filter(t => t.type === "deposit").map(t => t.amount));
  const currentHourlyDemand = (recentWithdrawals - recentDeposits) / LOOKBACK_HOURS;

  const baselineHourlyDemand = explicitBaseline > 0 ? explicitBaseline : estimateBaseline(transactions, now);
  const demandRatio = baselineHourlyDemand > 0 ? currentHourlyDemand / baselineHourlyDemand : 1;
  const isSpike = demandRatio >= 1.3;

  return { currentHourlyDemand, baselineHourlyDemand, demandRatio, isSpike };
}

/** Historical baseline: same day-of-week, +/-1hr window around "now". */
function estimateBaseline(transactions, now) {
  const dayOfWeek = now.getDay();
  const hour = now.getHours();

  const matches = transactions.filter(t => {
    const d = new Date(t.timestamp);
    return d.getDay() === dayOfWeek && Math.abs(d.getHours() - hour) <= 2 && t.type === "withdrawal";
  });

  if (matches.length === 0) return 0;

  const total = sum(matches.map(t => t.amount));
  const buckets = new Set(matches.map(t => new Date(t.timestamp).toISOString().slice(0, 13))).size || 1;
  return total / buckets;
}

/** Fallback path if no transactions array is available -- old flat-rate behavior. */
function legacyRateAnalysis(agentData) {
  const { withdrawalRatePerHour = 0, depositRatePerHour = 0, historicalAverageDemand = 0 } = agentData;
  const currentHourlyDemand = withdrawalRatePerHour - depositRatePerHour;
  const demandRatio = historicalAverageDemand > 0 ? withdrawalRatePerHour / historicalAverageDemand : 1;
  return {
    currentHourlyDemand,
    baselineHourlyDemand: historicalAverageDemand,
    demandRatio,
    isSpike: demandRatio >= 1.3
  };
}

function sum(arr) {
  return arr.reduce((a, b) => a + b, 0);
}

function round(n, decimals = 2) {
  if (n === null || n === undefined || Number.isNaN(n)) return n;
  const factor = 10 ** decimals;
  return Math.round(n * factor) / factor;
}

module.exports = { calculateLiquidityForecast };
