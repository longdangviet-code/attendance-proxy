const https = require('https');

exports.handler = async function(event, context) {
  const headers = {
    "Access-Control-Allow-Origin": "*",
    "Access-Control-Allow-Methods": "POST, OPTIONS",
    "Access-Control-Allow-Headers": "Content-Type"
  };

  if (event.httpMethod === "OPTIONS") {
    return { statusCode: 204, headers };
  }

  try {
    if (!event.body) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Empty body' }) };
    }
    const body = JSON.parse(event.body);

    if (!body.mssv || !body.photo || !body.session || !body.name) {
      return { statusCode: 400, headers, body: JSON.stringify({ error: 'Missing required fields (mssv/name/session/photo)' }) };
    }

    const FLOW_URL = process.env.FLOW_WEBHOOK_URL;
    const FLOW_TOKEN = process.env.FLOW_API_TOKEN;

    if (!FLOW_URL || !FLOW_TOKEN) {
      return { statusCode: 500, headers, body: JSON.stringify({ error: 'Server not configured' }) };
    }

    const fetch = (url, options) => new Promise((resolve, reject) => {
      const u = new URL(url);
      const req = https.request(u, {
        method: options.method || 'POST',
        headers: options.headers || {}
      }, (res) => {
        let data = '';
        res.on('data', chunk => data += chunk);
        res.on('end', () => resolve({ status: res.statusCode, text: data }));
      });
      req.on('error', (e) => reject(e));
      if (options.body) req.write(options.body);
      req.end();
    });

    const forwardResp = await fetch(FLOW_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'x-api-key': FLOW_TOKEN },
      body: JSON.stringify(body)
    });

    return {
      statusCode: forwardResp.status || 200,
      headers,
      body: forwardResp.text || ''
    };

  } catch (err) {
    return { statusCode: 500, headers, body: JSON.stringify({ error: err.message }) };
  }
};
