const https = require("https");

function postJson(url, headers, body) {
  return new Promise((resolve, reject) => {
    const data = JSON.stringify(body);
    const u = new URL(url);
    const req = https.request({
      hostname: u.hostname, path: u.pathname + u.search, method: "POST",
      headers: { ...headers, "Content-Type": "application/json", "Content-Length": Buffer.byteLength(data) }
    }, (resp) => {
      let raw = "";
      resp.on("data", (chunk) => raw += chunk);
      resp.on("end", () => {
        let parsed;
        try { parsed = JSON.parse(raw); } catch { parsed = { raw }; }
        resolve({ status: resp.statusCode, data: parsed });
      });
    });
    req.on("error", reject);
    req.write(data); req.end();
  });
}

module.exports = async (req, res) => {
  if (req.method !== "POST") return res.status(405).json({ error: "Method not allowed" });
  const env = process.env;
  const required = ["DARAJA_BASE_URL","DARAJA_CONSUMER_KEY","DARAJA_CONSUMER_SECRET","DARAJA_SHORTCODE","DARAJA_PASSKEY","DARAJA_TRANSACTION_TYPE","DARAJA_PARTY_B","CALLBACK_URL"];
  const missing = required.filter((k) => !env[k]);
  if (missing.length) return res.status(503).json({ error: "Payment configuration incomplete", missing });

  const rawPhone = String((req.body && req.body.phone) || "").replace(/[^\d]/g, "");
  let phone = rawPhone;
  if (phone.startsWith("0")) phone = "254" + phone.slice(1);
  if (phone.startsWith("+")) phone = phone.slice(1);
  if (!/^2547\d{8}$/.test(phone) && !/^2541\d{8}$/.test(phone)) {
    return res.status(400).json({ error: "Enter a valid Kenyan M-Pesa number, for example 0712345678." });
  }

  try {
    const auth = Buffer.from(env.DARAJA_CONSUMER_KEY + ":" + env.DARAJA_CONSUMER_SECRET).toString("base64");
    const tokenUrl = env.DARAJA_BASE_URL.replace(/\/$/, "") + "/oauth/v1/generate?grant_type=client_credentials";
    const tokenResult = await new Promise((resolve, reject) => {
      https.get(tokenUrl, { headers: { Authorization: "Basic " + auth } }, (r) => {
        let raw = ""; r.on("data", c => raw += c); r.on("end", () => {
          try { resolve({ status: r.statusCode, data: JSON.parse(raw) }); }
          catch { resolve({ status: r.statusCode, data: {} }); }
        });
      }).on("error", reject);
    });
    if (!tokenResult.data.access_token) return res.status(502).json({ error: "Could not authenticate with Daraja. Check sandbox credentials." });

    const date = new Date();
    const timestamp = date.getFullYear().toString() +
      String(date.getMonth()+1).padStart(2,"0") + String(date.getDate()).padStart(2,"0") +
      String(date.getHours()).padStart(2,"0") + String(date.getMinutes()).padStart(2,"0") +
      String(date.getSeconds()).padStart(2,"0");
    const password = Buffer.from(env.DARAJA_SHORTCODE + env.DARAJA_PASSKEY + timestamp).toString("base64");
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
    const result = await postJson(env.DARAJA_BASE_URL.replace(/\/$/, "") + "/mpesa/stkpush/v1/processrequest",
      { Authorization: "Bearer " + tokenResult.data.access_token }, payload);
    if (result.status >= 200 && result.status < 300 && result.data.ResponseCode === "0") {
      return res.status(200).json({ message: "Sandbox STK request accepted. Check the phone for the test prompt.", checkoutRequestId: result.data.CheckoutRequestID });
    }
    return res.status(502).json({ error: result.data.errorMessage || result.data.ResponseDescription || "Daraja did not accept the STK request.", details: result.data });
  } catch (error) {
    return res.status(500).json({ error: "Payment request failed. Check the Vercel function logs." });
  }
};
