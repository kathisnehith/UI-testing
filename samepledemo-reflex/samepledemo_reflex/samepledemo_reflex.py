import reflex as rx


class AuthState(rx.State):
    """The brain of the app that holds user data."""

    username: str = ""
    password: str = ""
    is_logged_in: bool = False
    active_tab: str = "dashboard"
    from_date: str = ""
    to_date: str = ""
    subtype: str = "Subtime"
    status: str = "Status"
    last_refreshed: str = "Aug 19 10:04:23"

    @rx.event
    def set_username(self, value: str):
        self.username = value

    @rx.event
    def set_password(self, value: str):
        self.password = value

    @rx.event
    def login(self):
        if self.username == "admin" and self.password == "secret":
            self.is_logged_in = True
            self.password = ""
            return rx.redirect("/dashboard")
        return rx.window_alert("Invalid credentials. Try admin / secret")

    @rx.event
    def logout(self):
        self.is_logged_in = False
        self.username = ""
        self.password = ""
        return rx.redirect("/")

    @rx.event
    def set_active_tab(self, value: str):
        self.active_tab = value

    @rx.event
    def set_from_date(self, value: str):
        self.from_date = value

    @rx.event
    def set_to_date(self, value: str):
        self.to_date = value

    @rx.event
    def set_subtype(self, value: str):
        self.subtype = value

    @rx.event
    def set_status(self, value: str):
        self.status = value

    @rx.event
    def refresh_dashboard(self):
        self.last_refreshed = "Just now"

    @rx.event
    def check_login(self):
        """Security check to run before loading protected pages."""
        if not self.is_logged_in:
            return rx.redirect("/")


def login_page() -> rx.Component:
    return rx.center(
        rx.vstack(
            rx.heading("System Login", size="8", color="#1e293b", margin_bottom="1em"),
            rx.input(
                placeholder="Username (admin)",
                value=AuthState.username,
                on_change=AuthState.set_username,
                border_color="#cbd5e1",
                width="100%",
            ),
            rx.input(
                placeholder="Password (secret)",
                type="password",
                value=AuthState.password,
                on_change=AuthState.set_password,
                border_color="#cbd5e1",
                width="100%",
            ),
            rx.button(
                "Sign In",
                on_click=AuthState.login,
                bg_color="#3b82f6",
                color="white",
                width="100%",
                margin_top="1em",
            ),
            padding="2em",
            border_radius="12px",
            box_shadow="0 4px 6px -1px rgb(0 0 0 / 0.1)",
            bg="white",
            width="400px",
        ),
        height="100vh",
        bg_color="#f8fafc",
    )


def tab_button(label: str, value: str) -> rx.Component:
    return rx.button(
        label,
        on_click=AuthState.set_active_tab(value),
        variant=rx.cond(AuthState.active_tab == value, "solid", "ghost"),
        bg=rx.cond(AuthState.active_tab == value, "#e0f2fe", "transparent"),
        color="#0f172a",
        border_radius="9999px",
        border=rx.cond(AuthState.active_tab == value, "1px solid #38bdf8", "1px solid transparent"),
        padding_x="1.25em",
    )


def filter_block(label: str, control: rx.Component) -> rx.Component:
    return rx.vstack(
        rx.text(label, size="1", color="#475569", weight="medium"),
        control,
        spacing="2",
        align_items="start",
    )


def chart_panel(title: str, height: str) -> rx.Component:
    return rx.center(
        rx.text(title, color="#2563eb", size="5", weight="medium"),
        height=height,
        width="100%",
        background="#fef3a6",
        border="1px solid #38bdf8",
        border_radius="12px",
    )


def dashboard_page() -> rx.Component:
    return rx.center(
        rx.box(
            rx.vstack(
                rx.hstack(
                    rx.box(
                        rx.text("AA logo (png)", color="#334155", size="2"),
                        border="1px solid #94a3b8",
                        border_radius="9999px",
                        padding_x="1.2em",
                        padding_y="0.6em",
                        min_width="120px",
                        text_align="center",
                    ),
                    rx.hstack(
                        tab_button("dashboard", "dashboard"),
                        rx.text("|", color="#475569"),
                        tab_button("Recent Job", "recent_job"),
                        spacing="2",
                        border="1px solid #38bdf8",
                        border_radius="12px",
                        padding="0.45em 0.75em",
                    ),
                    rx.hstack(
                        rx.vstack(
                            rx.button(
                                "Refresh",
                                on_click=AuthState.refresh_dashboard,
                                bg="white",
                                color="#0f172a",
                                border="1px solid #94a3b8",
                            ),
                            rx.text(
                                "last refreshed: ",
                                AuthState.last_refreshed,
                                size="1",
                                color="#64748b",
                            ),
                            spacing="1",
                            align_items="start",
                        ),
                        rx.hstack(
                            rx.vstack(
                                rx.text("Download@aa.com", size="2", color="#1e3a8a", weight="medium"),
                                rx.text("VIEWER", size="1", color="#64748b"),
                                spacing="0",
                                align_items="start",
                            ),
                            rx.center(
                                rx.text("D", color="#2563eb", weight="bold"),
                                width="30px",
                                height="30px",
                                border_radius="9999px",
                                border="1px solid #60a5fa",
                                bg="white",
                            ),
                            spacing="3",
                            padding="0.65em 0.9em",
                            border="1px solid #60a5fa",
                            border_radius="12px",
                            bg="#dbeafe",
                        ),
                        spacing="3",
                        align="start",
                    ),
                    width="100%",
                    justify="between",
                    align="center",
                ),
                rx.hstack(
                    filter_block(
                        "calendar box",
                        rx.hstack(
                            rx.input(
                                type="date",
                                value=AuthState.from_date,
                                on_change=AuthState.set_from_date,
                                width="170px",
                            ),
                            rx.text("to", color="#475569"),
                            rx.input(
                                type="date",
                                value=AuthState.to_date,
                                on_change=AuthState.set_to_date,
                                width="170px",
                            ),
                            spacing="3",
                            align="center",
                        ),
                    ),
                    filter_block(
                        "multi-choose",
                        rx.input(
                            value=AuthState.subtype,
                            on_change=AuthState.set_subtype,
                            width="150px",
                        ),
                    ),
                    filter_block(
                        "select",
                        rx.input(
                            value=AuthState.status,
                            on_change=AuthState.set_status,
                            width="140px",
                        ),
                    ),
                    rx.center(
                        rx.box(
                            width="18px",
                            height="18px",
                            border_radius="9999px",
                            bg="#bbf7d0",
                            border="2px solid #16a34a",
                        ),
                        width="42px",
                        height="42px",
                        border_radius="9999px",
                        border="1px solid #94a3b8",
                    ),
                    width="100%",
                    justify="between",
                    align="end",
                ),
                rx.button(
                    "Run",
                    width="100%",
                    bg="#bbf7d0",
                    color="#14532d",
                    border="1px solid #38bdf8",
                    border_radius="8px",
                    size="3",
                ),
                rx.hstack(
                    chart_panel("Sample charts", "220px"),
                    chart_panel("Sample charts", "220px"),
                    width="100%",
                    spacing="6",
                ),
                chart_panel("Sample charts", "210px"),
                rx.hstack(
                    rx.text("Signed in as "),
                    rx.text(AuthState.username, weight="bold"),
                    rx.button("Log Out", on_click=AuthState.logout, color_scheme="red", size="2"),
                    width="100%",
                    justify="between",
                    align="center",
                ),
                spacing="6",
                width="100%",
            ),
            width="min(1180px, 94vw)",
            padding="2em",
            bg="white",
            border="1px solid #cbd5e1",
            border_radius="18px",
            box_shadow="0 10px 30px rgb(15 23 42 / 0.08)",
        ),
        min_height="100vh",
        bg_color="#f8fafc",
        padding="2em",
    )


app = rx.App()
app.add_page(login_page, route="/", title="System Login")
app.add_page(dashboard_page, route="/dashboard", title="Dashboard", on_load=AuthState.check_login)
