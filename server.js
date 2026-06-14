const express = require('express');
const axios = require('axios');
const cors = require('cors');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 3000;

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));

// Environment variables check
const SMM_API_URL = process.env.SMM_API_URL;
const SMM_API_KEY = process.env.SMM_API_KEY;
const SMM_SERVICE_ID = process.env.SMM_SERVICE_ID;

if (!SMM_API_URL || !SMM_API_KEY || !SMM_SERVICE_ID) {
  console.error('❌ ERROR: Environment variables missing! Check .env file');
}

// ==================== ROUTES ====================

// Home route - Frontend serve করবে
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

// Health check
app.get('/health', (req, res) => {
  res.json({ 
    status: '✅ Server is running',
    timestamp: new Date().toISOString(),
    uptime: process.uptime()
  });
});

// ==================== ORDER ENDPOINTS ====================

// POST endpoint - Frontend form থেকে order
app.post('/api/order', async (req, res) => {
  const { link, quantity } = req.body;

  if (!link || !quantity) {
    return res.status(400).json({
      success: false,
      error: 'link এবং quantity দুটোই দিতে হবে'
    });
  }

  if (!link.includes('tiktok.com')) {
    return res.status(400).json({
      success: false,
      error: 'শুধুমাত্র TikTok video URL দিতে হবে'
    });
  }

  try {
    const response = await axios.post(SMM_API_URL, {
      key: SMM_API_KEY,
      action: 'add',
      service: SMM_SERVICE_ID,
      link: link,
      quantity: parseInt(quantity)
    });

    if (response.data.error) {
      return res.status(400).json({
        success: false,
        error: response.data.error
      });
    }

    res.json({
      success: true,
      message: '✅ Order সফলভাবে পাঠানো হয়েছে!',
      order_id: response.data.order,
      link: link,
      quantity: quantity
    });
  } catch (error) {
    console.error('Order Error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message,
      details: error.response?.data
    });
  }
});

// GET endpoint - URL দিয়ে সরাসরি order
app.get('/api/order', async (req, res) => {
  const { link, quantity } = req.query;

  if (!link || !quantity) {
    return res.status(400).json({
      success: false,
      error: 'link এবং quantity দুটোই দিতে হবে',
      example: '/api/order?link=https://tiktok.com/@user/video/123&quantity=1000'
    });
  }

  if (!link.includes('tiktok.com')) {
    return res.status(400).json({
      success: false,
      error: 'শুধুমাত্র TikTok video URL দিতে হবে'
    });
  }

  try {
    const response = await axios.post(SMM_API_URL, {
      key: SMM_API_KEY,
      action: 'add',
      service: SMM_SERVICE_ID,
      link: link,
      quantity: parseInt(quantity)
    });

    if (response.data.error) {
      return res.status(400).json({
        success: false,
        error: response.data.error
      });
    }

    res.json({
      success: true,
      message: '✅ Order সফলভাবে পাঠানো হয়েছে!',
      order_id: response.data.order,
      link: link,
      quantity: quantity,
      data: response.data
    });
  } catch (error) {
    console.error('Order Error:', error.message);
    res.status(500).json({
      success: false,
      error: error.message,
      details: error.response?.data
    });
  }
});

// ==================== STATUS ENDPOINT ====================

app.get('/api/status', async (req, res) => {
  const { order_id } = req.query;

  if (!order_id) {
    return res.status(400).json({
      success: false,
      error: 'order_id দিতে হবে'
    });
  }

  try {
    const response = await axios.post(SMM_API_URL, {
      key: SMM_API_KEY,
      action: 'status',
      order: order_id
    });

    res.json({
      success: true,
      order_id: order_id,
      status: response.data.status,
      charge: response.data.charge,
      start_count: response.data.start_count,
      remains: response.data.remains,
      currency: response.data.currency
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ==================== BALANCE ENDPOINT ====================

app.get('/api/balance', async (req, res) => {
  try {
    const response = await axios.post(SMM_API_URL, {
      key: SMM_API_KEY,
      action: 'balance'
    });

    res.json({
      success: true,
      balance: response.data.balance,
      currency: response.data.currency
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ==================== SERVICES LIST ====================

app.get('/api/services', async (req, res) => {
  try {
    const response = await axios.post(SMM_API_URL, {
      key: SMM_API_KEY,
      action: 'services'
    });

    // শুধু TikTok views services filter করবে
    const tiktokServices = response.data.filter(service => 
      service.name.toLowerCase().includes('tiktok') && 
      service.name.toLowerCase().includes('view')
    );

    res.json({
      success: true,
      total: tiktokServices.length,
      services: tiktokServices
    });
  } catch (error) {
    res.status(500).json({
      success: false,
      error: error.message
    });
  }
});

// ==================== 404 HANDLER ====================

app.use((req, res) => {
  res.status(404).json({
    success: false,
    error: 'Route পাওয়া যায়নি',
    available_routes: [
      'GET /',
      'GET /health',
      'POST /api/order',
      'GET /api/order?link=XXX&quantity=YYY',
      'GET /api/status?order_id=XXX',
      'GET /api/balance',
      'GET /api/services'
    ]
  });
});

// ==================== START SERVER ====================

app.listen(PORT, () => {
  console.log(`🚀 Server চলছে port ${PORT} এ`);
  console.log(`🌐 Local: http://localhost:${PORT}`);
});