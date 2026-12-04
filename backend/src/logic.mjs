/** Domain logic shared by the UI and automated tests. No DOM or network dependencies. */
export const SHIPPING_STATUSES = ['Draft', 'Pending', 'In transit', 'Delivered', 'Canceled'];
export const ITEM_STATUSES = ['Available', 'Reserved', 'Review'];
export const LOW_STOCK_THRESHOLD = 6;

export const toText = (v) => String(v ?? '').trim();
export const normalize = (v) => toText(v).toLowerCase();

export function escapeHtml(value) {
  return String(value ?? '').replace(/[&<>"']/g, (character) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  })[character]);
}

export function validateShipment(raw, { draft = false } = {}) {
  const errors = {};
  if (!draft) {
    if (!toText(raw.description)) errors.description = 'Enter a shipment description.';
    if (!toText(raw.origin)) errors.origin = 'Enter the shipping origin.';
    if (!toText(raw.destination)) errors.destination = 'Enter a destination.';
  } else if (![raw.description, raw.origin, raw.destination, raw.reason, raw.items].some((v) => toText(v))) {
    errors.description = 'Enter at least one detail before saving a draft.';
  }
  if (raw.pickupDate && raw.eta && raw.pickupDate > raw.eta) {
    errors.eta = 'Estimated delivery cannot be before pickup.';
  }
  if (raw.status && !SHIPPING_STATUSES.includes(raw.status)) errors.status = 'Choose a valid shipment status.';
  return errors;
}

export function validateItem(raw) {
  const errors = {};
  if (!toText(raw.description)) errors.description = 'Enter an item description.';
  if (!toText(raw.owner)) errors.owner = 'Enter an owner or department.';
  if (!toText(raw.location)) errors.location = 'Enter a storage location.';
  if (!/^\d+$/.test(toText(raw.quantity))) errors.quantity = 'Quantity must be a whole number, zero or greater.';
  if (raw.weight !== '' && raw.weight !== undefined && raw.weight !== null &&
      (!Number.isFinite(Number(raw.weight)) || Number(raw.weight) < 0)) errors.weight = 'Enter a valid weight (0 or greater).';
  const dimFields = ['length', 'width', 'height'];
  const provided = dimFields.filter((key) => toText(raw[key]) !== '');
  if (provided.length && provided.length !== 3) errors.length = 'Enter all three dimensions, or leave all blank.';
  if (provided.length === 3 && dimFields.some((key) => !Number.isFinite(Number(raw[key])) || Number(raw[key]) <= 0)) {
    errors.length = 'Dimensions must be positive numbers.';
  }
  if (raw.status && !ITEM_STATUSES.includes(raw.status)) errors.status = 'Choose a valid item status.';
  return errors;
}

export function itemStatus(item) {
  if (item.status === 'Review') return 'Review';
  if (item.status === 'Reserved') return 'Reserved';
  if (Number(item.quantity) === 0) return 'Out of stock';
  if (Number(item.quantity) <= LOW_STOCK_THRESHOLD) return 'Low stock';
  return 'Available';
}

export function needsAttention(item) {
  return ['Review', 'Low stock', 'Out of stock'].includes(itemStatus(item));
}

export function shipmentMatches(ship, filters = {}) {
  const q = normalize(filters.query);
  const terms = [ship.id, ship.description, ship.reason, ship.items, ship.origin, ship.destination].map(normalize).join(' ');
  if (q && !terms.includes(q)) return false;
  if (filters.status && filters.status !== 'all' && ship.status !== filters.status) return false;
  if (filters.origin && !normalize(ship.origin).includes(normalize(filters.origin))) return false;
  if (filters.destination && !normalize(ship.destination).includes(normalize(filters.destination))) return false;
  if (filters.pickupDate && ship.pickupDate !== filters.pickupDate) return false;
  return true;
}

export function itemMatches(item, filters = {}) {
  const q = normalize(filters.query);
  const terms = [item.id, item.description, item.owner, item.location, item.notes].map(normalize).join(' ');
  if (q && !terms.includes(q)) return false;
  if (filters.status && filters.status !== 'all' && itemStatus(item) !== filters.status) return false;
  if (filters.location && !normalize(item.location).includes(normalize(filters.location))) return false;
  if (filters.owner && !normalize(item.owner).includes(normalize(filters.owner))) return false;
  return true;
}

export function summary(data) {
  const shipments = data.shipments || [];
  const items = data.items || [];
  const transit = shipments.filter((s) => s.status === 'In transit').length;
  const delivered = shipments.filter((s) => s.status === 'Delivered').length;
  const tracked = transit + delivered;
  const stockTotal = items.reduce((sum, item) => sum + Number(item.quantity || 0), 0);
  return {
    transit, delivered, tracked,
    transitPct: tracked ? Math.round((transit / tracked) * 100) : 0,
    deliveredPct: tracked ? Math.round((delivered / tracked) * 100) : 0,
    stockTotal,
    available: items.filter((item) => itemStatus(item) === 'Available').reduce((sum, item) => sum + Number(item.quantity), 0),
    attention: items.filter(needsAttention).length,
    outOfStock: items.filter((item) => itemStatus(item) === 'Out of stock').length
  };
}

export function nextId(records, prefix, base = 1000) {
  const greatest = records.reduce((max, record) => {
    if (!String(record.id).startsWith(prefix)) return max;
    const number = Number(String(record.id).slice(prefix.length));
    return Number.isSafeInteger(number) ? Math.max(max, number) : max;
  }, base);
  return `${prefix}${greatest + 1}`;
}

export function mostRecent(records, limit = records.length) {
  return [...records].sort((a, b) => (b.updatedAt || '').localeCompare(a.updatedAt || '') || b.id.localeCompare(a.id)).slice(0, limit);
}

export function dateLabel(date) {
  if (!date) return 'Not scheduled';
  // Do not roundtrip YYYY-MM-DD into local timezone: format its date components explicitly.
  const [y, m, d] = date.slice(0, 10).split('-').map(Number);
  if (!y || !m || !d) return date;
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric', year: 'numeric', timeZone: 'UTC' })
    .format(new Date(Date.UTC(y, m - 1, d)));
}

export function statusClass(label) {
  if (['Delivered', 'Available'].includes(label)) return 'success';
  if (['In transit'].includes(label)) return 'info';
  if (['Low stock', 'Pending', 'Reserved', 'Review'].includes(label)) return 'warning';
  if (['Out of stock', 'Canceled'].includes(label)) return 'danger';
  return 'muted';
}
