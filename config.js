// Development fallback only. The server serves /config.js dynamically from
// lib/config.mjs + genesis.mjs (publicConfig), which overrides this file in
// production. Keep both in sync; env vars take precedence on the server.
window.BTCC_CONFIG={ca:'',twitter:'',bitcoinApi:'https://mempool.space/api',solanaRpc:'https://api.mainnet-beta.solana.com'};
