/** Interactive revenue job flowchart — pan, zoom, drag, select. */

const NODES = [
  {
    id: "ingest_revenue",
    name: "ingest_revenue",
    type: "pipeline",
    meta: "Pipeline: dbdemos_dlt_cdc_main_...",
    pipeline: "dbdemos_dlt_cdc_main_...",
    x: 280,
    y: 40,
  },
  {
    id: "check_nulls",
    name: "check_nulls",
    type: "condition",
    condition: '_total_rev" == "NULL"',
    x: 260,
    y: 180,
  },
  {
    id: "aggregate_customer_data",
    name: "aggregate_customer_data",
    type: "pipeline",
    meta: "Pipeline: dbdemos_dlt_lakehouse_...",
    pipeline: "dbdemos_dlt_lakehouse_...",
    x: 80,
    y: 360,
  },
  {
    id: "run_data_quality_validation",
    name: "run_data_quality_validation",
    type: "notebook",
    meta: "/Workspace/Demo",
    pipeline: "/Workspace/Demo",
    x: 440,
    y: 360,
  },
];

const EDGES = [
  { from: "ingest_revenue", to: "check_nulls", label: "" },
  { from: "check_nulls", to: "aggregate_customer_data", label: "True", port: "left" },
  { from: "check_nulls", to: "run_data_quality_validation", label: "False", port: "right" },
];

let scale = 1;
let panX = 0;
let panY = 0;
let selectedId = "ingest_revenue";
let dragNode = null;
let dragOffset = { x: 0, y: 0 };
let isPanning = false;
let panStart = { x: 0, y: 0 };

const canvasWrap = document.getElementById("canvas-wrap");
const canvas = document.getElementById("canvas");
const nodesLayer = document.getElementById("nodes-layer");
const edgesSvg = document.getElementById("edges-svg");
const taskEditor = document.getElementById("task-editor");
const editorForm = document.getElementById("editor-form");
const editorEmpty = document.getElementById("editor-empty");

function applyTransform() {
  canvas.style.transform = `translate(${panX}px, ${panY}px) scale(${scale})`;
}

function getNode(id) {
  return NODES.find((n) => n.id === id);
}

function nodeCenter(node, port) {
  const w = node.type === "condition" ? 240 : 220;
  const h = node.type === "condition" ? 110 : 72;
  if (port === "left") return { x: node.x, y: node.y + h };
  if (port === "right") return { x: node.x + w, y: node.y + h };
  return { x: node.x + w / 2, y: node.y + h / 2 };
}

function nodeAnchor(node, side) {
  const w = node.type === "condition" ? 240 : 220;
  const h = node.type === "condition" ? 110 : 72;
  if (side === "top") return { x: node.x + w / 2, y: node.y };
  if (side === "bottom") return { x: node.x + w / 2, y: node.y + h };
  if (side === "left") return { x: node.x, y: node.y + h };
  if (side === "right") return { x: node.x + w, y: node.y + h };
  return nodeCenter(node);
}

function buildEdgePath(from, to, label, port) {
  const a = getNode(from);
  const b = getNode(to);
  if (!a || !b) return "";

  let start, end;
  if (port === "left") {
    start = nodeAnchor(a, "left");
    end = nodeAnchor(b, "top");
  } else if (port === "right") {
    start = nodeAnchor(a, "right");
    end = nodeAnchor(b, "top");
  } else {
    start = nodeAnchor(a, "bottom");
    end = nodeAnchor(b, "top");
  }

  const midY = (start.y + end.y) / 2;
  const d = `M ${start.x} ${start.y} C ${start.x} ${midY}, ${end.x} ${midY}, ${end.x} ${end.y}`;
  const lx = (start.x + end.x) / 2;
  const ly = midY - 6;

  let labelEl = "";
  if (label) {
    labelEl = `<text class="edge-label" x="${lx}" y="${ly}" text-anchor="middle">${label}</text>`;
  }
  return `<path d="${d}"></path>${labelEl}`;
}

function renderEdges() {
  edgesSvg.setAttribute("width", "900");
  edgesSvg.setAttribute("height", "520");
  edgesSvg.innerHTML = EDGES.map((e) =>
    buildEdgePath(e.from, e.to, e.label, e.port)
  ).join("");
}

function renderNode(node) {
  const el = document.createElement("div");
  el.className = `flow-node${node.type === "condition" ? " condition" : ""}${node.id === selectedId ? " selected" : ""}`;
  el.dataset.id = node.id;
  el.style.left = `${node.x}px`;
  el.style.top = `${node.y}px`;

  let inner = `
    <div class="flow-node-toolbar">
      <button type="button" data-action="run" title="Run">▶</button>
      <button type="button" data-action="clone" title="Clone">⧉</button>
      <button type="button" data-action="delete" title="Delete">🗑</button>
    </div>
    <div class="flow-node-name">${escapeHtml(node.name)}</div>`;

  if (node.type === "condition") {
    inner += `
      <div class="flow-node-condition"><span class="op">&lt;&gt;</span> ${escapeHtml(node.condition || "")}</div>
      <div class="flow-node-ports"><span class="true">True</span><span class="false">False</span></div>`;
  } else {
    inner += `<div class="flow-node-meta">${escapeHtml(node.meta || "")}</div>`;
  }

  el.innerHTML = inner;

  el.addEventListener("mousedown", (e) => {
    if (e.target.closest(".flow-node-toolbar")) return;
    e.stopPropagation();
    selectNode(node.id);
    dragNode = node;
    dragOffset = {
      x: (e.clientX - panX) / scale - node.x,
      y: (e.clientY - panY) / scale - node.y,
    };
    el.classList.add("dragging");
  });

  el.querySelector(".flow-node-toolbar")?.addEventListener("mousedown", (e) => {
    e.stopPropagation();
  });

  el.querySelector('[data-action="run"]')?.addEventListener("click", (e) => {
    e.stopPropagation();
    flashNode(node.id, "Running…");
  });

  el.querySelector('[data-action="clone"]')?.addEventListener("click", (e) => {
    e.stopPropagation();
    cloneNode(node);
  });

  el.querySelector('[data-action="delete"]')?.addEventListener("click", (e) => {
    e.stopPropagation();
    deleteNode(node.id);
  });

  return el;
}

function renderNodes() {
  nodesLayer.innerHTML = "";
  NODES.forEach((node) => nodesLayer.appendChild(renderNode(node)));
}

function escapeHtml(str) {
  return String(str)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function selectNode(id) {
  selectedId = id;
  renderNodes();
  showEditor(id);
}

function showEditor(id) {
  const node = getNode(id);
  if (!node) return;

  taskEditor.classList.add("visible");
  editorEmpty.style.display = "none";
  editorForm.style.display = "block";
  document.getElementById("editor-title").textContent = `Edit: ${node.name}`;

  document.getElementById("edit-name").value = node.name;
  document.getElementById("edit-type").value = node.type;
  document.getElementById("edit-pipeline").value = node.pipeline || "";
  document.getElementById("edit-condition").value = node.condition || "";
  document.getElementById("edit-refresh").checked = !!node.fullRefresh;

  const pipelineWrap = document.getElementById("edit-pipeline-wrap");
  const conditionWrap = document.getElementById("edit-condition-wrap");
  if (node.type === "condition") {
    pipelineWrap.style.display = "none";
    conditionWrap.style.display = "";
  } else {
    pipelineWrap.style.display = "";
    conditionWrap.style.display = "none";
  }

  const depends = document.getElementById("edit-depends");
  depends.innerHTML = '<option value="">—</option>';
  NODES.filter((n) => n.id !== id).forEach((n) => {
    const opt = document.createElement("option");
    opt.value = n.id;
    opt.textContent = n.name;
    if (node.dependsOn === n.id) opt.selected = true;
    depends.appendChild(opt);
  });
}

function flashNode(id, msg) {
  const el = nodesLayer.querySelector(`[data-id="${id}"]`);
  if (!el) return;
  const badge = document.createElement("div");
  badge.textContent = msg;
  badge.style.cssText =
    "position:absolute;top:-8px;right:-8px;background:#2563eb;color:#fff;font-size:0.65rem;padding:2px 6px;border-radius:4px;";
  el.appendChild(badge);
  setTimeout(() => badge.remove(), 1500);
}

function cloneNode(node) {
  const copy = {
    ...node,
    id: `${node.id}_copy_${Date.now()}`,
    name: `${node.name}_copy`,
    x: node.x + 30,
    y: node.y + 30,
  };
  NODES.push(copy);
  selectNode(copy.id);
  renderEdges();
}

function deleteNode(id) {
  if (NODES.length <= 1) return;
  const idx = NODES.findIndex((n) => n.id === id);
  if (idx === -1) return;
  NODES.splice(idx, 1);
  for (let i = EDGES.length - 1; i >= 0; i--) {
    if (EDGES[i].from === id || EDGES[i].to === id) EDGES.splice(i, 1);
  }
  selectedId = NODES[0]?.id || null;
  renderNodes();
  renderEdges();
  if (selectedId) showEditor(selectedId);
  else {
    editorForm.style.display = "none";
    editorEmpty.style.display = "block";
  }
}

function addTask() {
  const id = `task_${Date.now()}`;
  const node = {
    id,
    name: "new_task",
    type: "pipeline",
    meta: "Pipeline: select pipeline…",
    pipeline: "",
    x: 200 + Math.random() * 120,
    y: 120 + Math.random() * 80,
  };
  NODES.push(node);
  selectNode(id);
  renderEdges();
}

document.addEventListener("mousemove", (e) => {
  if (dragNode) {
    dragNode.x = (e.clientX - panX) / scale - dragOffset.x;
    dragNode.y = (e.clientY - panY) / scale - dragOffset.y;
    const el = nodesLayer.querySelector(`[data-id="${dragNode.id}"]`);
    if (el) {
      el.style.left = `${dragNode.x}px`;
      el.style.top = `${dragNode.y}px`;
    }
    renderEdges();
  } else if (isPanning) {
    panX = e.clientX - panStart.x;
    panY = e.clientY - panStart.y;
    applyTransform();
  }
});

document.addEventListener("mouseup", () => {
  if (dragNode) {
    const el = nodesLayer.querySelector(`[data-id="${dragNode.id}"]`);
    el?.classList.remove("dragging");
    dragNode = null;
  }
  isPanning = false;
  canvasWrap.classList.remove("panning");
});

canvasWrap.addEventListener("mousedown", (e) => {
  if (e.target.closest(".flow-node") || e.target.closest(".flow-add-task") || e.target.closest(".flow-zoom")) {
    return;
  }
  isPanning = true;
  panStart = { x: e.clientX - panX, y: e.clientY - panY };
  canvasWrap.classList.add("panning");
});

canvasWrap.addEventListener("wheel", (e) => {
  e.preventDefault();
  const delta = e.deltaY > 0 ? -0.08 : 0.08;
  scale = Math.min(2, Math.max(0.4, scale + delta));
  applyTransform();
}, { passive: false });

document.getElementById("zoom-in").addEventListener("click", () => {
  scale = Math.min(2, scale + 0.15);
  applyTransform();
});

document.getElementById("zoom-out").addEventListener("click", () => {
  scale = Math.max(0.4, scale - 0.15);
  applyTransform();
});

document.getElementById("zoom-fit").addEventListener("click", () => {
  scale = 1;
  panX = 40;
  panY = 20;
  applyTransform();
});

document.getElementById("add-task-btn").addEventListener("click", addTask);

document.getElementById("edit-type").addEventListener("change", (e) => {
  const type = e.target.value;
  document.getElementById("edit-pipeline-wrap").style.display =
    type === "condition" ? "none" : "";
  document.getElementById("edit-condition-wrap").style.display =
    type === "condition" ? "" : "none";
});

editorForm.addEventListener("submit", (e) => {
  e.preventDefault();
  const node = getNode(selectedId);
  if (!node) return;
  node.name = document.getElementById("edit-name").value.trim() || node.name;
  node.type = document.getElementById("edit-type").value;
  node.pipeline = document.getElementById("edit-pipeline").value;
  node.condition = document.getElementById("edit-condition").value;
  node.fullRefresh = document.getElementById("edit-refresh").checked;
  node.dependsOn = document.getElementById("edit-depends").value || undefined;

  if (node.type === "condition") {
    node.meta = undefined;
  } else if (node.type === "notebook") {
    node.meta = node.pipeline;
  } else {
    node.meta = `Pipeline: ${node.pipeline}`;
  }

  renderNodes();
  renderEdges();
  showEditor(selectedId);
});

document.getElementById("editor-cancel").addEventListener("click", () => {
  showEditor(selectedId);
});

// Initial render
panX = 40;
panY = 20;
applyTransform();
renderNodes();
renderEdges();
showEditor(selectedId);
