async function api(path, options = {}) {
  const res = await fetch(path, {
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    ...options,
  });
  if (!res.ok) {
    const text = await res.text();
    throw new Error(text || res.statusText);
  }
  return res.json();
}

function setOutput(el, data, isError = false) {
  el.classList.add("has-data");
  el.style.color = isError ? "var(--danger)" : "";
  el.textContent =
    typeof data === "string" ? data : JSON.stringify(data, null, 2);
}

async function refreshStats() {
  const uptime = document.getElementById("stat-uptime");
  const requests = document.getElementById("stat-requests");
  const messages = document.getElementById("stat-messages");
  if (!uptime) return;

  try {
    const data = await api("/api/stats");
    uptime.textContent = data.uptime;
    requests.textContent = String(data.request_count);
    messages.textContent = String(data.message_count);
  } catch (err) {
    console.error(err);
  }
}

async function refreshMessages() {
  const list = document.getElementById("message-list");
  if (!list) return;

  try {
    const data = await api("/api/messages");
    if (!data.messages.length) {
      list.innerHTML = '<li class="empty">No messages yet — send one below.</li>';
      return;
    }
    list.innerHTML = data.messages
      .map(
        (m) =>
          `<li><span>${escapeHtml(m.text)}</span><span class="time">${escapeHtml(m.created_at)}</span></li>`
      )
      .join("");
  } catch (err) {
    list.innerHTML = `<li class="empty">${escapeHtml(err.message)}</li>`;
  }
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

document.addEventListener("DOMContentLoaded", () => {
  refreshStats();
  refreshMessages();
  setInterval(refreshStats, 2000);

  const echoForm = document.getElementById("echo-form");
  const echoOut = document.getElementById("echo-output");
  if (echoForm && echoOut) {
    echoForm.addEventListener("submit", async (e) => {
      e.preventDefault();
      const name = document.getElementById("echo-name").value.trim();
      const note = document.getElementById("echo-note").value.trim();
      try {
        const data = await api("/api/echo", {
          method: "POST",
          body: JSON.stringify({ name, note }),
        });
        setOutput(echoOut, data);
        refreshStats();
        refreshMessages();
        echoForm.reset();
      } catch (err) {
        setOutput(echoOut, err.message, true);
      }
    });
  }

  const clearBtn = document.getElementById("clear-messages");
  if (clearBtn) {
    clearBtn.addEventListener("click", async () => {
      try {
        await api("/api/messages", { method: "DELETE" });
        refreshStats();
        refreshMessages();
      } catch (err) {
        console.error(err);
      }
    });
  }
});
