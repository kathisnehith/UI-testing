const form = document.getElementById("login-form");
const employeeInput = document.getElementById("employee_id");
const errorEl = document.getElementById("login-error");

function showError(msg) {
  errorEl.textContent = msg;
  errorEl.classList.add("visible");
}

function clearError() {
  errorEl.textContent = "";
  errorEl.classList.remove("visible");
}

function isValidEmployeeId(value) {
  return /^\d{1,6}$/.test(value);
}

employeeInput.addEventListener("input", () => {
  employeeInput.value = employeeInput.value.replace(/\D/g, "").slice(0, 6);
  clearError();
});

form.addEventListener("submit", (e) => {
  const id = employeeInput.value.trim();
  if (!isValidEmployeeId(id)) {
    e.preventDefault();
    showError("Please enter a valid numeric employee ID.");
    employeeInput.focus();
  }
});

const params = new URLSearchParams(window.location.search);
if (params.get("error")) {
  showError(decodeURIComponent(params.get("error")));
  employeeInput.value = params.get("employee_id") || "";
}

employeeInput.focus();
