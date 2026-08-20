// routes/ussdRoutes.js
const express = require('express');
const router = express.Router();

// POST /api/ussd
router.post('/', (req, res) => {
  const { text } = req.body;
  let response = '';

  if (!text || text === '') {
    response = `CON Welcome to ALAT AgentPro
1. Check Liquidity Status
2. Request Cash Dispatch
3. Apply Overdraft
4. Hear Last Alert (Pidgin)`;
  } else if (text === '1') {
    response = `END Balance: N185,000
Status: WARNING
Shortage in: ~2h 14m`;
  } else if (text === '2') {
    response = `END Cash replenishment request submitted. Dispatcher ETA: 25 mins.`;
  } else if (text === '3') {
    response = `END N100,000 micro-overdraft approved. Funds moved to digital wallet.`;
  } else if (text === '4') {
    // USSD is text-only by design (feature phones), so "hearing" the alert
    // means triggering an SMS/voice-note delivery of the same Pidgin audio
    // used elsewhere, rather than playing audio inline here.
    response = `END Voice alert sent to your registered phone number.`;
  } else {
    response = `END Invalid selection. Try again.`;
  }

  res.set('Content-Type', 'text/plain');
  res.send(response);
});

module.exports = router;