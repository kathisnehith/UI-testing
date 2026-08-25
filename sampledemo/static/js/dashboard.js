Chart.defaults.color = "#8b9aab";
Chart.defaults.borderColor = "#222222";
Chart.defaults.font.family = "'Segoe UI', 'Helvetica Neue', sans-serif";

const palette = ["#3dd6c6", "#4a9eff", "#f0a05a", "#e86a6a", "#6bcf7f", "#a78bfa"];

const baseOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: {
      labels: { boxWidth: 12, padding: 14 },
    },
  },
};

new Chart(document.getElementById("chart-line"), {
  type: "line",
  data: {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug"],
    datasets: [
      {
        label: "Revenue ($K)",
        data: [180, 210, 195, 240, 260, 285, 310, 330],
        borderColor: palette[0],
        backgroundColor: "rgba(61, 214, 198, 0.08)",
        tension: 0.35,
        fill: false,
        pointRadius: 4,
        pointHoverRadius: 6,
      },
    ],
  },
  options: {
    ...baseOptions,
    scales: {
      y: { grid: { color: "#1a1a1a" }, beginAtZero: true },
      x: { grid: { display: false } },
    },
  },
});

new Chart(document.getElementById("chart-bar"), {
  type: "bar",
  data: {
    labels: ["Jan", "Feb", "Mar", "Apr", "May", "Jun"],
    datasets: [
      {
        label: "Units sold",
        data: [420, 510, 480, 620, 590, 710],
        backgroundColor: palette[1],
        borderRadius: 4,
      },
    ],
  },
  options: {
    ...baseOptions,
    plugins: { legend: { display: false } },
    scales: {
      y: { grid: { color: "#1a1a1a" }, beginAtZero: true },
      x: { grid: { display: false } },
    },
  },
});

new Chart(document.getElementById("chart-pie"), {
  type: "pie",
  data: {
    labels: ["SaaS", "Services", "Licenses", "Support"],
    datasets: [
      {
        data: [42, 28, 18, 12],
        backgroundColor: palette.slice(0, 4),
        borderWidth: 0,
      },
    ],
  },
  options: {
    ...baseOptions,
    plugins: { legend: { position: "right" } },
  },
});

new Chart(document.getElementById("chart-doughnut"), {
  type: "doughnut",
  data: {
    labels: ["Succeeded", "Failed", "Running", "Cancelled"],
    datasets: [
      {
        data: [820, 42, 18, 9],
        backgroundColor: [palette[4], palette[3], palette[1], palette[2]],
        borderWidth: 0,
      },
    ],
  },
  options: {
    ...baseOptions,
    cutout: "62%",
    plugins: { legend: { position: "bottom" } },
  },
});

new Chart(document.getElementById("chart-area"), {
  type: "line",
  data: {
    labels: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    datasets: [
      {
        label: "Records ingested (K)",
        data: [120, 145, 132, 168, 190, 95, 78],
        borderColor: palette[5],
        backgroundColor: "rgba(167, 139, 250, 0.2)",
        tension: 0.4,
        fill: true,
        pointRadius: 3,
      },
    ],
  },
  options: {
    ...baseOptions,
    plugins: { legend: { display: false } },
    scales: {
      y: { grid: { color: "#1a1a1a" }, beginAtZero: true },
      x: { grid: { display: false } },
    },
  },
});

new Chart(document.getElementById("chart-hbar"), {
  type: "bar",
  data: {
    labels: ["Product A", "Product B", "Product C", "Product D", "Product E"],
    datasets: [
      {
        label: "Revenue ($K)",
        data: [520, 410, 380, 290, 210],
        backgroundColor: palette,
        borderRadius: 4,
      },
    ],
  },
  options: {
    ...baseOptions,
    indexAxis: "y",
    plugins: { legend: { display: false } },
    scales: {
      x: { grid: { color: "#1a1a1a" }, beginAtZero: true },
      y: { grid: { display: false } },
    },
  },
});
