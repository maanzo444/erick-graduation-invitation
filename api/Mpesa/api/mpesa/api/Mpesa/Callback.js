
module.exports = (req, res) => {
  if (req.method !== "POST") {
    return res.status(405).json({
      ResultCode: 1,
      ResultDesc: "Method not allowed"
    });
  }

  // Starter callback: acknowledges and logs the
  // Daraja response. It does not verify or store payments.
  console.log(
    "Daraja callback received:",
    JSON.stringify(req.body || {})
  );

  return res.status(200).json({
    ResultCode: 0,
    ResultDesc: "Accepted"
  });
};
