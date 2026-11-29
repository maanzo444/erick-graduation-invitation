
const https = require("https");

function postJson(url, headers, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const u = new URL(url);

    const req = https.request({
      hostname: u.hostname,
      path: u.pathname + u.search,
      method: "POST",
      headers: {
        ...headers,
        "Content-Type": "application/json",
        "Content-Length": Buffer.byteLength(data)
      }
    }, (resp) => {
      let raw = "";
      resp.on("data", chunk => raw += chunk);
      resp.on("end", () => {
        try {
          resolve({ status: resp.statusCode, data: JSON.parse(raw) });
        } catch {
          resolve({ status: resp.statusCode, data: {} });
        }
      });
    });

    req.on("error", reject);
    req.write(data);
    req.end();
  });
}

module.exports = async (req, res) => {
  if (req.method !== "POST")
    return res.status(405).json({ error: "Method not allowed" });

  const env = process.env;
  const required = [
    "DARAJA_BASE_URL",
    "DARAJA_CONSUMER_KEY",
    "DARAJA_CONSUMER_SECRET",
    "DARAJA_SHORTCODE",
    "DARAJA_PASSKEY",
    "DARAJA_TRANSACTION_TYPE",
    "DARAJA_PARTY_B",
    "CALLBACK_URL"
  ];

  const missing = required.filter(k => !env[k]);
  if (missing.length)
    return res.status(503).json({ error: "Configuration incomplete", missing });

  let phone = String(req.body?.phone || "").replace(/\D/g, "");
  if (phone.startsWith("0")) phone = "254" + phone.slice(1);

  if (!/^254[17]\d{8}$/.test(phone))
    return res.status(400).json({ error: "Enter a valid Kenyan phone number." });

  try {
    const auth = Buffer.from(
      env.DARAJA_CONSUMER_KEY + ":" + env.DARAJA_CONSUMER_SECRET
    ).toString("base64");

    const tokenUrl = env.DARAJA_BASE_URL.replace(/\/$/, "") +
      "/oauth/v1/generate?grant_type=client_credentials";

    const token = await new Promise((resolve, reject) => {
      https.get(tokenUrl, {
        headers: { Authorization: "Basic " + auth }
      }, r => {
        let raw = "";
        r.on("data", c => raw += c);
        r.on("end", () => {
          try { resolve(JSON.parse(raw)); }
          catch { reject(new Error("Invalid token response")); }
        });
      }).on("error", reject);
    });

    if (!token.access_token)
      return res.status(502).json({ error: "Daraja authentication failed." });

    const d = new Date();
    const timestamp =
      d.getFullYear().toString() +
      String(d.getMonth()+1).padStart(2,"0") +
      String(d.getDate()).padStart(2,"0") +
      String(d.getHours()).padStart(2,"0") +
      String(d.getMinutes()).padStart(2,"0") +
      String(d.getSeconds()).padStart(2,"0");

    const password = Buffer.from(
      env.DARAJA_SHORTCODE + env.DARAJA_PASSKEY + timestamp
    ).toString("base64");

    const payload = {
      BusinessShortCode: env.DARAJA_SHORTCODE,
      Password: password,
      Timestamp: timestamp,
      TransactionType: env.DARAJA_TRANSACTION_TYPE,
      Amount: 100,
      PartyA: phone,
      PartyB: env.DARAJA_PARTY_B,
      PhoneNumber: phone,
      CallBackURL: env.CALLBACK_URL,
      AccountReference: "GRADUATION",
      TransactionDesc: "Graduation contribution"
    };

    const result = await postJson(
      env.DARAJA_BASE_URL.replace(/\/$/, "") +
      "/mpesa/stkpush/v1/processrequest",
      { Authorization: "Bearer " + token.access_token },
      payload
    );

    if (result.status >= 200 && result.status < 300 &&
        result.data.ResponseCode === "0") {
      return res.status(200).json({
        message: "Sandbox STK request accepted. Check your phone.",
        checkoutRequestId: result.data.CheckoutRequestID
      });
    }

    return res.status(502).json({
      error: result.data.errorMessage ||
        result.data.ResponseDescription ||
        "Daraja rejected the request."
    });

  
  } catch (error) {
    console.error("Daraja error:", error?.code || error?.message);
    return res.status(500).json({
      error: "Payment request failed",
      diagnostic: error?.code || error?.message || "Unknown error"
    });
}    
