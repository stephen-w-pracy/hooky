Sure!

---

# Hooky

A minimal webhook inspector for lab environments. Hooky accepts incoming HTTP POST requests and displays their payloads in a browser UI in real time.

## Features

- **Live updates** via server-sent events — payloads appear in the browser without a page refresh
- **Pretty-printed JSON** with syntax highlighting
- **Locale-aware timestamps** displayed in the visitor's local time
- **Newest-first** ordering with auto-expand on arrival
- **In-memory storage** — no database, no persistence between restarts

## Usage

```bash
npm start
```

By default the server listens on `127.0.0.1:3084`. Both the port and the maximum number of stored payloads are configurable via environment variables:

| Variable          | Default | Description                         |
| ---               | ---     | ---                                 |
| `HOOKY_PORT`      | `3084`  | Port the server listens on          |
| `HOOKY_MAX_HOOKS` | `100`   | Maximum payloads retained in memory |

## Endpoints

| Method | Path       | Description                         |
|--------|------------|-------------------------------------|
| `POST` | `/webhook` | Receive a webhook payload           |
| `GET`  | `/events`  | SSE stream for live browser updates |
| `GET`  | `/hooks`   | All stored payloads as JSON         |
| `GET`  | `/`        | Browser UI                          |

## Notes

- No runtime dependencies — requires only Node.js 18 or later
- When deployed behind nginx, ensure `proxy_buffering off` is set on the proxy location so SSE events are not held in the buffer
