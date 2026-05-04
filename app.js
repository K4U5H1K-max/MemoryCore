const addNodeBtn = document.getElementById('addNodeBtn');
const modalBackdrop = document.getElementById('modalBackdrop');
const closeModalBtn = document.getElementById('closeModalBtn');
const cancelNodeBtn = document.getElementById('cancelNodeBtn');
const nodeForm = document.getElementById('nodeForm');
const nodeNameInput = document.getElementById('nodeName');
const nodeUnderstandingInput = document.getElementById('nodeUnderstanding');
const nodeLayer = document.getElementById('nodeLayer');
const canvasStage = document.getElementById('canvasStage');
const detailsPanel = document.getElementById('detailsPanel');
const detailsTitle = document.getElementById('detailsTitle');
const detailsForm = document.getElementById('detailsForm');
const detailsNameInput = document.getElementById('detailsName');
const detailsUnderstandingInput = document.getElementById('detailsUnderstanding');
const closeDetailsBtn = document.getElementById('closeDetailsBtn');
const deleteNodeBtn = document.getElementById('deleteNodeBtn');

const nodes = [];
let scale = 1;
let activeDrag = null;
let selectedNode = null;
let suppressNextNodeClick = false;

function getCanvasMetrics() {
  const rect = canvasStage.getBoundingClientRect();
  return {
    rect,
    centerX: rect.width / 2,
    centerY: rect.height / 2
  };
}

function getCanvasPoint(clientX, clientY) {
  const metrics = getCanvasMetrics();
  return {
    x: (clientX - metrics.rect.left - metrics.centerX) / scale,
    y: (clientY - metrics.rect.top - metrics.centerY) / scale
  };
}

function applyCanvasScale() {
  canvasStage.style.setProperty('--canvas-scale', scale);
}

function renderNodePosition(nodeElement, node) {
  nodeElement.style.left = `calc(50% + ${node.x}px)`;
  nodeElement.style.top = `calc(50% + ${node.y}px)`;
}

function syncDetailsForm(node) {
  if (!node) {
    detailsTitle.textContent = 'Select a node';
    detailsNameInput.value = '';
    detailsUnderstandingInput.value = '';
    detailsNameInput.disabled = true;
    detailsUnderstandingInput.disabled = true;
    deleteNodeBtn.disabled = true;
    return;
  }

  detailsTitle.textContent = node.name;
  detailsNameInput.value = node.name;
  detailsUnderstandingInput.value = node.understanding;
  detailsNameInput.disabled = false;
  detailsUnderstandingInput.disabled = false;
  deleteNodeBtn.disabled = false;
}

function openDetails(node) {
  selectedNode = node;
  syncDetailsForm(node);
  detailsPanel.classList.remove('hidden');
  detailsPanel.setAttribute('aria-hidden', 'false');
}

function closeDetails() {
  selectedNode = null;
  syncDetailsForm(null);
  detailsPanel.classList.add('hidden');
  detailsPanel.setAttribute('aria-hidden', 'true');
}

function openModal() {
  modalBackdrop.classList.remove('hidden');
  modalBackdrop.setAttribute('aria-hidden', 'false');
  nodeNameInput.focus();
}

function closeModal() {
  modalBackdrop.classList.add('hidden');
  modalBackdrop.setAttribute('aria-hidden', 'true');
  nodeForm.reset();
}

function createNodeElement(node) {
  const nodeElement = document.createElement('article');
  nodeElement.className = 'memory-node';
  nodeElement.dataset.nodeId = node.id;

  const handle = document.createElement('div');
  handle.className = 'node-handle';

  const title = document.createElement('h3');
  title.textContent = node.name;

  const body = document.createElement('p');
  body.textContent = node.understanding;

  nodeElement.append(handle, title, body);

  handle.addEventListener('pointerdown', (event) => {
    event.preventDefault();
    event.stopPropagation();
    suppressNextNodeClick = true;
    activeDrag = {
      node,
      startX: event.clientX,
      startY: event.clientY,
      originX: node.x,
      originY: node.y
    };
    handle.setPointerCapture(event.pointerId);
  });

  nodeElement.addEventListener('click', () => {
    if (suppressNextNodeClick) {
      suppressNextNodeClick = false;
      return;
    }
    openDetails(node);
  });

  return nodeElement;
}

function addNode(node) {
  nodes.push(node);
  const nodeElement = createNodeElement(node);
  renderNodePosition(nodeElement, node);
  node.element = nodeElement;
  nodeLayer.appendChild(nodeElement);
}

function zoomCanvas(deltaY) {
  const nextScale = deltaY < 0 ? scale * 1.08 : scale / 1.08;
  scale = Math.min(2.25, Math.max(0.2, Number(nextScale.toFixed(3))));
  applyCanvasScale();
}

function removeNode(node) {
  const index = nodes.findIndex((entry) => entry.id === node.id);
  if (index === -1) {
    return;
  }

  node.element.remove();
  nodes.splice(index, 1);
  closeDetails();
}

addNodeBtn.addEventListener('click', openModal);
closeModalBtn.addEventListener('click', closeModal);
cancelNodeBtn.addEventListener('click', closeModal);
closeDetailsBtn.addEventListener('click', closeDetails);

applyCanvasScale();
syncDetailsForm(null);

modalBackdrop.addEventListener('click', (event) => {
  if (event.target === modalBackdrop) {
    closeModal();
  }
});

nodeForm.addEventListener('submit', (event) => {
  event.preventDefault();

  const name = nodeNameInput.value.trim();
  const understanding = nodeUnderstandingInput.value.trim();

  if (!name || !understanding) {
    return;
  }

  const boardRect = canvasStage.getBoundingClientRect();
  const width = 190;
  const height = 110;
  const jitterX = Math.max(40, boardRect.width / (12 * scale));
  const jitterY = Math.max(40, boardRect.height / (12 * scale));
  const x = Math.round((Math.random() * 2 - 1) * jitterX);
  const y = Math.round((Math.random() * 2 - 1) * jitterY);

  addNode({ id: crypto.randomUUID(), name, understanding, x, y });
  closeModal();
});

canvasStage.addEventListener('wheel', (event) => {
  event.preventDefault();
  zoomCanvas(event.deltaY);
}, { passive: false });

detailsForm.addEventListener('submit', (event) => {
  event.preventDefault();

  if (!selectedNode) {
    return;
  }

  const nextName = detailsNameInput.value.trim();
  const nextUnderstanding = detailsUnderstandingInput.value.trim();

  if (!nextName || !nextUnderstanding) {
    return;
  }

  selectedNode.name = nextName;
  selectedNode.understanding = nextUnderstanding;

  const title = selectedNode.element.querySelector('h3');
  const body = selectedNode.element.querySelector('p');
  title.textContent = nextName;
  body.textContent = nextUnderstanding;
  detailsTitle.textContent = nextName;
});

deleteNodeBtn.addEventListener('click', () => {
  if (!selectedNode) {
    return;
  }

  removeNode(selectedNode);
});

window.addEventListener('pointermove', (event) => {
  if (!activeDrag) {
    return;
  }

  const currentPoint = getCanvasPoint(event.clientX, event.clientY);
  const startPoint = getCanvasPoint(activeDrag.startX, activeDrag.startY);
  activeDrag.node.x = activeDrag.originX + (currentPoint.x - startPoint.x);
  activeDrag.node.y = activeDrag.originY + (currentPoint.y - startPoint.y);
  renderNodePosition(activeDrag.node.element, activeDrag.node);
});

window.addEventListener('pointerup', () => {
  activeDrag = null;
});

window.addEventListener('resize', () => {
  if (selectedNode) {
    openDetails(selectedNode);
  }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'Escape' && !modalBackdrop.classList.contains('hidden')) {
    closeModal();
  }
  if (event.key === 'Escape' && !detailsPanel.classList.contains('hidden')) {
    closeDetails();
  }
  if (event.key === '=' || event.key === '+') {
    scale = Math.min(2.25, Number((scale * 1.08).toFixed(3)));
    applyCanvasScale();
  }
  if (event.key === '-' || event.key === '_') {
    scale = Math.max(0.2, Number((scale / 1.08).toFixed(3)));
    applyCanvasScale();
  }
});