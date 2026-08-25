"""SampleDemo — a small CherryPy UI with JSON API endpoints."""

from __future__ import annotations

import json
import os
import re
import time
from datetime import datetime, timezone
from typing import Any

import cherrypy


BASE_DIR = os.path.dirname(os.path.abspath(__file__))
STATIC_DIR = os.path.join(BASE_DIR, "static")
TEMPLATE_DIR = os.path.join(BASE_DIR, "templates")

EMPLOYEE_ID_RE = re.compile(r"^\d{1,6}$")
PRIVILEGED_EMPLOYEE_ID = "99999"


def load_template(name: str) -> str:
    path = os.path.join(TEMPLATE_DIR, name)
    with open(path, encoding="utf-8") as fh:
        return fh.read()


def render_template(name: str, **context: str) -> bytes:
    content = load_template(name)
    for key, value in context.items():
        content = content.replace("{{ " + key + " }}", value)
    return content.encode("utf-8")


def json_response(payload: Any, status: int = 200) -> bytes:
    cherrypy.response.status = status
    cherrypy.response.headers["Content-Type"] = "application/json; charset=utf-8"
    return json.dumps(payload).encode("utf-8")


def parse_json_body() -> dict[str, Any]:
    raw = cherrypy.request.body.read()
    if not raw:
        return {}
    try:
        data = json.loads(raw.decode("utf-8"))
    except (UnicodeDecodeError, json.JSONDecodeError) as exc:
        raise cherrypy.HTTPError(400, f"Invalid JSON: {exc}") from exc
    if not isinstance(data, dict):
        raise cherrypy.HTTPError(400, "JSON body must be an object")
    return data


def is_logged_in() -> bool:
    return bool(cherrypy.session.get("logged_in"))


def current_user() -> dict[str, str]:
    employee_id = cherrypy.session.get("employee_id", "")
    return {
        "employee_id": employee_id,
        "display_name": cherrypy.session.get("display_name", ""),
        "can_access_privileged": can_access_privileged(employee_id),
    }


def can_access_privileged(employee_id: str | None = None) -> bool:
    if employee_id is None:
        employee_id = cherrypy.session.get("employee_id", "")
    return employee_id == PRIVILEGED_EMPLOYEE_ID


def can_access_flowchart(employee_id: str | None = None) -> bool:
    return can_access_privileged(employee_id)


def require_login() -> None:
    if not is_logged_in():
        raise cherrypy.HTTPRedirect("/login", status=302)


def require_privileged_access() -> None:
    require_login()
    if not can_access_privileged():
        raise cherrypy.HTTPRedirect("/", status=302)


def require_flowchart_access() -> None:
    require_privileged_access()


def user_nav_html() -> str:
    user = current_user()
    return (
        f'<div class="user-badge">'
        f'<span>Signed in as <strong>{user["display_name"]}</strong> '
        f'(<span style="font-family:var(--mono)">{user["employee_id"]}</span>)</span>'
        f'<a class="logout-link" href="/logout">Sign out</a>'
        f"</div>"
    )


def privileged_nav_html() -> str:
    if can_access_privileged():
        return (
            '<a href="/flowchart">Flowchart</a>'
            '<a href="/dashboard">Dashboard</a>'
        )
    return ""


def privileged_button_html() -> str:
    if can_access_privileged():
        return (
            '<p style="margin-top: 1rem;">'
            '<a href="/flowchart" class="btn">Flowchart</a> '
            '<a href="/dashboard" class="btn secondary">Dashboard</a>'
            "</p>"
        )
    return ""


def flowchart_nav_html() -> str:
    return privileged_nav_html()


def flowchart_button_html() -> str:
    return privileged_button_html()


def page_context(**extra: str) -> dict[str, str]:
    context = {
        "user_nav": user_nav_html(),
        "flowchart_nav": privileged_nav_html(),
        "flowchart_button": privileged_button_html(),
        "privileged_nav": privileged_nav_html(),
        "privileged_button": privileged_button_html(),
        "flowchart_note": PRIVILEGED_EMPLOYEE_ID,
        "privileged_note": PRIVILEGED_EMPLOYEE_ID,
    }
    context.update(extra)
    return context


class SampleDemo:
    """Root application: pages + API."""

    def __init__(self) -> None:
        self.started_at = time.time()
        self.request_count = 0
        self.messages: list[dict[str, str]] = []

    def _bump(self) -> None:
        self.request_count += 1

    def _uptime(self) -> str:
        seconds = int(time.time() - self.started_at)
        mins, secs = divmod(seconds, 60)
        hours, mins = divmod(mins, 60)
        if hours:
            return f"{hours}h {mins}m {secs}s"
        if mins:
            return f"{mins}m {secs}s"
        return f"{secs}s"

    @cherrypy.expose
    def index(self) -> bytes:
        require_login()
        cherrypy.response.headers["Content-Type"] = "text/html; charset=utf-8"
        user = current_user()
        return render_template(
            "index.html",
            **page_context(
                welcome_name=user["display_name"],
                employee_id=user["employee_id"],
            ),
        )

    @cherrypy.expose
    def about(self) -> bytes:
        require_login()
        cherrypy.response.headers["Content-Type"] = "text/html; charset=utf-8"
        return render_template("about.html", **page_context())

    @cherrypy.expose
    def flowchart(self) -> bytes:
        require_flowchart_access()
        cherrypy.response.headers["Content-Type"] = "text/html; charset=utf-8"
        return render_template("flowchart.html", **page_context())

    @cherrypy.expose
    def dashboard(self) -> bytes:
        require_privileged_access()
        cherrypy.response.headers["Content-Type"] = "text/html; charset=utf-8"
        return render_template("dashboard.html", **page_context())

    @cherrypy.expose
    @cherrypy.tools.allow(methods=["GET", "POST"])
    def login(self, employee_id: str = "") -> bytes:
        if is_logged_in():
            raise cherrypy.HTTPRedirect("/", status=302)

        if cherrypy.request.method == "POST":
            employee_id = employee_id.strip()

            if not EMPLOYEE_ID_RE.match(employee_id):
                raise cherrypy.HTTPRedirect(
                    "/login?error=Please+enter+a+valid+numeric+employee+ID.",
                    status=302,
                )

            cherrypy.session["logged_in"] = True
            cherrypy.session["employee_id"] = employee_id
            cherrypy.session["display_name"] = f"Employee {employee_id}"
            cherrypy.session["can_access_flowchart"] = employee_id == PRIVILEGED_EMPLOYEE_ID
            raise cherrypy.HTTPRedirect("/", status=302)

        cherrypy.response.headers["Content-Type"] = "text/html; charset=utf-8"
        return render_template("login.html")

    @cherrypy.expose
    def logout(self) -> None:
        cherrypy.session.clear()
        raise cherrypy.HTTPRedirect("/login", status=302)

    @cherrypy.expose
    @cherrypy.tools.allow(methods=["GET", "POST", "DELETE"])
    def api(self, *path: str, **_kwargs: Any) -> bytes:
        """Dispatch /api/* routes."""
        require_login()
        self._bump()
        route = "/".join(path)
        method = cherrypy.request.method.upper()

        if route == "stats":
            if method != "GET":
                raise cherrypy.HTTPError(405, "Method not allowed")
            user = current_user()
            return json_response(
                {
                    "uptime": self._uptime(),
                    "uptime_seconds": int(time.time() - self.started_at),
                    "request_count": self.request_count,
                    "message_count": len(self.messages),
                    "server": "CherryPy",
                    "user": user,
                }
            )

        if route == "messages":
            if method == "GET":
                return json_response({"messages": list(reversed(self.messages[-20:]))})
            if method == "DELETE":
                self.messages.clear()
                return json_response({"ok": True, "message_count": 0})
            raise cherrypy.HTTPError(405, "Method not allowed")

        if route == "echo":
            if method != "POST":
                raise cherrypy.HTTPError(405, "Method not allowed")
            body = parse_json_body()
            name = str(body.get("name", "")).strip() or "guest"
            note = str(body.get("note", "")).strip() or "(no note)"
            created = datetime.now(timezone.utc).strftime("%H:%M:%S UTC")
            entry = {"text": f"{name}: {note}", "created_at": created}
            self.messages.append(entry)
            return json_response(
                {
                    "ok": True,
                    "greeting": f"Hello, {name}!",
                    "note": note,
                    "stored": entry,
                    "total_messages": len(self.messages),
                }
            )

        raise cherrypy.HTTPError(404, f"Unknown API route: /api/{route}")


def main() -> None:
    conf = {
        "global": {
            "server.socket_host": "127.0.0.1",
            "server.socket_port": 8080,
            "engine.autoreload.on": True,
        },
        "/": {
            "tools.sessions.on": True,
            "tools.sessions.timeout": 60,
        },
        "/static": {
            "tools.staticdir.on": True,
            "tools.staticdir.dir": STATIC_DIR,
            "tools.sessions.on": False,
        },
    }

    cherrypy.tree.mount(SampleDemo(), "/", conf)
    cherrypy.config.update({"request.show_tracebacks": True})

    print("SampleDemo running at http://127.0.0.1:8080")
    print("Sign in at http://127.0.0.1:8080/login")
    cherrypy.engine.start()
    cherrypy.engine.block()


if __name__ == "__main__":
    main()
