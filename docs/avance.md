# Fase 01 — Genesis Identity

Implementados: identidad inicial, API /api/genesis, /api/config, configuración pública CA/X, cuenta atrás sincronizada con reloj monotónico, estado pendiente al llegar a cero. Se conserva la aplicación anterior. Variables: GENESIS_TARGET_UTC (2027-01-01T00:00:00Z), GENESIS_EVENT_ENABLED (false desactiva), TOKEN_CONTRACT_ADDRESS, X_PROFILE_URL. La validación CA es estructural, no verifica mint on-chain. No existe bloque propio ni persistencia de evento todavía. Pruebas añadidas, ejecución pendiente. Three.js, recursos AAA, QA visual, Phantom móvil y preview pendientes. No modificar main sin autorización.

## Ampliación
Timeline sincronizada con API, Three.js 0.170.0 desde CDN fijado, escena procedural PBR, fallback Canvas, emblema SVG 3840×2160, enlace Phantom móvil y accountChanged. Pendiente comprobar CDN, WebGL, rendimiento, capturas, wallet en dispositivo real y pruebas automatizadas. No se certifica calidad AAA. No se ha modificado main.

## Fase 02 inicial
Motor testnet aislado, SHA256d, Merkle con separación de dominios, cabecera binaria big endian, PoW síncrono acotado para pruebas locales, validación de enlaces, manifiesto no sellado, API lectura y migración inicial no aplicada. Sin minería pública ni génesis oficial. Pendientes workers, firmas, pruebas Merkle, PostgreSQL conectado, scheduler, mempool, SSE, CLI, QA y preview. Pruebas añadidas no ejecutadas. No modificar main.
