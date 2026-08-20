// routes/authRoutes.js
const express = require('express');
const router = express.Router();

// In-memory array acting as a temporary database for hackathon demo
const agents = [
  {
    agentId: 'AGT-23061',
    businessName: 'Amina POS Store',
    phoneNumber: '08031234567',
    state: 'Lagos State',
    pin: '123456'
  }
];

// 1. Agent Registration Endpoint
router.post('/register', (req, res) => {
  const { businessName, phoneNumber, state, pin } = req.body;

  if (!businessName || !phoneNumber || !pin) {
    return res.status(400).json({ success: false, message: 'Please fill in all required fields.' });
  }

  // Check if agent already exists
  const existingAgent = agents.find(a => a.phoneNumber === phoneNumber);
  if (existingAgent) {
    return res.status(400).json({ success: false, message: 'An agent with this phone number already exists.' });
  }

  // Generate Agent ID (e.g., AGT-23061)
  const agentId = 'AGT-' + Math.floor(10000 + Math.random() * 90000);

  const newAgent = {
    agentId,
    businessName,
    phoneNumber,
    state: state || 'Lagos State',
    pin
  };

  agents.push(newAgent);

  res.status(201).json({
    success: true,
    message: 'Agent Terminal created successfully!',
    agent: {
      agentId: newAgent.agentId,
      businessName: newAgent.businessName,
      phoneNumber: newAgent.phoneNumber,
      state: newAgent.state
    }
  });
});

// 2. Agent Login Endpoint
router.post('/login', (req, res) => {
  const { identifier, pin } = req.body; // identifier = phone number or email

  const agent = agents.find(
    a => (a.phoneNumber === identifier || a.agentId === identifier) && a.pin === pin
  );

  if (!agent) {
    return res.status(401).json({ success: false, message: 'Invalid credentials or PIN.' });
  }

  res.json({
    success: true,
    message: 'Login successful',
    agent: {
      agentId: agent.agentId,
      businessName: agent.businessName,
      phoneNumber: agent.phoneNumber,
      state: agent.state
    }
  });
});

module.exports = router;