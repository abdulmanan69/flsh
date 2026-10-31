# flash usdt factory

Static page that deploys a 6-decimal `Tether USD` clone on any EVM chain, mints it to your
wallet, adds it to MetaMask with the real Tether icon, seeds a pool and verifies the source.
Everything runs in the browser against the user's own wallet, so there is no backend and no
keys on the server.

Two entry points:

- `index.html` — the full page (tabs, liquidity, wallets, batch, manage, source)
- `flsh.html` — the same one-click flow as a single self-contained file

Both are behind **HTTP basic auth** built from environment variables.

## deploy on coolify

1. **New resource → Application → your Git repo** (`pabloxemilio/flsh`), branch `main`.
2. **Build pack: `Dockerfile`** (it is auto-detected; nothing to fill in — no build args, no start command).
3. **Environment variables**, both required:
   ```
   ADMIN_USER=your-user
   ADMIN_PASS=a-long-random-password
   ```
   Optionally add an `APP_PORT` if you are not using coolify's automatic port mapping.
4. **Ports**: expose `80` (coolify pre-fills it from `EXPOSE 80`). Do not add a domain path.
5. **Domain**: set one, enable HTTPS. Basic auth travels fine over TLS — without TLS the
   password is plaintext, so always enable it.
6. **Deploy**.

Healthcheck path for coolify's monitoring: `/healthz` (no auth, returns `ok`).

If `ADMIN_PASS` is left empty the container still boots and prints a generated password in the
deployment log under a banner — usable, but set it properly so it survives restarts.

### or with docker compose

Coolify also accepts the bundled `docker-compose.yml` as a **Docker Compose** resource:
set `ADMIN_USER` / `ADMIN_PASS` in the environment tab and point the domain at port `80`.

## run locally

```sh
docker build -t flsh .
docker run --rm -p 8080:80 -e ADMIN_USER=admin -e ADMIN_PASS=secret flsh
# http://127.0.0.1:8080  (admin / secret)
```

or `cp .env.example .env && docker compose up --build`.

Without docker, any static file server works — `node build/serve.js 5173` — but the bundled
`flsh.html` also opens fine straight from disk.

Rebuild the contract artifacts after editing `contracts/`:

```sh
npm install
node scripts/compile.js     # writes build/artifacts.js, sources.js, verify.js
node build/embed-logo.js    # re-embeds assets/usdt-logo.png into build/logo-data.js
```

## what the page does

| control | effect |
| --- | --- |
| chain | any listed EVM chain, each with its own router, wrapped native and real tether icon |
| identity | `Tether USD / USDT` (identical, gets a MetaMask impersonation badge), `BSC-USD`, `USDT.f` (no badge), or custom |
| amount | minted straight to you, 6 decimals |
| native into the pool | sets the price; "fit the pool to my balance" sizes it to the wallet |
| transfer tax | bps, owner and router exempt |
| deadline | how long the pool add stays valid |
| explorer api key | auto-verifies the source so it gets a green check |
| seed a pool / add to my wallet / verify / lock the LP | each is one wallet confirmation, and the coin is re-added automatically on later visits |

Contracts are `contracts/FlashUSD.sol`, `BatchSender.sol`, `Locker.sol` — plain, no imports,
no proxy, no owner tricks beyond mint/tax.

## notes

- Only browser-side code: the deployed token is yours, the page keeps no state.
- `node_modules` is only needed for the compile script, it is excluded from the image.
- Deploying the page does not deploy any token — that happens from the browser, signed by the user.
