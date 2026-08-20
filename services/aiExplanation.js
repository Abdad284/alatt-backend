// services/aiExplanation.js
const { GoogleGenerativeAI } = require("@google/generative-ai");

// Fallback explanation if API key is missing or call fails
function getFallbackExplanation(forecast, agentData) {
  if (forecast.riskLevel === "SAFE" || forecast.riskLevel === "LOW") {
    return "Your transaction activity is within normal range. Physical liquidity remains sufficient.";
  }
  return `Your withdrawal demand (₦${agentData.withdrawalRatePerHour.toLocaleString()}/hr) is significantly above your normal pattern. At this rate, your liquidity is projected to fall below your safety threshold by ${forecast.projectedExhaustionTime}.`;
}

async function generateAIExplanation(forecast, agentData) {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    return getFallbackExplanation(forecast, agentData);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    // gemini-3.6-flash is the current stable default as of mid-2026.
    // (gemini-2.5-flash still works but is scheduled to shut down Oct 16, 2026.)
    const model = genAI.getGenerativeModel({ model: "gemini-3.6-flash" });

    const prompt = `
      You are an AI liquidity advisor for ALAT AgentPro. 
      Agent Name: ${agentData.agentName}
      Current Physical Cash: ₦${agentData.currentCashBalance}
      Safety Threshold: ₦${agentData.safetyThreshold}
      Current Hourly Withdrawal Demand: ₦${agentData.withdrawalRatePerHour}
      Historical Average Demand: ₦${agentData.historicalAverageDemand}
      Risk Level: ${forecast.riskLevel}
      Projected Exhaustion Time: ${forecast.projectedExhaustionTime}

      Write a clear, professional 2-sentence summary explaining why cash is running low and what time the shortage is predicted.
    `;

    const result = await model.generateContent(prompt);
    return result.response.text();
  } catch (error) {
    console.error("Gemini API Error:", error.message);
    return getFallbackExplanation(forecast, agentData);
  }
}

module.exports = { generateAIExplanation };