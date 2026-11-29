module.exports = (req, res) => {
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

  const missing = required.filter(
    key => !process.env[key]
  );

  res.setHeader("Cache-Control", "no-store");
  res.status(200).json({
    ready: missing.length === 0,
    missing
  });
};
