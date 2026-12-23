import {genesisState,publicConfig} from '../genesis.mjs';

export const VERSION='4.0.0-alpha.1';

export const UPSTREAM={
 bitcoin:['https://mempool.space/api','https://blockstream.info/api'],
 hashrate:{
  mempool:'https://mempool.space/api/v1/mining/hashrate/3d',
  blockchain:'https://api.blockchain.info/charts/hash-rate?timespan=2days&format=json',
  blockchair:'https://api.blockchair.com/bitcoin/stats',
 },
 height:{
  mempool:'https://mempool.space/api/blocks/tip/height',
  blockstream:'https://blockstream.info/api/blocks/tip/height',
  blockchain:'https://blockchain.info/q/getblockcount',
  blockcypher:'https://api.blockcypher.com/v1/btc/main',
  blockchair:'https://api.blockchair.com/bitcoin/stats',
 },
 solana(){
  return [process.env.SOLANA_RPC_URL,'https://solana-rpc.publicnode.com','https://api.mainnet-beta.solana.com','https://rpc.ankr.com/solana'].filter(Boolean);
 },
};

export const limits={
 timeoutMs:4500,
 cacheTtl:60000,
 cacheMaxEntries:256,
 pagination:{limit:{min:1,max:100},offset:{min:0,max:10000}},
 maxQueryBytes:70000, // keep under Node's default header size limit
};

// Only these proxied Bitcoin paths are allowed through /api/bitcoin/query.
export const btcPaths=/^\/(?:blocks(?:\/tip\/height)?|block-height\/\d{1,10}|block\/[a-f0-9]{64}|tx\/[a-f0-9]{64}|address\/[a-zA-Z0-9]{20,100}|v1\/fees\/recommended|mempool|v1\/mining\/hashrate\/3d)$/;

export const securityHeaders={
 'X-Content-Type-Options':'nosniff',
 'Referrer-Policy':'no-referrer',
 'X-Frame-Options':'DENY',
 // Scripts/styles are same-origin only; data:/blob: allowed for canvas exports and inline SVG.
 'Content-Security-Policy':"default-src 'self'; script-src 'self'; style-src 'self'; img-src 'self' data: blob:; connect-src 'self'; font-src 'self'; object-src 'none'; base-uri 'self'; form-action 'self'; frame-ancestors 'none'",
};

export function configSnapshot(env=process.env){
 return {public:publicConfig(env),genesis:genesisState(Date.now(),env)};
}
