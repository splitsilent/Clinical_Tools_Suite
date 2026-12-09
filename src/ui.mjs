export const byId = id => document.getElementById(id);

export function clearResult(ids, values = {}) {
  for (const id of ids) byId(id).hidden = true;
  for (const [id, value] of Object.entries(values)) byId(id).textContent = value;
}

export function watchInputs(container, handler) {
  byId(container).addEventListener('input', handler);
}

export function showError(id, text) {
  const error = byId(id);
  error.textContent = text;
  error.hidden = !text;
}

export function renderValues(id, entries) {
  const items = entries.map(([label, value]) => {
    const item = document.createElement('div');
    item.className = 'result-item';
    const valueNode = document.createElement('div');
    valueNode.className = 'result-value';
    valueNode.textContent = value;
    const labelNode = document.createElement('div');
    labelNode.className = 'result-label';
    labelNode.textContent = label;
    item.append(valueNode, labelNode);
    return item;
  });
  byId(id).replaceChildren(...items);
}
