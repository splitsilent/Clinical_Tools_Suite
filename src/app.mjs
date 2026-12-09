import { byId } from './ui.mjs';
import { resetDateTime, setupDateTime } from './tools/datetime.mjs';
import { resetHandStrength, setupHandStrength } from './tools/hand-strength.mjs';
import { resetPegNorms, setupPegNorms } from './tools/nine-hole-peg.mjs';
import { resetQuickDash, setupQuickDash } from './tools/quickdash.mjs';
import { resetMilestones, setupMilestones } from './tools/milestones.mjs';
import { resetBoxAndBlock, setupBoxAndBlock } from './tools/box-and-block.mjs';
import { resetROM, setupROM } from './tools/rom.mjs';
import { cancelHandwriting, resetHandwriting, setupHandwriting } from './tools/handwriting.mjs';

const resetTools = [
  resetDateTime, resetHandStrength, resetPegNorms, resetQuickDash, resetMilestones,
  resetBoxAndBlock, resetROM, resetHandwriting,
];

function clearSession() {
  for (const field of document.querySelectorAll('.app-content input, .app-content select, .app-content textarea')) {
    if (field instanceof HTMLSelectElement) field.selectedIndex = 0;
    else if (field.type === 'file') field.value = '';
    else if (field.type === 'checkbox' || field.type === 'radio') field.checked = field.defaultChecked;
    else field.value = field.defaultValue;
  }
  for (const details of document.querySelectorAll('.app-content details')) details.open = false;
  for (const reset of resetTools) reset();
  document.getSelection()?.removeAllRanges();
  byId('sessionStatus').textContent = 'Patient session cleared.';
}

function activate(target, buttons, panels, destination) {
  for (const panel of panels) panel.classList.toggle('active', panel.id === destination);
  for (const button of buttons) {
    const selected = button === target;
    button.classList.toggle('active', selected);
    button.setAttribute('aria-pressed', String(selected));
  }
}

const toolButtons = document.querySelectorAll('[data-tool]');
const toolPanels = document.querySelectorAll('.app-content');
for (const button of toolButtons) {
  button.addEventListener('click', () => {
    if (button.dataset.tool !== 'handwriting' && byId('handwritingApp').classList.contains('active')) cancelHandwriting();
    activate(button, toolButtons, toolPanels, button.dataset.tool + 'App');
  });
}
const tabs = document.querySelectorAll('[data-tab]');
const tabPanels = document.querySelectorAll('.tab-content');
for (const tab of tabs) {
  tab.addEventListener('click', () => activate(tab, tabs, tabPanels, tab.dataset.tab));
}
for (const button of [...toolButtons, ...tabs]) button.setAttribute('aria-pressed', String(button.classList.contains('active')));

const actions = {
  ...setupDateTime(),
  ...setupHandStrength(),
  ...setupPegNorms(),
  ...setupQuickDash(),
  ...setupMilestones(),
  ...setupBoxAndBlock(),
  ...setupROM(),
  ...setupHandwriting(),
  clearSession,
  toggleSidebar() {
    const button = byId('sidebarToggle');
    const collapsed = byId('appShell').classList.toggle('sidebar-collapsed');
    button.setAttribute('aria-expanded', String(!collapsed));
    button.setAttribute('aria-label', collapsed ? 'Expand tool menu' : 'Collapse tool menu');
  },
};

for (const button of document.querySelectorAll('[data-action]')) {
  button.addEventListener('click', () => actions[button.dataset.action]());
}
document.addEventListener('input', () => { byId('sessionStatus').textContent = ''; });
document.documentElement.dataset.ready = 'true';
