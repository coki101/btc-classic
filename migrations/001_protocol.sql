BEGIN;
CREATE TABLE protocol_networks (id text PRIMARY KEY, manifest_hash char(64) NOT NULL, armed boolean NOT NULL DEFAULT false);
CREATE TABLE blocks (network_id text REFERENCES protocol_networks(id), height bigint CHECK(height>=0), hash char(64) NOT NULL, previous_hash char(64) NOT NULL, body jsonb NOT NULL, PRIMARY KEY(network_id,height), UNIQUE(network_id,hash));
CREATE TABLE genesis_events (network_id text PRIMARY KEY REFERENCES protocol_networks(id), state text NOT NULL DEFAULT 'PRE_GENESIS', target_time timestamptz NOT NULL, updated_at timestamptz NOT NULL DEFAULT now());
COMMIT;
