// routes/extraRoutes.js
const express = require('express');
const router = express.Router();
const { synthesizeVoice } = require('../services/voiceLayer');

// 1. YarnGPT / Multilingual Audio Endpoint (P1)
// POST /api/extra/tts  { text, language }
router.post('/tts', async (req, res) => {
  const { text, language = 'english' } = req.body;

  if (!text) {
    return res.status(400).json({ success: false, error: 'text is required' });
  }

  const result = await synthesizeVoice(text, { language });

  if (!result.success) {
    // Graceful degradation: tell the caller synthesis failed rather than
    // silently returning fake audio. The frontend should fall back to
    // displaying the text alert if this happens.
    return res.status(200).json({
      success: false,
      language,
      message: text,
      error: result.error,
      note: 'Live synthesis unavailable -- display text alert as fallback.'
    });
  }

  res.json({
    success: true,
    language,
    message: text,
    audioDataUrl: result.audioDataUrl
  });
});

// 2. WhatsApp Voice-Note Simulation (P2)
router.post('/whatsapp/send-voicenote', (req, res) => {
  const { phone } = req.body;
  res.json({
    success: true,
    platform: "WhatsApp Business API",
    recipient: phone || "+2348000000000",
    status: "DELIVERED",
    message: "Voice note alert delivered to agent WhatsApp."
  });
});

// 3. Logistics Replenishment Dispatch Simulation (P2)
router.post('/logistics/dispatch', (req, res) => {
  res.json({
    success: true,
    trackingId: "DISPATCH_" + Math.floor(100000 + Math.random() * 900000),
    riderName: "Suleiman Ibrahim (ALAT Secure Logistics)",
    riderPhone: "+2348030001122",
    estimatedArrival: "25 minutes",
    status: "RIDER_EN_ROUTE"
  });
});

module.exports = router;