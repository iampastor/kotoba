# Run Kotoba in Docker

A multi-stage Dockerfile builds a small image (~200 MB) using Next.js's standalone output. Your `kotoba.md` and `progress.json` are bind-mounted, so the container reads and writes the same files you edit on the host.

## First-time setup

```bash
# 1. Make sure progress.json exists on the host (Docker would otherwise create
#    a directory in its place and the app couldn't write to it).
touch progress.json

# 2. Provide your Gemini API key.
#    Either export it in your shell:
export GEMINI_API_KEY=...your-key...
#    or copy .env.example to .env.local and put the key there:
cp .env.example .env.local   # then edit .env.local
```

## Build and run

```bash
docker compose up --build         # build the image and start the container
# in another terminal, or once running:
curl http://localhost:3000        # 200 OK from Next.js
```

Stop with `Ctrl+C`, or `docker compose down` from another terminal.

To rebuild after code changes: `docker compose up --build`.

## What's mounted

| Host | Container | Mode |
|------|-----------|------|
| `./kotoba.md` | `/app/kotoba.md` | read-only |
| `./progress.json` | `/app/progress.json` | read-write |

Edit `kotoba.md` on the host and reload the app to pick up changes. `progress.json` gets updated by the container when you finish a session or mark a word mastered.

## Accessing from your phone (same Wi-Fi)

The container already binds to `0.0.0.0:3000`. To reach it from the phone:

1. Find your Mac's LAN IP: `ipconfig getifaddr en0` (e.g. `192.168.1.42`).
2. From the phone's browser, open `http://192.168.1.42:3000`.
3. macOS may prompt to allow Docker through the firewall — allow it.

For access from outside your home network, layer on Tailscale or deploy this same image to the GCP VM described in [`DEPLOY.md`](DEPLOY.md).

## Using a different source file

Pass `KOTOBA_FILE` to point the container at another file. Mount the file at the same path, e.g.:

```bash
KOTOBA_FILE=/app/business.md docker compose up
# and add this to docker-compose.yml volumes:
#   - ./business.md:/app/business.md:ro
```
