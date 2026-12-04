import {
  escapeHtml, validateShipment, validateItem, SHIPPING_STATUSES, ITEM_STATUSES,
  shipmentMatches, itemMatches, itemStatus, needsAttention, summary, mostRecent, dateLabel
} from './logic.js';
import {
  readData, resetData, addShipment, updateShipment, addItem, updateItem, removeRecord, initializeStore, signIn, signOut
} from './store.js';
import {
  icon, field, toast, table, shipmentRow, itemRow, badge, showErrors, clearErrors, optionList, summaryRow
} from './ui.js';

const page = document.body.dataset.page;
const main = document.querySelector('#main-content');
const dialog = document.querySelector('#record-dialog');
const dialogContent = document.querySelector('#dialog-content');
let listPage = 1;
const PER_PAGE = 7;

function initNavigation() {
  const sub = document.querySelector('#subnav');
  if (sub) {
    const parts = page.includes('shipper')
      ? [['Create a Shipper', 'create-shipper.html', 'create-shipper'], ['My Shippers', 'my-shippers.html', 'my-shippers'], ['Find a Shipper', 'find-shipper.html', 'find-shipper']]
      : [['Create an Item', 'create-item.html', 'create-item'], ['My Items', 'my-items.html', 'my-items'], ['Find an Item', 'find-item.html', 'find-item']];
    sub.innerHTML = parts.map(([label, url, id]) => `<a href="${url}" class="${id === page ? 'current' : ''}" ${id === page ? 'aria-current="page"' : ''}>${label}</a>`).join('');
  }
  document.querySelector('#reset-data').addEventListener('click', async () => {
    if (window.confirm('Reset shared database records to the original sample shipments and items? This affects all users.')) {
      try { await resetData(); render(); toast('Shared sample records restored.'); } catch (e) { toast(e.message, true); }
    }
  });
  const logout=document.createElement('button');
  logout.type='button'; logout.id='sign-out'; logout.className='theme-toggle'; logout.textContent='Sign out'; logout.hidden=true;
  document.querySelector('.header-end')?.append(logout);
  logout.addEventListener('click',()=>{signOut();showLogin();});
  // The same control appears on all seven pages. Theme preference is shared
  // through localStorage, and loaded by theme.js before the page is styled.
  const toggle = document.querySelector('#theme-toggle');
  const theme = window.SupplyShipperTheme;
  if (toggle && theme) {
    toggle.hidden = false;
    const displayToggle = () => {
      const dark = theme.get() === 'dark';
      toggle.textContent = dark ? '☀ Light mode' : '☾ Dark mode';
      toggle.setAttribute('aria-label', dark ? 'Switch to light mode' : 'Switch to dark mode');
      toggle.setAttribute('aria-pressed', dark ? 'true' : 'false');
      toggle.title = dark ? 'Use the light theme on every page' : 'Use the dark theme on every page';
    };
    displayToggle();
    toggle.addEventListener('click', () => {
      theme.set(theme.get() === 'dark' ? 'light' : 'dark');
      displayToggle();
    });
    // Keep an already open tab consistent if the user switches themes elsewhere.
    window.addEventListener('storage', (event) => {
      if (event.key === 'supplyshipper-theme') {
        theme.refresh();
        displayToggle();
      }
    });
  }
}

function getText(form, key) { return String(new FormData(form).get(key) ?? '').trim(); }
function value(form, key) { return form.elements.namedItem(key)?.value ?? ''; }
function shipmentFromForm(form) {
  return {
    description: getText(form, 'description'), reason: getText(form, 'reason'),
    origin: getText(form, 'origin'), destination: getText(form, 'destination'),
    pickupDate: getText(form, 'pickupDate'), eta: getText(form, 'eta'),
    items: getText(form, 'items'), pickupBy: getText(form, 'pickupBy'),
    attachments: [...(form.elements.namedItem('attachments')?.files || [])].map((file) => file.name).slice(0, 5)
  };
}
function itemFromForm(form) {
  return {
    description: getText(form, 'description'), owner: getText(form, 'owner'),
    quantity: getText(form, 'quantity'), status: getText(form, 'status'),
    weight: getText(form, 'weight'), length: getText(form, 'length'),
    width: getText(form, 'width'), height: getText(form, 'height'),
    location: getText(form, 'location'), notes: getText(form, 'notes')
  };
}
function itemToRecord(raw) {
  return { ...raw, quantity: Number(raw.quantity), weight: raw.weight === '' ? '' : Number(raw.weight),
    length: raw.length === '' ? '' : Number(raw.length), width: raw.width === '' ? '' : Number(raw.width),
    height: raw.height === '' ? '' : Number(raw.height) };
}
const input = (id, label, opt = {}) => field({ id, label, ...opt });

function shipmentFields(record = {}, editable = false) {
  return [
    input('description', 'Description', { value: record.description, placeholder: 'e.g. Office equipment', required: true }),
    input('reason', 'Reason for shipment', { value: record.reason, options: [['', 'Select a reason'], ...['Restocking', 'Replacement', 'Return', 'Stock transfer', 'Business transfer', 'Warehouse supply', 'Equipment relocation', 'Regular shipment', 'Other'].map((s) => [s, s])] }),
    input('origin', 'Origin', { value: record.origin, placeholder: 'e.g. Albuquerque, NM', required: true }),
    input('destination', 'Destination', { value: record.destination, placeholder: 'Recipient or delivery address', required: true }),
    input('pickupDate', 'Pickup date', { type: 'date', value: record.pickupDate }),
    input('eta', 'Estimated delivery', { type: 'date', value: record.eta }),
    input('items', 'Items in shipment', { value: record.items, placeholder: 'e.g. ITM-2044, ITM-2040', help: 'Enter item IDs or descriptions, separated by commas.' }),
    input('pickupBy', 'Pickup instructions', { value: record.pickupBy, placeholder: 'Optional pickup details' }),
    ...(editable ? [input('status', 'Current status', { value: record.status || 'Pending', options: SHIPPING_STATUSES })] : [
      `<div class="field"><label for="attachments">Attachments (optional)</label><input type="file" id="attachments" name="attachments" multiple accept=".pdf,.png,.jpg,.jpeg,.txt" aria-describedby="files-help"><span class="helper" id="files-help">File names are recorded only; files are not uploaded in this demo.</span></div>`
    ])
  ].join('');
}
function itemFields(record = {}) {
  return [
    input('description', 'Item description', { value: record.description, placeholder: 'e.g. Monitor stand', required: true }),
    input('owner', 'Owner or department', { value: record.owner, placeholder: 'Person or department', required: true }),
    input('quantity', 'Quantity', { type: 'number', value: record.quantity ?? '', placeholder: '0', min: '0', step: '1', required: true }),
    input('status', 'Item status', { value: record.status || 'Available', options: ITEM_STATUSES }),
    input('weight', 'Weight (lb)', { type: 'number', value: record.weight, placeholder: 'Optional', min: '0', step: '0.01' }),
    input('location', 'Storage location', { value: record.location, placeholder: 'Warehouse A / A-04', required: true }),
    input('length', 'Length (in)', { type: 'number', value: record.length, placeholder: 'Optional', min: '0.01', step: '0.01' }),
    input('width', 'Width (in)', { type: 'number', value: record.width, placeholder: 'Optional', min: '0.01', step: '0.01' }),
    input('height', 'Height (in)', { type: 'number', value: record.height, placeholder: 'Optional', min: '0.01', step: '0.01' }),
    input('notes', 'Handling and storage requirements', { value: record.notes, placeholder: 'Fragile, stacking limit, temperature, etc.', area: true })
  ].join('');
}

function renderDashboard() {
  const data = readData();
  const stats = summary(data);
  const attention = data.items.filter(needsAttention);
  const trackedTotal = stats.tracked;
  const angle = `${trackedTotal ? (stats.transit / trackedTotal) * 360 : 0}deg`;
  const metric = (label, value, note, image) => `<article class="metric-card"><div class="metric-icon">${icon(image)}</div><div><div class="metric-value">${Number(value).toLocaleString('en-US')}</div><div class="metric-label">${label}</div></div><div class="metric-note">${note}</div></article>`;
  const shipmentRows = mostRecent(data.shipments, 4).map((s) => `<tr><td class="id-cell">${escapeHtml(s.id)}</td><td>${escapeHtml(s.description || 'Untitled draft')}</td><td>${badge(s.status)}</td><td class="secondary">${escapeHtml(dateLabel(s.eta))}</td></tr>`);
  const itemRows = attention.slice(0, 4).map((i) => `<tr><td class="id-cell">${escapeHtml(i.id)}</td><td>${escapeHtml(i.description)}</td><td>${badge(itemStatus(i))}</td><td class="secondary">${escapeHtml(i.location)}</td></tr>`);
  main.innerHTML = `
  <div class="grid metrics-grid">
    ${metric('In transit', stats.transit, 'Shipments currently moving', 'ship')}
    ${metric('Delivered', stats.delivered, 'Successfully completed', 'check')}
    ${metric('Stored items', stats.stockTotal, 'Total individual units in storage', 'box')}
    ${metric('Needs attention', stats.attention, 'Inventory records to review', 'warning')}
  </div>
  <div class="grid two-col">
    <section class="panel stat-panel" aria-labelledby="shipment-status-title">
      <h2 class="panel-title" id="shipment-status-title">Shipment Status</h2>
      <div class="stat-content">
        <div class="donut" style="--angle:${angle}" role="img" aria-label="${stats.transit} shipments in transit; ${stats.delivered} delivered"><span class="donut-center">${trackedTotal}<small>total</small></span></div>
        <div class="donut-legend">
          <div class="legend-row blue-label"><span class="dot blue"></span>In transit<strong>${stats.transit} (${stats.transitPct}%)</strong></div>
          <div class="legend-row green-label"><span class="dot green"></span>Delivered<strong>${stats.delivered} (${stats.deliveredPct}%)</strong></div>
        </div>
      </div><p class="helper">Draft, pending, and canceled shipments are excluded from this chart.</p>
    </section>
    <section class="panel stat-panel" aria-labelledby="inventory-title">
      <h2 class="panel-title" id="inventory-title">Inventory Overview</h2>
      <div class="inventory-overview">
        <div class="overview-icon">${icon('box')}</div>
        <dl class="overview-stats">
          <div class="overview-row"><dt>Total units</dt><dd>${stats.stockTotal.toLocaleString('en-US')}</dd></div>
          <div class="overview-row"><dt>Available units</dt><dd>${stats.available.toLocaleString('en-US')}</dd></div>
          <div class="overview-row"><dt>Items needing attention</dt><dd class="attention-value">${stats.attention}</dd></div>
          <div class="overview-row"><dt>Out-of-stock records</dt><dd>${stats.outOfStock}</dd></div>
        </dl>
      </div>
    </section>
  </div>
  <div class="grid two-col">
    <section class="panel" aria-labelledby="recent-title"><div class="panel-heading"><h2 class="panel-title" id="recent-title">Recent Shipments</h2><a href="my-shippers.html" class="text-link">View all</a></div>
      ${table(['Shipper', 'Description', 'Status', 'Est. delivery'], shipmentRows, 'Create a shipper to populate this list.')}
    </section>
    <section class="panel" aria-labelledby="attention-title"><div class="panel-heading"><h2 class="panel-title" id="attention-title">Items Needing Attention</h2><a href="my-items.html" class="text-link">View all</a></div>
      ${table(['Item', 'Description', 'Status', 'Location'], itemRows, 'All your inventory is in good standing.')}
    </section>
  </div>`;
}

function renderCreateShipment() {
  main.innerHTML = `<div class="form-layout">
    <section class="panel form-panel"><h2 class="form-title">Shipment details</h2><p class="form-subtitle">Fields marked * are required to create a shipper.</p>
      <form id="shipper-form" novalidate><div class="grid form-grid">${shipmentFields()}</div>
        <div class="form-footer"><button class="btn btn-secondary" type="button" id="save-draft">Save draft</button><button class="btn btn-primary" type="submit">Create shipper</button></div>
      </form>
    </section>
    <aside class="form-side">
      <section class="panel"><h2 class="panel-title">Shipper summary</h2><dl class="summary-list" id="shipper-summary">${summaryRow('Status', 'New / Draft')}${summaryRow('Pickup', 'Not scheduled')}${summaryRow('Items', 'None added')}</dl></section>
      <section class="panel info-card"><h3>Shipping checklist</h3><p>Add a clear description, origin, and destination. Attachments and pickup dates are optional in this prototype. Your changes are saved to the shared database.</p></section>
    </aside>
  </div>`;
  const form = document.querySelector('#shipper-form');
  const preview = () => {
    const raw = shipmentFromForm(form);
    document.querySelector('#shipper-summary').innerHTML = summaryRow('Description', raw.description || 'Not entered')
      + summaryRow('Pickup', raw.pickupDate ? dateLabel(raw.pickupDate) : 'Not scheduled')
      + summaryRow('Items', raw.items || 'None added');
  };
  form.addEventListener('input', preview);
  async function submit(draft) {
    const raw = shipmentFromForm(form);
    const errors = validateShipment(raw, { draft });
    if (Object.keys(errors).length) { showErrors(form, errors); toast('Please review the highlighted fields.', true); return; }
    clearErrors(form);
    try {
      const created = await addShipment(raw, draft ? 'Draft' : 'Pending');
      sessionStorage.setItem('supplyshipper-success', `${created.id} ${draft ? 'saved as a draft' : 'created successfully'}.`);
      window.location.href = 'my-shippers.html';
    } catch (error) { toast(error.message, true); }
  }
  form.addEventListener('submit', (event) => { event.preventDefault(); void submit(false); });
  document.querySelector('#save-draft').addEventListener('click', () => { void submit(true); });
}

function renderCreateItem() {
  main.innerHTML = `<div class="form-layout">
    <section class="panel form-panel"><h2 class="form-title">Item details</h2><p class="form-subtitle">Register an item and its storage requirements. Fields marked * are required.</p>
      <form id="item-form" novalidate><div class="grid form-grid">${itemFields()}</div>
        <div class="form-footer"><button class="btn btn-secondary" type="reset">Clear form</button><button class="btn btn-primary" type="submit">Create item</button></div>
      </form>
    </section>
    <aside class="form-side">
      <section class="panel"><h2 class="panel-title">Storage summary</h2><dl class="summary-list" id="item-summary">${summaryRow('Status', 'Not assigned')}${summaryRow('Quantity', 'Not entered')}${summaryRow('Location', 'Not selected')}</dl></section>
      <section class="panel info-card"><h3>Storage checklist</h3><p>Check the item quantity, storage location, and any handling precautions before adding an item to active inventory. Low stock is flagged automatically when quantity is six or less.</p></section>
    </aside>
  </div>`;
  const form = document.querySelector('#item-form');
  const preview = () => {
    const raw = itemFromForm(form);
    document.querySelector('#item-summary').innerHTML = summaryRow('Item status', raw.status || 'Not assigned')
      + summaryRow('Quantity', raw.quantity || 'Not entered') + summaryRow('Location', raw.location || 'Not selected');
  };
  form.addEventListener('input', preview);
  form.addEventListener('reset', () => { clearErrors(form); setTimeout(preview, 0); });
  form.addEventListener('submit', async (event) => {
    event.preventDefault();
    const raw = itemFromForm(form);
    const errors = validateItem(raw);
    if (Object.keys(errors).length) { showErrors(form, errors); toast('Please review the highlighted fields.', true); return; }
    clearErrors(form);
    try {
      const created = await addItem(itemToRecord(raw));
      sessionStorage.setItem('supplyshipper-success', `${created.id} created successfully.`);
      window.location.href = 'my-items.html';
    } catch (error) { toast(error.message, true); }
  });
}

function paginateRecords(records) {
  const pages = Math.max(1, Math.ceil(records.length / PER_PAGE));
  listPage = Math.max(1, Math.min(listPage, pages));
  return { pages, total: records.length, showing: records.slice((listPage - 1) * PER_PAGE, listPage * PER_PAGE) };
}
function paginationHTML(pageData) {
  if (pageData.pages <= 1) return '';
  return `<div class="pagination"><span>Page ${listPage} of ${pageData.pages} · ${pageData.total} records</span><div class="pagination-buttons"><button class="btn btn-secondary btn-sm" data-action="previous" ${listPage === 1 ? 'disabled' : ''}>Previous</button><button class="btn btn-secondary btn-sm" data-action="next" ${listPage === pageData.pages ? 'disabled' : ''}>Next</button></div></div>`;
}
function renderMyShipments() {
  const data = readData();
  const records = mostRecent(data.shipments);
  const slice = paginateRecords(records);
  main.innerHTML = `<section class="panel toolbar" aria-label="Shipper actions"><h2 class="toolbar-title">All shippers <span class="toolbar-count">${records.length} records</span></h2><a href="create-shipper.html" class="btn btn-primary">+ Create shipper</a></section>
    <section class="panel"><div class="panel-heading"><div><h2 class="panel-title">Shipment records</h2><p class="panel-description">Review and edit shipment details, status, and delivery estimates.</p></div></div>
      ${table(['Shipper #', 'Description', 'Origin → Destination', 'Status', 'Est. delivery', 'Last updated', 'Actions'], slice.showing.map((s) => shipmentRow(s)), 'You have no shipment records yet.')}
      ${paginationHTML(slice)}
    </section>`;
}
function renderMyItems() {
  const data = readData();
  const records = mostRecent(data.items);
  const slice = paginateRecords(records);
  main.innerHTML = `<section class="panel toolbar" aria-label="Inventory actions"><h2 class="toolbar-title">Stored inventory <span class="toolbar-count">${records.length} records</span></h2><a href="create-item.html" class="btn btn-primary">+ Create item</a></section>
    <section class="panel"><div class="panel-heading"><div><h2 class="panel-title">Inventory records</h2><p class="panel-description">Update quantities, statuses, and storage locations.</p></div></div>
      ${table(['Item #', 'Description', 'Storage location', 'Quantity', 'Status', 'Actions'], slice.showing.map((i) => itemRow(i, itemStatus(i))), 'You have no stored items yet.')}
      ${paginationHTML(slice)}
    </section>`;
}

let activeFilter = {};
function renderFindShipment() {
  const statuses = ['all', ...SHIPPING_STATUSES];
  const params = new URLSearchParams(location.search);
  if (params.get('status') && SHIPPING_STATUSES.includes(params.get('status'))) activeFilter.status = params.get('status');
  main.innerHTML = `<section class="panel"><h2 class="panel-title">Search shippers</h2><p class="panel-description">Use one or more filters to narrow the results.</p>
    <form id="search-shippers" class="search-form" novalidate><div class="filters" style="margin-top:18px">
      ${input('query', 'Shipper ID or description', { value: activeFilter.query, placeholder: 'e.g. SHP-1045 or laptop' })}
      ${input('status', 'Shipment status', { value: activeFilter.status || 'all', options: statuses.map((s) => [s, s === 'all' ? 'All statuses' : s]) })}
      ${input('origin', 'Origin', { value: activeFilter.origin, placeholder: 'Any origin' })}
      ${input('destination', 'Destination', { value: activeFilter.destination, placeholder: 'Any destination' })}
      ${input('pickupDate', 'Pickup date', { type: 'date', value: activeFilter.pickupDate })}
    </div><div class="filter-actions"><button class="btn btn-primary" type="submit">Search</button><button class="btn btn-secondary" id="clear-shipper-filters" type="button">Clear filters</button></div></form>
  </section>
  <section class="panel" style="margin-top:22px"><div class="panel-heading"><h2 class="panel-title">Results</h2><span id="shipment-result-count" class="panel-description"></span></div><div id="shipment-results"></div></section>`;
  const form = document.querySelector('#search-shippers');
  const update = () => {
    const results = mostRecent(readData().shipments.filter((s) => shipmentMatches(s, activeFilter)));
    document.querySelector('#shipment-result-count').textContent = `${results.length} matching ${results.length === 1 ? 'record' : 'records'}`;
    document.querySelector('#shipment-results').innerHTML = table(['Shipper #', 'Description', 'Origin → Destination', 'Status', 'Est. delivery', 'Actions'], results.map((s) => shipmentRow(s, 'view')), 'Try clearing or adjusting your search filters.');
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); activeFilter = Object.fromEntries(new FormData(form)); update(); });
  document.querySelector('#clear-shipper-filters').addEventListener('click', () => { activeFilter = {}; history.replaceState(null, '', 'find-shipper.html'); form.reset(); form.elements.namedItem('status').value = 'all'; update(); });
  update();
}
function renderFindItem() {
  main.innerHTML = `<section class="panel"><h2 class="panel-title">Search stored items</h2><p class="panel-description">Find a specific item by description, owner, storage location, or status.</p>
    <form id="search-items" class="search-form" novalidate><div class="filters" style="margin-top:18px">
      ${input('query', 'Item ID or description', { value: activeFilter.query, placeholder: 'e.g. ITM-2044 or monitor' })}
      ${input('location', 'Storage location', { value: activeFilter.location, placeholder: 'Any location' })}
      ${input('status', 'Item status', { value: activeFilter.status || 'all', options: ['all', 'Available', 'Low stock', 'Out of stock', 'Review', 'Reserved'].map((s) => [s, s === 'all' ? 'All statuses' : s]) })}
      ${input('owner', 'Owner / department', { value: activeFilter.owner, placeholder: 'Any owner' })}
    </div><div class="filter-actions"><button class="btn btn-primary" type="submit">Search</button><button class="btn btn-secondary" id="clear-item-filters" type="button">Clear filters</button></div></form>
  </section>
  <section class="panel" style="margin-top:22px"><div class="panel-heading"><h2 class="panel-title">Results</h2><span id="item-result-count" class="panel-description"></span></div><div id="item-results"></div></section>`;
  const form = document.querySelector('#search-items');
  const update = () => {
    const results = mostRecent(readData().items.filter((i) => itemMatches(i, activeFilter)));
    document.querySelector('#item-result-count').textContent = `${results.length} matching ${results.length === 1 ? 'record' : 'records'}`;
    document.querySelector('#item-results').innerHTML = table(['Item #', 'Description', 'Storage location', 'Quantity', 'Status', 'Actions'], results.map((i) => itemRow(i, itemStatus(i), 'view')), 'Try clearing or adjusting your search filters.');
  };
  form.addEventListener('submit', (e) => { e.preventDefault(); activeFilter = Object.fromEntries(new FormData(form)); update(); });
  document.querySelector('#clear-item-filters').addEventListener('click', () => { activeFilter = {}; form.reset(); update(); });
  update();
}

function closeDialog() { dialog.close(); dialogContent.replaceChildren(); }
function dialogHeader(title, subtitle = '') {
  return `<div class="dialog-top"><div><h2 id="dialog-title">${escapeHtml(title)}</h2><p>${escapeHtml(subtitle)}</p></div><button type="button" class="icon-button" data-action="close-dialog" aria-label="Close dialog">×</button></div>`;
}
function viewShipment(id) {
  const r = readData().shipments.find((s) => s.id === id);
  if (!r) { toast('This shipper no longer exists.', true); return; }
  const fields = [
    ['Description', r.description || 'Untitled draft'], ['Status', r.status], ['Origin', r.origin || 'Not entered'], ['Destination', r.destination || 'Not entered'],
    ['Reason', r.reason || 'Not specified'], ['Pickup', dateLabel(r.pickupDate)], ['Est. delivery', dateLabel(r.eta)],
    ['Items', r.items || 'Not specified'], ['Pickup instructions', r.pickupBy || 'None'],
    ['Attachments (filenames only)', (r.attachments || []).join(', ') || 'None'], ['Last modified', new Date(r.updatedAt).toLocaleString('en-US')]
  ];
  dialogContent.innerHTML = dialogHeader(r.id, 'Shipper details') + `<dl class="details-list">${fields.map(([a,b]) => `<dt>${escapeHtml(a)}</dt><dd>${escapeHtml(b)}</dd>`).join('')}</dl>`
    + `<div class="dialog-footer"><button class="btn btn-secondary" type="button" data-action="close-dialog">Close</button><button class="btn btn-primary" type="button" data-action="edit-shipment" data-id="${escapeHtml(id)}">Edit shipper</button></div>`;
  dialog.showModal();
}
function viewItem(id) {
  const r = readData().items.find((s) => s.id === id);
  if (!r) { toast('This item no longer exists.', true); return; }
  const fields = [
    ['Description', r.description], ['Owner', r.owner], ['Quantity', String(r.quantity)], ['Status', itemStatus(r)], ['Storage location', r.location],
    ['Weight (lb)', String(r.weight || 'Not provided')], ['Dimensions (in)', [r.length, r.width, r.height].every((n) => n !== '') ? `${r.length} × ${r.width} × ${r.height}` : 'Not provided'],
    ['Handling requirements', r.notes || 'None'], ['Last modified', new Date(r.updatedAt).toLocaleString('en-US')]
  ];
  dialogContent.innerHTML = dialogHeader(r.id, 'Stored item details') + `<dl class="details-list">${fields.map(([a,b]) => `<dt>${escapeHtml(a)}</dt><dd>${escapeHtml(b)}</dd>`).join('')}</dl>`
    + `<div class="dialog-footer"><button class="btn btn-secondary" type="button" data-action="close-dialog">Close</button><button class="btn btn-primary" type="button" data-action="edit-item" data-id="${escapeHtml(id)}">Edit item</button></div>`;
  dialog.showModal();
}
function editShipment(id) {
  const r = readData().shipments.find((s) => s.id === id);
  if (!r) { toast('This shipper no longer exists.', true); return; }
  dialogContent.innerHTML = dialogHeader(`Edit ${id}`, 'Update shipment information and status.') + `<form id="edit-shipment-form" novalidate>
    <div class="grid edit-grid">${shipmentFields(r, true)}</div>
    <div class="dialog-footer"><button class="btn btn-danger" type="button" data-action="delete-shipment" data-id="${escapeHtml(id)}">Delete</button><button class="btn btn-secondary" type="button" data-action="close-dialog">Cancel</button><button type="submit" class="btn btn-primary">Save changes</button></div>
    </form>`;
  if (!dialog.open) dialog.showModal();
  dialogContent.querySelector('#edit-shipment-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const raw = { ...shipmentFromForm(form), attachments: r.attachments, status: getText(form, 'status') };
    const errors = validateShipment(raw, { draft: raw.status === 'Draft' });
    if (Object.keys(errors).length) { showErrors(form, errors); return; }
    try { await updateShipment(id, raw); closeDialog(); render(); toast(`${id} updated successfully.`); } catch (e) { toast(e.message, true); }
  });
}
function editItem(id) {
  const r = readData().items.find((s) => s.id === id);
  if (!r) { toast('This item no longer exists.', true); return; }
  dialogContent.innerHTML = dialogHeader(`Edit ${id}`, 'Update item details, quantity, and location.') + `<form id="edit-item-form" novalidate>
    <div class="grid edit-grid">${itemFields(r)}</div>
    <div class="dialog-footer"><button class="btn btn-danger" type="button" data-action="delete-item" data-id="${escapeHtml(id)}">Delete</button><button class="btn btn-secondary" type="button" data-action="close-dialog">Cancel</button><button type="submit" class="btn btn-primary">Save changes</button></div>
    </form>`;
  if (!dialog.open) dialog.showModal();
  dialogContent.querySelector('#edit-item-form').addEventListener('submit', async (e) => {
    e.preventDefault();
    const form = e.target;
    const raw = itemFromForm(form);
    const errors = validateItem(raw);
    if (Object.keys(errors).length) { showErrors(form, errors); return; }
    try { await updateItem(id, itemToRecord(raw)); closeDialog(); render(); toast(`${id} updated successfully.`); } catch (e) { toast(e.message, true); }
  });
}
function render() {
  switch (page) {
    case 'dashboard': renderDashboard(); break;
    case 'create-shipper': renderCreateShipment(); break;
    case 'my-shippers': renderMyShipments(); break;
    case 'find-shipper': renderFindShipment(); break;
    case 'create-item': renderCreateItem(); break;
    case 'my-items': renderMyItems(); break;
    case 'find-item': renderFindItem(); break;
    default: main.innerHTML = '<p>Page not found.</p>';
  }
}

main.addEventListener('click', (e) => {
  const button = e.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action, id = button.dataset.id;
  if (action === 'previous' || action === 'next') { listPage += action === 'next' ? 1 : -1; render(); return; }
  if (action === 'edit-shipment') editShipment(id);
  if (action === 'edit-item') editItem(id);
  if (action === 'view-shipment') viewShipment(id);
  if (action === 'view-item') viewItem(id);
});
dialog.addEventListener('click', async (e) => {
  if (e.target === dialog) { closeDialog(); return; }
  const button = e.target.closest('[data-action]');
  if (!button) return;
  const action = button.dataset.action, id = button.dataset.id;
  if (action === 'close-dialog') closeDialog();
  if (action === 'edit-shipment') editShipment(id);
  if (action === 'edit-item') editItem(id);
  if (action === 'delete-shipment' || action === 'delete-item') {
    if (window.confirm(`Permanently delete ${id} from the shared database?`)) {
      try { await removeRecord(action === 'delete-shipment' ? 'shipments' : 'items', id); closeDialog(); render(); toast(`${id} deleted.`); }
      catch (error) { toast(error.message, true); }
    }
  }
});
dialog.addEventListener('cancel', (event) => { event.preventDefault(); closeDialog(); });
function showLogin(message='Sign in to access the shared SupplyShipper database.') {
  document.querySelector('#sign-out').hidden=true;
  document.querySelector('#reset-data').hidden=true;
  main.innerHTML=`<section class="panel login-panel" aria-labelledby="login-heading">
    <h2 id="login-heading" class="panel-title">SupplyShipper workspace</h2>
    <p class="panel-description">The live shipment and inventory records are protected. Enter the access password configured for this demonstration.</p>
    <form id="login-form" class="login-form"><label for="workspace-password">Workspace password</label>
    <input required type="password" id="workspace-password" autocomplete="current-password" minlength="1" maxlength="512">
    <p id="login-message" class="helper" role="status">${escapeHtml(message)}</p>
    <button class="btn btn-primary" type="submit">Sign in</button></form>
  </section>`;
  document.querySelector('#login-form').addEventListener('submit', async (event)=>{
    event.preventDefault();
    const form=event.currentTarget;
    const button=form.querySelector('button'); button.disabled=true;
    try{await signIn(form.querySelector('input').value);onReady();}
    catch(error){form.querySelector('#login-message').textContent=error.message;form.querySelector('input').focus();}
    finally{button.disabled=false;}
  });
}
function onReady(){
  document.querySelector('#sign-out').hidden=false;
  document.querySelector('#reset-data').hidden=!readData().allowReset;
  render();
  const success=sessionStorage.getItem('supplyshipper-success');
  if(success){sessionStorage.removeItem('supplyshipper-success');toast(success);}
}
async function start(){
  initNavigation();
  try{await initializeStore();onReady();}
  catch(error){showLogin(error.status===401?'Sign in to access shared SupplyShipper records.':error.message);}
}
void start();
