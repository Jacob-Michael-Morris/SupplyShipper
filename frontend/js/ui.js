/** Rendering helpers - all user-supplied strings are escaped before entering HTML. */
import { escapeHtml, statusClass, dateLabel } from './logic.js';

export const icon = (name) => {
  const icons = {
    ship: '<rect x="2" y="5" width="13" height="11" rx="1"/><path d="M15 9h4l3 4v3h-7"/><circle cx="6" cy="18" r="2"/><circle cx="19" cy="18" r="2"/>',
    check: '<circle cx="12" cy="12" r="9"/><path d="m7 12 3 3 7-7"/>',
    box: '<path d="m12 2 10 5.5v9L12 22 2 16.5v-9zM2 7.5 12 13l10-5.5M12 13v9"/>',
    warning: '<path d="M12 3 23 21H1L12 3z"/><path d="M12 9v5m0 3v1"/>',
    moon: '<path d="M20 14A8.5 8.5 0 0 1 10 4a8 8 0 1 0 10 10z"/>',
    sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M19 5l-2 2M7 17l-2 2"/>'
  };
  return `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${icons[name] || icons.box}</svg>`;
};
export function badge(label) {
  return `<span class="status ${statusClass(label)}">${escapeHtml(label)}</span>`;
}
export function formattedDate(date) { return dateLabel(date); }
export function optionList(values, current = '', includeAll = false) {
  return `${includeAll ? '<option value="all">All statuses</option>' : ''}${values.map((v) => `<option value="${escapeHtml(v)}" ${v === current ? 'selected' : ''}>${escapeHtml(v)}</option>`).join('')}`;
}
export function field({ id, label, value = '', placeholder = '', type = 'text', options = null, required = false, min = '', step = '', help = '', area = false }) {
  const escId = escapeHtml(id), escValue = escapeHtml(value);
  const attr = `${required ? ' required' : ''}${min !== '' ? ` min="${escapeHtml(min)}"` : ''}${step !== '' ? ` step="${escapeHtml(step)}"` : ''}`;
  const labelHTML = `<label for="${escId}">${escapeHtml(label)}${required ? ' *' : ''}</label>`;
  let ctl;
  if (options) ctl = `<select id="${escId}" name="${escId}"${attr}>${options.map((o) => {
    const [v, t] = Array.isArray(o) ? o : [o, o];
    return `<option value="${escapeHtml(v)}" ${String(value) === String(v) ? 'selected' : ''}>${escapeHtml(t)}</option>`;
  }).join('')}</select>`;
  else if (area) ctl = `<textarea id="${escId}" name="${escId}" placeholder="${escapeHtml(placeholder)}" rows="2"${attr}>${escValue}</textarea>`;
  else ctl = `<input id="${escId}" name="${escId}" type="${escapeHtml(type)}" value="${escValue}" placeholder="${escapeHtml(placeholder)}"${attr}>`;
  return `<div class="field" data-field="${escId}">${labelHTML}${ctl}${help ? `<span class="helper">${escapeHtml(help)}</span>` : ''}<span class="field-error" id="error-${escId}" aria-live="polite"></span></div>`;
}
export function clearErrors(form) {
  form.querySelectorAll('[aria-invalid="true"]').forEach((node) => node.removeAttribute('aria-invalid'));
  form.querySelectorAll('.field-error').forEach((node) => node.textContent = '');
}
export function showErrors(form, errors) {
  clearErrors(form);
  for (const [name, message] of Object.entries(errors)) {
    const node = form.elements.namedItem(name);
    const error = form.querySelector(`#error-${name}`);
    if (node && 'setAttribute' in node) { node.setAttribute('aria-invalid', 'true'); node.setAttribute('aria-describedby', `error-${name}`); }
    if (error) error.textContent = message;
  }
  const first = form.elements.namedItem(Object.keys(errors)[0]);
  if (first && 'focus' in first) first.focus();
}
export function toast(message, isError = false) {
  const node = document.querySelector('#toast');
  node.textContent = message;
  node.className = isError ? 'toast error' : 'toast';
  node.hidden = false;
  window.clearTimeout(toast.timeout);
  toast.timeout = window.setTimeout(() => { node.hidden = true; }, 4600);
}
export function table(headers, rows, emptyMessage = 'No matching records found.') {
  if (!rows.length) return `<div class="empty"><strong>Nothing to show</strong>${escapeHtml(emptyMessage)}</div>`;
  return `<div class="table-wrap"><table class="data-table"><thead><tr>${headers.map((s) => `<th scope="col">${escapeHtml(s)}</th>`).join('')}</tr></thead><tbody>${rows.join('')}</tbody></table></div>`;
}
export function shipmentRow(s, action = 'edit') {
  const button = `<button class="action-link" type="button" data-action="${action}-shipment" data-id="${escapeHtml(s.id)}">${action === 'edit' ? 'Edit' : 'View'}</button>`;
  return `<tr><td><span class="id-cell">${escapeHtml(s.id)}</span></td><td>${escapeHtml(s.description || 'Untitled draft')}</td><td class="secondary">${escapeHtml(s.origin || '—')} → ${escapeHtml(s.destination || '—')}</td><td>${badge(s.status)}</td><td class="secondary">${escapeHtml(formattedDate(s.eta))}</td><td class="secondary">${escapeHtml(formattedDate(s.updatedAt))}</td><td>${button}</td></tr>`;
}
export function itemRow(i, displayStatus, action = 'edit') {
  const button = `<button class="action-link" type="button" data-action="${action}-item" data-id="${escapeHtml(i.id)}">${action === 'edit' ? 'Edit' : 'View'}</button>`;
  return `<tr><td><span class="id-cell">${escapeHtml(i.id)}</span></td><td>${escapeHtml(i.description)}</td><td class="secondary">${escapeHtml(i.location)}</td><td>${Number(i.quantity).toLocaleString('en-US')}</td><td>${badge(displayStatus)}</td><td>${button}</td></tr>`;
}
export function summaryRow(label, value) {
  return `<div class="summary-line"><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
}
