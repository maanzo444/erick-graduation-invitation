# Graduation invitation starter

## GitHub folder structure
Keep the folders exactly as shown:
- `public/index.html`
- `api/mpesa/config.js`
- `api/mpesa/push.js`
- `api/mpesa/callback.js`
- `vercel.json`
- `README.md`

## Vercel
Import this repository. Framework preset: Other. Root directory: `./`.
The included `vercel.json` sets the static output directory to `public`.

## Environment variables (sandbox only)
Set these in Vercel Project Settings > Environment Variables:
- `DARAJA_BASE_URL=https://sandbox.safaricom.co.ke`
- `DARAJA_CONSUMER_KEY` = your Daraja sandbox app consumer key
- `DARAJA_CONSUMER_SECRET` = your Daraja sandbox app consumer secret
- `DARAJA_SHORTCODE=174379`
- `DARAJA_PASSKEY` = sandbox passkey from Daraja
- `DARAJA_TRANSACTION_TYPE=CustomerPayBillOnline`
- `DARAJA_PARTY_B=174379`
- `CALLBACK_URL=https://YOUR-VERCEL-DOMAIN/api/mpesa/callback`

Redeploy after changing environment variables.

## Important safety and production notes
- This project is for sandbox testing only. Sandbox shortcode `174379` does not send real money to Till `6869567`.
- Confirm the correct production shortcode, passkey, transaction type and PartyB/Till mapping with Safaricom before live use.
- Never put consumer secrets or passkeys in browser code, GitHub, or chat.
- Guests should enter their PIN only in the official M-Pesa STK prompt.
- The callback endpoint here only logs and acknowledges callbacks. It does NOT securely verify, persist, reconcile, or prove payment. Do not display a "paid" status or rely on this starter for live money collection.
- Before accepting real contributions, implement secure callback validation, durable payment records, idempotency, and reconciliation/STK Query.
- Check Vercel plan terms for your intended payment-collection use.
