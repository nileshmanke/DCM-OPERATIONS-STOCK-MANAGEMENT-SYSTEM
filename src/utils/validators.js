import { calculateAvailableStock, calculateClosingStock, toNum } from './calculations';
import { normalizeText } from './formatters';

export function validateStockEntry(entry, { allowNegativeStock = false } = {}) {
  const errors = [];
  if (!entry.dcmId) errors.push('DCM is required.');
  if (entry.materialType !== 'RM' && entry.materialType !== 'SFG') {
    errors.push('Material type must be RM or SFG.');
  }
  if (!entry.commodityId) errors.push('Commodity selection is required.');

  const numFields = [
    ['inward', 'Inward (kg)'],
    ['processing', 'Processing (kg)'],
    ['wastage', 'Wastage (kg)'],
  ];
  for (const [key, label] of numFields) {
    const raw = entry[key];
    if (raw !== '' && raw !== null && raw !== undefined) {
      const val = Number(raw);
      if (!Number.isFinite(val)) errors.push(`${label} must be a valid number.`);
      else if (val < 0) errors.push(`${label} cannot be negative.`);
    }
  }

  if (entry.materialType === 'SFG') {
    const dk = Number(entry.sfgDispatchKg || 0);
    const db = Number(entry.sfgDispatchBags || 0);
    if (!Number.isFinite(dk) || dk < 0) errors.push('SFG Dispatch (kg) cannot be negative.');
    if (!Number.isFinite(db) || db < 0) errors.push('SFG Dispatch (Bags) cannot be negative.');
  }

  const opening = toNum(entry.openingStock);
  const inward = toNum(entry.inward);
  const processing = toNum(entry.processing);
  const wastage = toNum(entry.wastage);
  const available = calculateAvailableStock(opening, inward);
  const closing = calculateClosingStock(opening, inward, processing, wastage);

  if (!allowNegativeStock && closing < -0.001) {
    errors.push(
      `Processing (${processing} kg) + Wastage (${wastage} kg) exceeds available stock (${available} kg). Closing stock cannot be negative (${closing} kg).`
    );
  }

  return { valid: errors.length === 0, errors, available, closing };
}

export function validateDcmForm(form, existingDcms = [], editingId = null) {
  const errors = {};
  const name = String(form.name || '').trim();
  if (!name) errors.name = 'DCM Name is required.';
  else {
    const norm = normalizeText(name);
    const dup = existingDcms.find(
      (d) => d.id !== editingId && normalizeText(d.name) === norm
    );
    if (dup) errors.name = `A DCM named "${dup.name}" already exists (${dup.id}).`;
  }
  if (!form.fcId) errors.fcId = 'Please assign an FC.';
  if (!form.feId) errors.feId = 'Please assign an FE.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateFeForm(form, existingUsers = [], existingFes = [], editingFeId = null) {
  const errors = {};
  if (!String(form.name || '').trim()) errors.name = 'Full name is required.';
  const username = String(form.username || '').trim();
  if (!username) errors.username = 'Username is required.';
  else if (!/^[a-zA-Z0-9._-]{3,32}$/.test(username)) {
    errors.username = 'Username must be 3–32 characters (letters, numbers, ., _, -).';
  } else {
    const editingFe = editingFeId ? existingFes.find((f) => f.id === editingFeId) : null;
    const dup = existingUsers.find(
      (u) =>
        u.id !== editingFe?.userId &&
        normalizeText(u.username) === normalizeText(username)
    );
    if (dup) errors.username = `Username "${username}" is already in use.`;
  }
  if (!editingFeId || form.password) {
    if (!form.password || form.password.length < 6) {
      errors.password = 'Password must be at least 6 characters.';
    }
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateFcForm(form, existingFcs = [], editingId = null) {
  const errors = {};
  const name = String(form.name || '').trim();
  if (!name) errors.name = 'FC Name is required.';
  else {
    const dup = existingFcs.find(
      (f) => f.id !== editingId && normalizeText(f.name) === normalizeText(name)
    );
    if (dup) errors.name = `An FC named "${dup.name}" already exists (${dup.id}).`;
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function validateCommodityForm(form, existingList = [], editingId = null) {
  const errors = {};
  const name = String(form.name || '').trim();
  if (!name) errors.name = 'Commodity name is required.';
  else {
    const dup = existingList.find(
      (c) => c.id !== editingId && normalizeText(c.name) === normalizeText(name)
    );
    if (dup) errors.name = `"${dup.name}" already exists in this category.`;
  }
  return { valid: Object.keys(errors).length === 0, errors };
}

export function parseCsvText(csvText) {
  const lines = String(csvText || '')
    .replace(/^\uFEFF/, '')
    .split(/\r?\n/)
    .filter((l) => l.trim().length > 0);
  if (lines.length < 2) return { headers: [], rows: [] };

  const parseLine = (line) => {
    const out = [];
    let cur = '';
    let inQuotes = false;
    for (let i = 0; i < line.length; i += 1) {
      const ch = line[i];
      if (ch === '"') {
        if (inQuotes && line[i + 1] === '"') {
          cur += '"';
          i += 1;
        } else {
          inQuotes = !inQuotes;
        }
      } else if (ch === ',' && !inQuotes) {
        out.push(cur.trim());
        cur = '';
      } else {
        cur += ch;
      }
    }
    out.push(cur.trim());
    return out;
  };

  const headers = parseLine(lines[0]);
  const rows = lines.slice(1).map((line) => {
    const vals = parseLine(line);
    const obj = {};
    headers.forEach((h, i) => {
      obj[h] = vals[i] ?? '';
    });
    return obj;
  });
  return { headers, rows };
}
