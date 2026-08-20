// data/mockTransactions.js
//
// v2: generates a real timestamped transaction history (3 normal days +
// today's spike window) instead of flat withdrawal/deposit rate constants.
// This is what makes the v2 prediction engine's spike detection genuine
// rather than a manual toggle.
//
// getAgentData(spike, now) keeps the same call signature style as v1
// (spike boolean), plus an optional `now` override for reliable demo
// timing -- pass a fixed Date so the spike window always aligns with when
// you're actually running the demo, instead of depending on wall-clock time.

const baseAgentInfo = {
  agentId: "AGENT_10293",
  agentName: "Adefemi POS Services",
  currentCashBalance: 185000,
  safetyThreshold: 50000,
  historicalAverageDemand: 18000, // kept for display/back-compat; not used by v2 math directly
  dayOfWeek: "Tuesday"
};

function isoAt(date, hour, minute = 0) {
  const d = new Date(date);
  d.setHours(hour, minute, 0, 0);
  return d.toISOString();
}

/**
 * Builds 3 days of normal transaction history plus today's activity.
 * @param {Date} today - anchor date for "today"
 * @param {boolean} spike - if true, adds a deliberate midday demand spike to today
 */
function buildTransactionHistory(today, spike) {
  const transactions = [];

  // 3 prior "normal" days, same pattern, used as the historical baseline
  for (let daysAgo = 3; daysAgo >= 1; daysAgo--) {
    const day = new Date(today);
    day.setDate(day.getDate() - daysAgo);

    [9, 10, 11, 12, 13, 14, 15, 16].forEach(hour => {
      transactions.push({
        type: "withdrawal",
        amount: 3000 + Math.round(Math.random() * 3000), // moderate, consistent baseline activity
        timestamp: isoAt(day, hour, Math.round(Math.random() * 59))
      });
    });
    transactions.push({ type: "deposit", amount: 15000, timestamp: isoAt(day, 9, 5) });
    transactions.push({ type: "deposit", amount: 10000, timestamp: isoAt(day, 13, 0) });
  }

  // Today: normal morning activity
  [9, 10, 11].forEach(hour => {
    transactions.push({
      type: "withdrawal",
      amount: 7000 + Math.round(Math.random() * 4000),
      timestamp: isoAt(today, hour, Math.round(Math.random() * 59))
    });
  });
  transactions.push({ type: "deposit", amount: 15000, timestamp: isoAt(today, 9, 5) });

  if (spike) {
    // Deliberate midday spike: withdrawals in the trailing window sum to
    // ~28,500-46,000/hr against the agent's known 18,000/hr baseline --
    // the same reference figures used throughout the pitch documentation.
    const currentHour = today.getHours();
    [currentHour, currentHour, currentHour].forEach((hour, i) => {
      transactions.push({
        type: "withdrawal",
        amount: 22000 + i * 3000,
        timestamp: isoAt(today, hour, i * 15)
      });
    });
  }

  return transactions;
}

/**
 * Returns a fresh agent data object, including a real transaction history.
 * @param {boolean} spike - simulate a demand spike for the demo
 * @param {Date} [now] - override "now" so the spike window lines up with
 *        whenever you're actually running the demo, not wall-clock time
 */
function getAgentData(spike = false, now = new Date()) {
  const transactions = buildTransactionHistory(now, spike);

  // Flat rate fields kept for display/back-compat with anything still
  // reading them directly -- the v2 prediction engine uses `transactions`.
  const withdrawalRatePerHour = spike ? 60223 : 28500;
  const depositRatePerHour = spike ? 2000 : 5000;

  return {
    ...baseAgentInfo,
    transactions,
    withdrawalRatePerHour,
    depositRatePerHour,
    lastUpdated: new Date().toISOString()
  };
}

// Kept for any code expecting a static default export.
const mockAgentData = getAgentData(false);

module.exports = mockAgentData;
module.exports.getAgentData = getAgentData;
