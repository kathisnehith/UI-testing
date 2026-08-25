# SampleDemo

Minimal CherryPy UI demo with a dashboard page and JSON API.

## Setup

```bash
cd sampledemo
pip install -r requirements.txt
```

## Run

```bash
python app.py
```

Open [http://127.0.0.1:8080](http://127.0.0.1:8080).

## Endpoints

| Route | Method | Description |
|-------|--------|-------------|
| `/login` | GET/POST | Employee ID sign in (no password) |
| `/logout` | GET | Sign out |
| `/` | GET | Home UI (requires login) |
| `/flowchart` | GET | Interactive job flowchart (employee `99999` only) |
| `/dashboard` | GET | Analytics dashboard with charts (employee `99999` only) |
| `/about` | GET | About page |
| `/api/stats` | GET | Uptime and counters |
| `/api/echo` | POST | Echo JSON `{ "name", "note" }` |
| `/api/messages` | GET | Recent messages |
| `/api/messages` | DELETE | Clear messages |
| `/static/...` | GET | CSS / JS assets |
