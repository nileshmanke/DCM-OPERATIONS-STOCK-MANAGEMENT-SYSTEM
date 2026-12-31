import bcrypt from 'bcryptjs';
import {
  clearAuthCookie,
  getAuthenticatedUser,
  getTokenPayload,
  sanitizeUser,
  setAuthCookie,
  signAuthToken,
} from './_lib/auth.js';
import { connectToDatabase, isMongoConfigured } from './_lib/db.js';
import {
  AuditLog,
  DailyDraft,
  DailySubmission,
  Dcm,
  Fc,
  Fe,
  RmCommodity,
  Setting,
  SfgCommodity,
  StockLedger,
  User,
} from './_lib/models.js';
import { MONGO_SCHEMA_VERSION, normalizeText, seedDatabase } from './_lib/seed.js';
import {
  computeLedgerFromMemory,
  rebuildAndPersistLedger,
  rebuildStreamsLedger,
  roundQty,
  summarizeEntries,
  toNum,
} from './_lib/stockEngine.js';

function stripId(doc) {
  if (!doc) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  delete obj._id;
  return obj;
}

function sendJson(res, status, data) {
  res.statusCode = status;
  res.setHeader('Content-Type', 'application/json; charset=utf-8');
  res.end(JSON.stringify(data));
}

function readJsonBody(req) {
  return new Promise((resolve, reject) => {
    if (req.body && typeof req.body === 'object') {
      resolve(req.body);
      return;
    }
    if (typeof req.body === 'string') {
      try {
        resolve(req.body ? JSON.parse(req.body) : {});
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
      return;
    }
    let raw = '';
    req.on('data', (chunk) => {
      raw += chunk;
      if (raw.length > 8 * 1024 * 1024) {
        reject(new Error('Payload too large'));
      }
    });
    req.on('end', () => {
      if (!raw) return resolve({});
      try {
        resolve(JSON.parse(raw));
      } catch {
        reject(new Error('Invalid JSON payload'));
      }
    });
    req.on('error', reject);
  });
}

function nextSeqId(prefix, docs, pad = 3) {
  const re = new RegExp(`^${prefix}(\\d+)$`, 'i');
  let max = 0;
  for (const d of docs) {
    const m = re.exec(d?.id || '');
    if (m) {
      const n = parseInt(m[1], 10);
      if (n > max) max = n;
    }
  }
  return `${prefix}${String(max + 1).padStart(pad, '0')}`;
}

function uid(prefix) {
  return `${prefix}-${Date.now().toString(36).toUpperCase()}-${Math.random().toString(36).slice(2, 8).toUpperCase()}`;
}

async function addAudit({ actor, action, targetType, targetId, targetLabel, details, reason = '', before = null, after = null }) {
  const entry = {
    id: uid('AUD'),
    timestamp: new Date().toISOString(),
    actorId: actor?.id || 'SYSTEM',
    actorName: actor?.fullName || actor?.username || 'System',
    actorRole: actor?.role || 'admin',
    action,
    targetType,
    targetId: targetId || '',
    targetLabel: targetLabel || '',
    details: details || '',
    reason: reason || '',
    before,
    after,
  };
  await AuditLog.create(entry);
  return entry;
}

function applyCors(req, res) {
  const allowed = String(process.env.CORS_ORIGIN || '')
    .split(',')
    .map((s) => s.trim())
    .filter(Boolean);
  const origin = req.headers?.origin;
  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Credentials', 'true');
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,PATCH,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type,Authorization');
  }
}

async function loadBootstrapForUser(currentUser) {
  const isAdmin = currentUser.role === 'admin';
  const [fcs, fes, dcms, rmCommodities, sfgCommodities, settingsDoc, users, dailyDrafts, dailySubmissions, stockLedger, auditLogs] = await Promise.all([
    Fc.find().sort({ id: 1 }).lean(),
    Fe.find().sort({ id: 1 }).lean(),
    isAdmin ? Dcm.find().sort({ id: 1 }).lean() : Dcm.find({ feId: currentUser.feId }).sort({ id: 1 }).lean(),
    RmCommodity.find().sort({ id: 1 }).lean(),
    SfgCommodity.find().sort({ id: 1 }).lean(),
    Setting.findOne({ key: 'app' }).lean(),
    isAdmin ? User.find().sort({ id: 1 }).lean() : Promise.resolve([currentUser]),
    isAdmin ? DailyDraft.find().lean() : DailyDraft.find({ feId: currentUser.feId }).lean(),
    isAdmin ? DailySubmission.find().lean() : DailySubmission.find({ feId: currentUser.feId }).lean(),
    isAdmin ? StockLedger.find().lean() : StockLedger.find({ feId: currentUser.feId }).lean(),
    isAdmin
      ? AuditLog.find().sort({ timestamp: -1 }).limit(300).lean()
      : AuditLog.find({ actorId: currentUser.id }).sort({ timestamp: -1 }).limit(100).lean(),
  ]);
  return {
    users: users.map(sanitizeUser),
    fcs: fcs.map(stripId),
    fes: fes.map(stripId),
    dcms: dcms.map(stripId),
    rmCommodities: rmCommodities.map(stripId),
    sfgCommodities: sfgCommodities.map(stripId),
    dailyDrafts: dailyDrafts.map(stripId),
    dailySubmissions: dailySubmissions.map(stripId),
    stockLedger: stockLedger.map(stripId),
    auditLogs: auditLogs.map(stripId),
    settings: stripId(settingsDoc) || { schemaVersion: MONGO_SCHEMA_VERSION, allowNegativeStock: false, autoSaveDelayMs: 600 },
  };
}

function collectStreamKeys(entries = []) {
  return [...new Set(entries.filter((e) => e?.dcmId && e?.commodityId).map((e) => `${e.dcmId}|${e.materialType || 'RM'}|${e.commodityId}`))];
}

export default async function handler(req, res) {
  applyCors(req, res);
  if (req.method === 'OPTIONS') {
    res.statusCode = 204;
    res.end();
    return;
  }

  const parsedUrl = new URL(req.url || '/', 'http://localhost');
  const fullPath = parsedUrl.pathname.replace(/\/+$/, '') || '/';
  const apiPath = fullPath.startsWith('/api') ? fullPath.slice(4) || '/' : fullPath;
  const method = (req.method || 'GET').toUpperCase();

  try {
    // 1. Health check (works even before MONGODB_URI is filled in!)
    if (apiPath === '/health' && method === 'GET') {
      if (!isMongoConfigured()) {
        return sendJson(res, 200, {
          ok: false,
          configured: false,
          dbConnected: false,
          message:
            'MONGODB_URI is missing. Add your MongoDB Atlas connection string to .env (local) or Vercel Environment Variables (production).',
        });
      }
      try {
        await connectToDatabase();
        await seedDatabase();
        return sendJson(res, 200, {
          ok: true,
          configured: true,
          dbConnected: true,
          schemaVersion: MONGO_SCHEMA_VERSION,
          message: 'Connected to MongoDB Atlas.',
        });
      } catch (err) {
        return sendJson(res, 503, {
          ok: false,
          configured: true,
          dbConnected: false,
          message: err.message || 'Unable to connect to MongoDB Atlas.',
        });
      }
    }

    // All other routes require a live MongoDB Atlas connection
    await connectToDatabase();
    await seedDatabase();

    // ---------------- AUTH ----------------
    if (apiPath === '/auth/login' && method === 'POST') {
      const { username, password, expectedRole } = await readJsonBody(req);
      const normUser = normalizeText(username);
      if (!normUser || !password) {
        return sendJson(res, 400, { error: 'Username and password are required.' });
      }
      const user = await User.findOne({ username: normUser }).lean();
      if (!user) return sendJson(res, 401, { error: 'Invalid username or password.' });
      if (expectedRole && user.role !== expectedRole) {
        return sendJson(res, 403, {
          error:
            expectedRole === 'admin'
              ? 'This account does not have Administrator access. Please use FE Login.'
              : 'This is an Administrator account. Please switch to the Admin Login tab.',
        });
      }
      const okPwd = await bcrypt.compare(password, user.passwordHash);
      if (!okPwd) return sendJson(res, 401, { error: 'Invalid username or password.' });
      if (user.status !== 'Active') {
        return sendJson(res, 403, {
          error: 'Your account has been deactivated. Please contact your Administrator.',
        });
      }
      const safe = sanitizeUser(user);
      const token = signAuthToken(safe);
      setAuthCookie(req, res, token);

      // Run FE lookup, audit log, AND full bootstrap ALL IN PARALLEL so login lands instantly on a populated dashboard!
      const [feDoc, bootstrap] = await Promise.all([
        safe.feId ? Fe.findOne({ id: safe.feId }).lean() : Promise.resolve(null),
        loadBootstrapForUser(safe),
        addAudit({
          actor: safe,
          action: 'USER_LOGIN',
          targetType: 'AUTH',
          targetId: safe.id,
          targetLabel: safe.username,
          details: `${safe.role.toUpperCase()} logged in as ${safe.fullName}`,
        }),
      ]);
      return sendJson(res, 200, { ok: true, user: safe, fe: stripId(feDoc), bootstrap });
    }

    if (apiPath === '/auth/logout' && method === 'POST') {
      // Zero extra DB lookup: decode JWT directly and clear cookie immediately!
      const payload = getTokenPayload(req);
      clearAuthCookie(req, res);
      if (payload?.sub) {
        await addAudit({
          actor: { id: payload.sub, fullName: payload.username, username: payload.username, role: payload.role },
          action: 'USER_LOGOUT',
          targetType: 'AUTH',
          targetId: payload.sub,
          targetLabel: payload.username,
          details: `${payload.username} logged out`,
        }).catch(() => {});
      }
      return sendJson(res, 200, { ok: true });
    }

    if (apiPath === '/auth/me' && method === 'GET') {
      const user = await getAuthenticatedUser(req);
      if (!user) return sendJson(res, 401, { error: 'Not authenticated.' });
      const fe = user.feId ? stripId(await Fe.findOne({ id: user.feId }).lean()) : null;
      return sendJson(res, 200, { ok: true, user, fe });
    }

    // Require authentication for everything below
    const currentUser = await getAuthenticatedUser(req);
    if (!currentUser) {
      return sendJson(res, 401, { error: 'Authentication required. Please log in again.' });
    }
    const isAdmin = currentUser.role === 'admin';

    const requireAdmin = () => {
      if (!isAdmin) {
        sendJson(res, 403, { error: 'Administrator permission required.' });
        return false;
      }
      return true;
    };

    // ---------------- BOOTSTRAP ----------------
    if (apiPath === '/bootstrap' && method === 'GET') {
      const data = await loadBootstrapForUser(currentUser);
      return sendJson(res, 200, { ok: true, ...data });
    }

    // ---------------- PROFILE ----------------
    if (apiPath === '/profile' && method === 'PATCH') {
      const body = await readJsonBody(req);
      const userDoc = await User.findOne({ id: currentUser.id });
      if (!userDoc) return sendJson(res, 404, { error: 'User not found.' });

      if (body.newPassword) {
        if (!body.currentPassword) {
          return sendJson(res, 400, { error: 'Current password is required.' });
        }
        const okCur = await bcrypt.compare(body.currentPassword, userDoc.passwordHash);
        if (!okCur) return sendJson(res, 400, { error: 'Current password is incorrect.' });
        if (String(body.newPassword).length < 6) {
          return sendJson(res, 400, { error: 'New password must be at least 6 characters.' });
        }
        userDoc.passwordHash = await bcrypt.hash(String(body.newPassword), 10);
      }
      if (body.fullName !== undefined && String(body.fullName).trim()) {
        userDoc.fullName = String(body.fullName).trim();
      }
      if (body.email !== undefined) userDoc.email = String(body.email).trim();
      if (body.phone !== undefined) userDoc.phone = String(body.phone).trim();
      userDoc.updatedAt = new Date().toISOString();
      await userDoc.save();

      if (userDoc.feId) {
        await Fe.updateOne(
          { id: userDoc.feId },
          {
            $set: {
              name: userDoc.fullName,
              email: userDoc.email,
              phone: userDoc.phone,
              updatedAt: userDoc.updatedAt,
            },
          }
        );
      }

      const safe = sanitizeUser(userDoc);
      await addAudit({
        actor: safe,
        action: body.newPassword ? 'PROFILE_PASSWORD_UPDATED' : 'PROFILE_UPDATED',
        targetType: 'USER',
        targetId: safe.id,
        targetLabel: safe.fullName,
        details: body.newPassword ? 'Updated password.' : 'Updated profile contact details.',
      });
      return sendJson(res, 200, { ok: true, user: safe });
    }

    // ---------------- FCS ----------------
    if (apiPath === '/fcs' && method === 'POST') {
      if (!requireAdmin()) return;
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'FC Name is required.' });
      const norm = normalizeText(name);
      if (await Fc.findOne({ nameNormalized: norm })) {
        return sendJson(res, 409, { error: `An FC named "${name}" already exists.` });
      }
      const existing = await Fc.find({}, { id: 1 }).lean();
      const now = new Date().toISOString();
      const doc = {
        id: nextSeqId('FC', existing),
        name,
        nameNormalized: norm,
        cluster: String(body.cluster || '').trim(),
        phone: String(body.phone || '').trim(),
        email: String(body.email || '').trim(),
        status: body.status === 'Inactive' ? 'Inactive' : 'Active',
        createdAt: now,
        updatedAt: now,
      };
      await Fc.create(doc);
      await addAudit({
        actor: currentUser,
        action: 'FC_CREATED',
        targetType: 'FC',
        targetId: doc.id,
        targetLabel: doc.name,
        details: `Created FC ${doc.name} (${doc.id})`,
      });
      return sendJson(res, 201, { ok: true, fc: doc });
    }

    const fcMatch = /^\/fcs\/([^/]+)$/.exec(apiPath);
    if (fcMatch && method === 'PUT') {
      if (!requireAdmin()) return;
      const id = decodeURIComponent(fcMatch[1]);
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'FC Name is required.' });
      const norm = normalizeText(name);
      const dup = await Fc.findOne({ nameNormalized: norm, id: { $ne: id } });
      if (dup) return sendJson(res, 409, { error: `An FC named "${name}" already exists.` });
      const updated = await Fc.findOneAndUpdate(
        { id },
        {
          $set: {
            name,
            nameNormalized: norm,
            cluster: String(body.cluster || '').trim(),
            phone: String(body.phone || '').trim(),
            email: String(body.email || '').trim(),
            status: body.status === 'Inactive' ? 'Inactive' : 'Active',
            updatedAt: new Date().toISOString(),
          },
        },
        { new: true }
      ).lean();
      if (!updated) return sendJson(res, 404, { error: 'FC not found.' });
      await addAudit({ actor: currentUser, action: 'FC_UPDATED', targetType: 'FC', targetId: id, targetLabel: name, details: `Updated FC ${name}` });
      return sendJson(res, 200, { ok: true, fc: stripId(updated) });
    }

    const fcToggleMatch = /^\/fcs\/([^/]+)\/toggle$/.exec(apiPath);
    if (fcToggleMatch && method === 'PATCH') {
      if (!requireAdmin()) return;
      const id = decodeURIComponent(fcToggleMatch[1]);
      const target = await Fc.findOne({ id });
      if (!target) return sendJson(res, 404, { error: 'FC not found.' });
      target.status = target.status === 'Active' ? 'Inactive' : 'Active';
      target.updatedAt = new Date().toISOString();
      await target.save();
      await addAudit({ actor: currentUser, action: target.status === 'Active' ? 'FC_ACTIVATED' : 'FC_DEACTIVATED', targetType: 'FC', targetId: id, targetLabel: target.name, details: `Changed FC status to ${target.status}` });
      return sendJson(res, 200, { ok: true, fc: stripId(target) });
    }

    if (fcMatch && method === 'DELETE') {
      if (!requireAdmin()) return;
      const id = decodeURIComponent(fcMatch[1]);
      const assigned = await Dcm.countDocuments({ fcId: id });
      if (assigned > 0) return sendJson(res, 409, { error: `Cannot delete FC: ${assigned} DCM(s) are assigned.` });
      const deleted = await Fc.findOneAndDelete({ id }).lean();
      if (!deleted) return sendJson(res, 404, { error: 'FC not found.' });
      await addAudit({ actor: currentUser, action: 'FC_DELETED', targetType: 'FC', targetId: id, targetLabel: deleted.name, details: `Deleted FC ${deleted.name}` });
      return sendJson(res, 200, { ok: true });
    }

    // ---------------- FES ----------------
    if (apiPath === '/fes' && method === 'POST') {
      if (!requireAdmin()) return;
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      const username = normalizeText(body.username);
      const password = String(body.password || '');
      if (!name || !username || password.length < 6) {
        return sendJson(res, 400, { error: 'Name, username, and password (min 6 chars) are required.' });
      }
      if (await User.findOne({ username })) {
        return sendJson(res, 409, { error: `Username "${username}" is already in use.` });
      }
      const [existingFes, existingUsers] = await Promise.all([
        Fe.find({}, { id: 1 }).lean(),
        User.find({}, { id: 1 }).lean(),
      ]);
      const feId = nextSeqId('FE', existingFes);
      const userId = nextSeqId('USR', existingUsers);
      const now = new Date().toISOString();
      const status = body.status === 'Inactive' ? 'Inactive' : 'Active';
      const userDoc = {
        id: userId,
        username,
        passwordHash: await bcrypt.hash(password, 10),
        role: 'fe',
        fullName: name,
        feId,
        email: String(body.email || '').trim(),
        phone: String(body.phone || '').trim(),
        status,
        createdAt: now,
        updatedAt: now,
      };
      const feDoc = {
        id: feId,
        userId,
        name,
        username,
        fcId: String(body.fcId || ''),
        phone: userDoc.phone,
        email: userDoc.email,
        status,
        createdAt: now,
        updatedAt: now,
      };
      await Promise.all([User.create(userDoc), Fe.create(feDoc)]);
      await addAudit({ actor: currentUser, action: 'FE_CREATED', targetType: 'FE', targetId: feId, targetLabel: name, details: `Created FE account "${username}" for ${name}` });
      return sendJson(res, 201, { ok: true, fe: feDoc, user: sanitizeUser(userDoc) });
    }

    const feMatch = /^\/fes\/([^/]+)$/.exec(apiPath);
    if (feMatch && method === 'PUT') {
      if (!requireAdmin()) return;
      const id = decodeURIComponent(feMatch[1]);
      const body = await readJsonBody(req);
      const feDoc = await Fe.findOne({ id });
      if (!feDoc) return sendJson(res, 404, { error: 'FE not found.' });
      const name = String(body.name || feDoc.name).trim();
      const username = normalizeText(body.username || feDoc.username);
      const dupUser = await User.findOne({ username, id: { $ne: feDoc.userId } });
      if (dupUser) return sendJson(res, 409, { error: `Username "${username}" is already in use.` });
      const now = new Date().toISOString();
      feDoc.name = name;
      feDoc.username = username;
      feDoc.fcId = String(body.fcId || '');
      feDoc.email = String(body.email || '').trim();
      feDoc.phone = String(body.phone || '').trim();
      feDoc.status = body.status === 'Inactive' ? 'Inactive' : 'Active';
      feDoc.updatedAt = now;
      await feDoc.save();

      const userUpdate = { fullName: name, username, email: feDoc.email, phone: feDoc.phone, status: feDoc.status, updatedAt: now };
      if (body.password && String(body.password).length >= 6) {
        userUpdate.passwordHash = await bcrypt.hash(String(body.password), 10);
      }
      const userDoc = await User.findOneAndUpdate({ id: feDoc.userId }, { $set: userUpdate }, { new: true }).lean();
      await addAudit({ actor: currentUser, action: 'FE_UPDATED', targetType: 'FE', targetId: id, targetLabel: name, details: `Updated FE ${name} (${username})${body.password ? ' including password reset' : ''}` });
      return sendJson(res, 200, { ok: true, fe: stripId(feDoc), user: sanitizeUser(userDoc) });
    }

    const feToggleMatch = /^\/fes\/([^/]+)\/toggle$/.exec(apiPath);
    if (feToggleMatch && method === 'PATCH') {
      if (!requireAdmin()) return;
      const id = decodeURIComponent(feToggleMatch[1]);
      const feDoc = await Fe.findOne({ id });
      if (!feDoc) return sendJson(res, 404, { error: 'FE not found.' });
      const newStatus = feDoc.status === 'Active' ? 'Inactive' : 'Active';
      const now = new Date().toISOString();
      feDoc.status = newStatus;
      feDoc.updatedAt = now;
      await feDoc.save();
      await User.updateOne({ id: feDoc.userId }, { $set: { status: newStatus, updatedAt: now } });
      await addAudit({ actor: currentUser, action: newStatus === 'Active' ? 'FE_ACTIVATED' : 'FE_DEACTIVATED', targetType: 'FE', targetId: id, targetLabel: feDoc.name, details: `Set FE ${feDoc.username} to ${newStatus}` });
      return sendJson(res, 200, { ok: true, fe: stripId(feDoc) });
    }

    // ---------------- DCMS (Admin AND FE can add!) ----------------
    if (apiPath === '/dcms' && method === 'POST') {
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'DCM Name is required.' });
      const norm = normalizeText(name);
      const dup = await Dcm.findOne({ nameNormalized: norm }).lean();
      if (dup) {
        return sendJson(res, 409, { error: `A DCM named "${dup.name}" already exists (${dup.id}).` });
      }
      const fcId = String(body.fcId || '').trim();
      // Security: FE always assigns newly created DCM to themselves!
      const feId = isAdmin ? String(body.feId || '').trim() : currentUser.feId;
      if (!fcId) return sendJson(res, 400, { error: 'Please select an FC.' });
      if (!feId) return sendJson(res, 400, { error: 'Please assign an FE.' });

      const existing = await Dcm.find({}, { id: 1 }).lean();
      const id = nextSeqId('DCM', existing);
      const now = new Date().toISOString();
      const initBal = {};
      if (body.initialOpeningBalances && typeof body.initialOpeningBalances === 'object') {
        for (const [k, v] of Object.entries(body.initialOpeningBalances)) {
          initBal[k] = Math.max(0, roundQty(toNum(v)));
        }
      } else {
        initBal.RM001 = 0;
      }

      const dcmDoc = {
        id,
        name,
        nameNormalized: norm,
        projectName: String(body.projectName || 'Demo DCM Network').trim(),
        cluster: String(body.cluster || '').trim(),
        subCluster: String(body.subCluster || '').trim(),
        village: String(body.village || '').trim(),
        fcId,
        feId,
        status: isAdmin && body.status === 'Inactive' ? 'Inactive' : 'Active',
        initialOpeningBalances: initBal,
        initialSfgOpeningBalances: body.initialSfgOpeningBalances || {},
        createdAt: now,
        updatedAt: now,
      };
      await Dcm.create(dcmDoc);
      await addAudit({
        actor: currentUser,
        action: 'DCM_CREATED',
        targetType: 'DCM',
        targetId: id,
        targetLabel: name,
        details: `${currentUser.role.toUpperCase()} added DCM ${name} (${id}) assigned to FE ${feId} & FC ${fcId}.`,
      });
      return sendJson(res, 201, { ok: true, dcm: dcmDoc });
    }

    if (apiPath === '/dcms/import' && method === 'POST') {
      if (!requireAdmin()) return;
      const { rows = [] } = await readJsonBody(req);
      const [existingDcms, existingFcs, existingFes, existingUsers] = await Promise.all([
        Dcm.find().lean(),
        Fc.find().lean(),
        Fe.find().lean(),
        User.find().lean(),
      ]);
      const seenNames = new Set(existingDcms.map((d) => normalizeText(d.name)));
      const fcLookup = new Map(existingFcs.map((f) => [normalizeText(f.name), f]));
      const feLookup = new Map(existingFes.map((f) => [normalizeText(f.name), f]));
      const allFcs = [...existingFcs];
      const allFes = [...existingFes];
      const allUsers = [...existingUsers];
      const newDcms = [], newFcs = [], newFes = [], newUsers = [];
      let skippedDuplicates = 0;
      const now = new Date().toISOString();

      for (const row of rows) {
        const dcmName = String(row['DCM Name'] || row['dcm_name'] || row['Name'] || row['name'] || '').trim();
        if (!dcmName) continue;
        const norm = normalizeText(dcmName);
        if (seenNames.has(norm)) {
          skippedDuplicates += 1;
          continue;
        }
        seenNames.add(norm);

        const fcName = String(row['FC Name'] || row['fc_name'] || row['FC'] || '').trim();
        const feName = String(row['FE Name'] || row['fe_name'] || row['FE'] || '').trim();
        let fc = fcName ? fcLookup.get(normalizeText(fcName)) : allFcs[0];
        if (!fc && fcName) {
          fc = { id: nextSeqId('FC', allFcs), name: fcName, nameNormalized: normalizeText(fcName), cluster: String(row['Cluster'] || '').trim(), phone: '', email: '', status: 'Active', createdAt: now, updatedAt: now };
          allFcs.push(fc); newFcs.push(fc); fcLookup.set(fc.nameNormalized, fc);
        }
        let fe = feName ? feLookup.get(normalizeText(feName)) : allFes[0];
        if (!fe && feName) {
          const feId = nextSeqId('FE', allFes);
          const userId = nextSeqId('USR', allUsers);
          const username = `fe${allFes.length + 1}`;
          fe = { id: feId, userId, name: feName, username, fcId: fc?.id || '', phone: '', email: '', status: 'Active', createdAt: now, updatedAt: now };
          const user = { id: userId, username, passwordHash: await bcrypt.hash('FE@123', 10), role: 'fe', fullName: feName, feId, email: '', phone: '', status: 'Active', createdAt: now, updatedAt: now };
          allFes.push(fe); allUsers.push(user); newFes.push(fe); newUsers.push(user);
          feLookup.set(normalizeText(feName), fe);
        }
        const id = nextSeqId('DCM', [...existingDcms, ...newDcms]);
        newDcms.push({
          id,
          name: dcmName,
          nameNormalized: norm,
          projectName: String(row['Project Name'] || row['Project'] || 'Demo DCM Network').trim(),
          cluster: String(row['Cluster'] || '').trim(),
          subCluster: String(row['Sub-Cluster'] || '').trim(),
          village: String(row['Village'] || '').trim(),
          fcId: fc?.id || allFcs[0]?.id || '',
          feId: fe?.id || allFes[0]?.id || '',
          status: String(row['Status'] || 'Active').trim() === 'Inactive' ? 'Inactive' : 'Active',
          initialOpeningBalances: { RM001: 0 },
          initialSfgOpeningBalances: {},
          createdAt: now,
          updatedAt: now,
        });
      }
      if (newFcs.length) await Fc.insertMany(newFcs);
      if (newUsers.length) await User.insertMany(newUsers);
      if (newFes.length) await Fe.insertMany(newFes);
      if (newDcms.length) {
        await Dcm.insertMany(newDcms);
        await addAudit({ actor: currentUser, action: 'DCM_CSV_IMPORT', targetType: 'DCM', targetId: 'CSV', targetLabel: 'Bulk CSV Import', details: `Imported ${newDcms.length} new unique DCMs (${skippedDuplicates} duplicates skipped).` });
      }
      return sendJson(res, 200, { ok: true, addedCount: newDcms.length, skippedDuplicates, createdFcs: newFcs.length, createdFes: newFes.length });
    }

    const dcmInitMatch = /^\/dcms\/([^/]+)\/initial-balance$/.exec(apiPath);
    if (dcmInitMatch && method === 'PUT') {
      if (!requireAdmin()) return;
      const dcmId = decodeURIComponent(dcmInitMatch[1]);
      const { materialType, commodityId, value, reason } = await readJsonBody(req);
      const dcm = await Dcm.findOne({ id: dcmId });
      if (!dcm) return sendJson(res, 404, { error: 'DCM not found.' });
      const qty = Math.max(0, roundQty(toNum(value)));
      const field = materialType === 'SFG' ? 'initialSfgOpeningBalances' : 'initialOpeningBalances';
      const prevVal = toNum(dcm[field]?.[commodityId]);
      dcm[field] = { ...(dcm[field] || {}), [commodityId]: qty };
      dcm.updatedAt = new Date().toISOString();
      dcm.markModified(field);
      await dcm.save();
      await rebuildStreamsLedger([`${dcmId}|${materialType || 'RM'}|${commodityId}`]);
      await addAudit({
        actor: currentUser,
        action: 'INITIAL_OPENING_BALANCE_UPDATED',
        targetType: 'STOCK',
        targetId: dcmId,
        targetLabel: `${dcm.name} · ${commodityId}`,
        details: `Updated initial opening balance (${materialType}) from ${prevVal} kg to ${qty} kg and recalculated downstream stock.`,
        reason: reason || 'Admin stock configuration',
        before: prevVal,
        after: qty,
      });
      return sendJson(res, 200, { ok: true, dcm: stripId(dcm) });
    }

    const dcmToggleMatch = /^\/dcms\/([^/]+)\/toggle$/.exec(apiPath);
    if (dcmToggleMatch && method === 'PATCH') {
      if (!requireAdmin()) return;
      const id = decodeURIComponent(dcmToggleMatch[1]);
      const dcm = await Dcm.findOne({ id });
      if (!dcm) return sendJson(res, 404, { error: 'DCM not found.' });
      dcm.status = dcm.status === 'Active' ? 'Inactive' : 'Active';
      dcm.updatedAt = new Date().toISOString();
      await dcm.save();
      await addAudit({ actor: currentUser, action: dcm.status === 'Active' ? 'DCM_ACTIVATED' : 'DCM_DEACTIVATED', targetType: 'DCM', targetId: id, targetLabel: dcm.name, details: `Changed DCM status to ${dcm.status}` });
      return sendJson(res, 200, { ok: true, dcm: stripId(dcm) });
    }

    const dcmMatch = /^\/dcms\/([^/]+)$/.exec(apiPath);
    if (dcmMatch && method === 'PUT') {
      if (!requireAdmin()) return;
      const id = decodeURIComponent(dcmMatch[1]);
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'DCM Name is required.' });
      const norm = normalizeText(name);
      const dup = await Dcm.findOne({ nameNormalized: norm, id: { $ne: id } });
      if (dup) return sendJson(res, 409, { error: `A DCM named "${dup.name}" already exists.` });
      const existing = await Dcm.findOne({ id });
      if (!existing) return sendJson(res, 404, { error: 'DCM not found.' });
      existing.name = name;
      existing.nameNormalized = norm;
      existing.projectName = String(body.projectName || existing.projectName).trim();
      existing.cluster = String(body.cluster ?? existing.cluster ?? '').trim();
      existing.subCluster = String(body.subCluster ?? existing.subCluster ?? '').trim();
      existing.village = String(body.village ?? existing.village ?? '').trim();
      existing.fcId = body.fcId || existing.fcId;
      existing.feId = body.feId || existing.feId;
      existing.status = body.status === 'Inactive' ? 'Inactive' : 'Active';
      if (body.initialOpeningBalances && typeof body.initialOpeningBalances === 'object') {
        existing.initialOpeningBalances = { ...(existing.initialOpeningBalances || {}), ...body.initialOpeningBalances };
        existing.markModified('initialOpeningBalances');
      }
      existing.updatedAt = new Date().toISOString();
      await existing.save();
      if (body.initialOpeningBalances && typeof body.initialOpeningBalances === 'object') {
        const keys = Object.keys(body.initialOpeningBalances).map((c) => `${id}|RM|${c}`);
        await rebuildStreamsLedger(keys);
      }
      await addAudit({ actor: currentUser, action: 'DCM_UPDATED', targetType: 'DCM', targetId: id, targetLabel: name, details: `Updated DCM ${name} (${id})` });
      return sendJson(res, 200, { ok: true, dcm: stripId(existing) });
    }

    if (dcmMatch && method === 'DELETE') {
      if (!requireAdmin()) return;
      const id = decodeURIComponent(dcmMatch[1]);
      const deleted = await Dcm.findOneAndDelete({ id }).lean();
      if (!deleted) return sendJson(res, 404, { error: 'DCM not found.' });
      await Promise.all([
        StockLedger.deleteMany({ dcmId: id }),
        addAudit({ actor: currentUser, action: 'DCM_DELETED', targetType: 'DCM', targetId: id, targetLabel: deleted.name, details: `Deleted DCM ${deleted.name}` }),
      ]);
      return sendJson(res, 200, { ok: true });
    }

    // ---------------- COMMODITIES (RM / SFG strictly separated) ----------------
    const commCreateMatch = /^\/commodities\/(RM|SFG)$/.exec(apiPath);
    if (commCreateMatch && method === 'POST') {
      if (!requireAdmin()) return;
      const category = commCreateMatch[1];
      const Model = category === 'SFG' ? SfgCommodity : RmCommodity;
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'Commodity name is required.' });
      const norm = normalizeText(name);
      if (await Model.findOne({ nameNormalized: norm })) {
        return sendJson(res, 409, { error: `"${name}" already exists in ${category}.` });
      }
      const existing = await Model.find({}, { id: 1 }).lean();
      const now = new Date().toISOString();
      const doc = {
        id: nextSeqId(category, existing),
        name,
        nameNormalized: norm,
        unit: 'kg',
        ...(category === 'SFG' ? { avgBagWeightKg: toNum(body.avgBagWeightKg) || 10 } : {}),
        description: String(body.description || '').trim(),
        status: body.status === 'Inactive' ? 'Inactive' : 'Active',
        isDefault: false,
        createdAt: now,
        updatedAt: now,
      };
      await Model.create(doc);
      await addAudit({ actor: currentUser, action: `${category}_COMMODITY_CREATED`, targetType: 'COMMODITY', targetId: doc.id, targetLabel: `${name} (${category})`, details: `Added ${category} commodity "${name}"` });
      return sendJson(res, 201, { ok: true, commodity: doc });
    }

    const commItemMatch = /^\/commodities\/(RM|SFG)\/([^/]+)$/.exec(apiPath);
    if (commItemMatch && method === 'PUT') {
      if (!requireAdmin()) return;
      const category = commItemMatch[1];
      const id = decodeURIComponent(commItemMatch[2]);
      const Model = category === 'SFG' ? SfgCommodity : RmCommodity;
      const body = await readJsonBody(req);
      const name = String(body.name || '').trim();
      if (!name) return sendJson(res, 400, { error: 'Commodity name is required.' });
      const norm = normalizeText(name);
      if (await Model.findOne({ nameNormalized: norm, id: { $ne: id } })) {
        return sendJson(res, 409, { error: `"${name}" already exists in ${category}.` });
      }
      const update = {
        name,
        nameNormalized: norm,
        description: String(body.description || '').trim(),
        status: body.status === 'Inactive' ? 'Inactive' : 'Active',
        updatedAt: new Date().toISOString(),
      };
      if (category === 'SFG') update.avgBagWeightKg = toNum(body.avgBagWeightKg) || 10;
      const updated = await Model.findOneAndUpdate({ id }, { $set: update }, { new: true }).lean();
      if (!updated) return sendJson(res, 404, { error: 'Commodity not found.' });
      await addAudit({ actor: currentUser, action: `${category}_COMMODITY_UPDATED`, targetType: 'COMMODITY', targetId: id, targetLabel: `${name} (${category})`, details: `Updated ${category} commodity "${name}"` });
      return sendJson(res, 200, { ok: true, commodity: stripId(updated) });
    }

    if (commItemMatch && method === 'DELETE') {
      if (!requireAdmin()) return;
      const category = commItemMatch[1];
      const id = decodeURIComponent(commItemMatch[2]);
      const Model = category === 'SFG' ? SfgCommodity : RmCommodity;
      const used = await StockLedger.countDocuments({ materialType: category, commodityId: id });
      if (used > 0) {
        return sendJson(res, 409, { error: 'Cannot delete commodity used by historical entries. Set it Inactive instead.' });
      }
      const deleted = await Model.findOneAndDelete({ id }).lean();
      if (!deleted) return sendJson(res, 404, { error: 'Commodity not found.' });
      await addAudit({ actor: currentUser, action: `${category}_COMMODITY_DELETED`, targetType: 'COMMODITY', targetId: id, targetLabel: `${deleted.name} (${category})`, details: `Deleted ${category} commodity "${deleted.name}"` });
      return sendJson(res, 200, { ok: true });
    }

    // ---------------- DRAFTS ----------------
    if (apiPath === '/drafts' && method === 'PUT') {
      const { feId: reqFeId, date, entries = [], notes = '' } = await readJsonBody(req);
      const feId = isAdmin ? reqFeId : currentUser.feId;
      if (!feId || !date) return sendJson(res, 400, { error: 'feId and date are required.' });
      const [lockedSub, existing] = await Promise.all([
        DailySubmission.exists({ feId, date, locked: true }),
        DailyDraft.findOne({ feId, date }).lean(),
      ]);
      if (lockedSub) return sendJson(res, 409, { error: 'Report is submitted and locked. Draft cannot be saved.' });
      const now = new Date().toISOString();
      const cleaned = entries.map((e) => {
        const copy = { ...e };
        delete copy._openingMeta;
        return copy;
      });
      const prevStreams = collectStreamKeys(existing?.entries || []);
      const nextStreams = collectStreamKeys(cleaned);
      const doc = await DailyDraft.findOneAndUpdate(
        { feId, date },
        {
          $set: { entries: cleaned, notes, updatedAt: now },
          $inc: { savedCount: 1 },
          $setOnInsert: { id: uid('DRF') },
        },
        { upsert: true, new: true }
      ).lean();
      // Only update touched streams (fast targeted upsert instead of wiping whole ledger!)
      await rebuildStreamsLedger([...prevStreams, ...nextStreams]);
      return sendJson(res, 200, { ok: true, draft: stripId(doc) });
    }

    // ---------------- SUBMISSIONS ----------------
    if (apiPath === '/submissions' && method === 'POST') {
      const { feId: reqFeId, date, entries = [], notes = '' } = await readJsonBody(req);
      const feId = isAdmin ? reqFeId : currentUser.feId;
      if (!feId || !date) return sendJson(res, 400, { error: 'feId and date are required.' });
      if (!Array.isArray(entries) || entries.length === 0) {
        return sendJson(res, 400, { error: 'At least one entry is required before submitting.' });
      }

      const now = new Date().toISOString();
      const cleanedEntries = entries.map((e) => {
        const copy = { ...e };
        delete copy._openingMeta;
        return {
          ...copy,
          materialType: copy.materialType === 'SFG' ? 'SFG' : 'RM',
          inward: roundQty(toNum(copy.inward)),
          processing: roundQty(toNum(copy.processing)),
          wastage: roundQty(toNum(copy.wastage)),
          sfgDispatchKg: copy.materialType === 'SFG' ? roundQty(toNum(copy.sfgDispatchKg)) : 0,
          sfgDispatchBags: copy.materialType === 'SFG' ? Math.round(toNum(copy.sfgDispatchBags)) : 0,
        };
      });
      const touchedDcmIds = [...new Set(cleanedEntries.map((e) => e.dcmId).filter(Boolean))];

      // Single parallel read scoped strictly to affected DCMs + this FE/date!
      const [feDoc, existingSub, dcms, relatedSubs, relatedDrafts, settingsDoc] = await Promise.all([
        Fe.findOne({ id: feId }).lean(),
        DailySubmission.findOne({ feId, date }).lean(),
        Dcm.find({ id: { $in: touchedDcmIds } }).lean(),
        DailySubmission.find({ 'entries.dcmId': { $in: touchedDcmIds } }).lean(),
        DailyDraft.find({ 'entries.dcmId': { $in: touchedDcmIds } }).lean(),
        Setting.findOne({ key: 'app' }).lean(),
      ]);
      if (!feDoc) return sendJson(res, 404, { error: 'FE not found.' });
      if (existingSub && existingSub.locked) {
        return sendJson(res, 409, { error: 'This date is already submitted and locked.' });
      }

      const candidateSub = existingSub
        ? {
            ...stripId(existingSub),
            status: 'Resubmitted',
            locked: true,
            version: (existingSub.version || 1) + 1,
            submittedAt: now,
            submittedBy: currentUser.fullName,
            notes,
            entries: cleanedEntries,
          }
        : {
            id: uid('SUB'),
            feId,
            feName: feDoc.name,
            date,
            status: 'Submitted',
            locked: true,
            version: 1,
            submittedAt: now,
            submittedBy: currentUser.fullName,
            unlockedAt: null,
            unlockedBy: null,
            unlockReason: null,
            notes,
            isSeededHistorical: false,
            entries: cleanedEntries,
            summary: {},
            originalSnapshot: null,
            history: [],
          };

      // Validate negative closing stock across affected streams only!
      const projectedSubs = existingSub
        ? relatedSubs.map((s) => (s.id === existingSub.id ? candidateSub : s))
        : [...relatedSubs, candidateSub];
      const projectedDrafts = relatedDrafts.filter((d) => !(d.feId === feId && d.date === date));
      const { ledgerRows } = computeLedgerFromMemory({ dcms, submissions: projectedSubs, drafts: projectedDrafts });
      if (!settingsDoc?.allowNegativeStock) {
        const neg = ledgerRows.find((r) => r.closingStock < -0.001 && r.feId === feId && r.date >= date);
        if (neg) {
          return sendJson(res, 400, {
            error: `Submission blocked: negative closing stock (${neg.closingStock} kg) detected on ${neg.date} for ${neg.dcmId}.`,
          });
        }
      }

      const summary = summarizeEntries(cleanedEntries);
      candidateSub.summary = summary;
      if (existingSub) {
        candidateSub.originalSnapshot = existingSub.originalSnapshot || {
          version: existingSub.version || 1,
          submittedAt: existingSub.submittedAt,
          submittedBy: existingSub.submittedBy,
          entries: existingSub.entries,
          summary: existingSub.summary,
        };
        candidateSub.history = [
          ...(existingSub.history || []),
          { version: candidateSub.version, action: 'Resubmitted', timestamp: now, actor: currentUser.fullName, reason: existingSub.unlockReason || 'Corrected after Admin unlock', entries: cleanedEntries, summary },
        ];
      } else {
        candidateSub.originalSnapshot = { version: 1, submittedAt: now, submittedBy: currentUser.fullName, entries: cleanedEntries, summary };
        candidateSub.history = [{ version: 1, action: 'Submitted', timestamp: now, actor: currentUser.fullName, reason: 'Initial final daily submission', entries: cleanedEntries, summary }];
      }

      const touchedStreams = collectStreamKeys([...(existingSub?.entries || []), ...cleanedEntries]);
      const targetStreamSet = new Set(touchedStreams);
      const scopedLedger = ledgerRows.filter((r) => targetStreamSet.has(r.streamKey));
      const keptKeys = scopedLedger.map((r) => r.key);

      // Persist submission, remove draft, update touched ledger rows, and write audit ALL IN PARALLEL!
      const [, , , auditLog] = await Promise.all([
        existingSub
          ? DailySubmission.updateOne({ id: existingSub.id }, { $set: candidateSub })
          : DailySubmission.create(candidateSub),
        DailyDraft.deleteOne({ feId, date }),
        (async () => {
          await StockLedger.deleteMany({
            streamKey: { $in: touchedStreams },
            ...(keptKeys.length ? { key: { $nin: keptKeys } } : {}),
          });
          if (scopedLedger.length > 0) {
            await StockLedger.bulkWrite(
              scopedLedger.map((r) => ({ replaceOne: { filter: { key: r.key }, replacement: r, upsert: true } })),
              { ordered: false }
            );
          }
        })(),
        addAudit({
          actor: currentUser,
          action: candidateSub.status === 'Resubmitted' ? 'REPORT_RESUBMITTED' : 'REPORT_SUBMITTED',
          targetType: 'SUBMISSION',
          targetId: candidateSub.id,
          targetLabel: `${feDoc.name} · ${date}`,
          details: `${candidateSub.status} report (v${candidateSub.version}) with ${candidateSub.entries.length} records. RM Inward: ${summary.rmInward} kg, Processing: ${summary.rmProcessing} kg, SFG Dispatch: ${summary.sfgDispatchKg} kg.`,
        }),
      ]);

      return sendJson(res, 200, { ok: true, submission: stripId(candidateSub), auditLog });
    }

    const unlockMatch = /^\/submissions\/([^/]+)\/unlock$/.exec(apiPath);
    if (unlockMatch && method === 'POST') {
      if (!requireAdmin()) return;
      const id = decodeURIComponent(unlockMatch[1]);
      const { reason } = await readJsonBody(req);
      if (!reason || !String(reason).trim()) return sendJson(res, 400, { error: 'Unlock reason is required.' });
      const sub = await DailySubmission.findOne({ id });
      if (!sub) return sendJson(res, 404, { error: 'Submission not found.' });
      if (!sub.locked) return sendJson(res, 409, { error: 'Submission is already unlocked.' });

      const now = new Date().toISOString();
      const cleanReason = String(reason).trim();
      const orig = sub.originalSnapshot || { version: sub.version || 1, submittedAt: sub.submittedAt, submittedBy: sub.submittedBy, entries: sub.entries, summary: sub.summary };
      sub.status = 'Unlocked';
      sub.locked = false;
      sub.unlockedAt = now;
      sub.unlockedBy = currentUser.fullName;
      sub.unlockReason = cleanReason;
      sub.originalSnapshot = orig;
      sub.history = [
        ...(sub.history || []),
        { version: sub.version || 1, action: 'Unlocked by Admin', timestamp: now, actor: currentUser.fullName, reason: cleanReason, entries: sub.entries, summary: sub.summary },
      ];
      sub.markModified('history');
      sub.markModified('originalSnapshot');

      const draftId = uid('DRF');
      const [, draftDoc, auditLog] = await Promise.all([
        sub.save(),
        DailyDraft.findOneAndUpdate(
          { feId: sub.feId, date: sub.date },
          {
            $set: { entries: sub.entries, notes: sub.notes || '', updatedAt: now },
            $setOnInsert: { id: draftId, savedCount: 1 },
          },
          { upsert: true, new: true }
        ).lean(),
        addAudit({ actor: currentUser, action: 'REPORT_UNLOCKED', targetType: 'SUBMISSION', targetId: id, targetLabel: `${sub.feName} · ${sub.date}`, details: `Admin unlocked v${sub.version} report for correction.`, reason: cleanReason }),
      ]);
      await rebuildStreamsLedger(collectStreamKeys(sub.entries));
      return sendJson(res, 200, { ok: true, submission: stripId(sub), draft: stripId(draftDoc), auditLog });
    }

    const correctMatch = /^\/submissions\/([^/]+)\/correct$/.exec(apiPath);
    if (correctMatch && method === 'POST') {
      if (!requireAdmin()) return;
      const id = decodeURIComponent(correctMatch[1]);
      const { entryId, updates = {}, reason } = await readJsonBody(req);
      if (!reason || !String(reason).trim()) return sendJson(res, 400, { error: 'Mandatory audit reason is required.' });
      const sub = await DailySubmission.findOne({ id }).lean();
      if (!sub) return sendJson(res, 404, { error: 'Submission not found.' });
      const oldEntry = (sub.entries || []).find((e) => e.id === entryId);
      if (!oldEntry) return sendJson(res, 404, { error: 'Entry not found inside submission.' });

      const updatedEntry = {
        ...oldEntry,
        inward: roundQty(toNum(updates.inward ?? oldEntry.inward)),
        processing: roundQty(toNum(updates.processing ?? oldEntry.processing)),
        wastage: roundQty(toNum(updates.wastage ?? oldEntry.wastage)),
        sfgDispatchKg: oldEntry.materialType === 'SFG' ? roundQty(toNum(updates.sfgDispatchKg ?? oldEntry.sfgDispatchKg)) : 0,
        sfgDispatchBags: oldEntry.materialType === 'SFG' ? Math.round(toNum(updates.sfgDispatchBags ?? oldEntry.sfgDispatchBags)) : 0,
        remarks: updates.remarks !== undefined ? updates.remarks : oldEntry.remarks,
      };
      const nextEntries = sub.entries.map((e) => (e.id === entryId ? updatedEntry : e));

      // Check downstream negative stock before saving!
      const [dcms, allSubs, allDrafts, settingsDoc] = await Promise.all([
        Dcm.find().lean(),
        DailySubmission.find().lean(),
        DailyDraft.find().lean(),
        Setting.findOne({ key: 'app' }).lean(),
      ]);
      const projectedSubs = allSubs.map((s) => (s.id === id ? { ...s, entries: nextEntries } : s));
      const { ledgerRows } = computeLedgerFromMemory({ dcms, submissions: projectedSubs, drafts: allDrafts });
      if (!settingsDoc?.allowNegativeStock) {
        const neg = ledgerRows.find(
          (r) =>
            r.dcmId === oldEntry.dcmId &&
            r.materialType === oldEntry.materialType &&
            r.commodityId === oldEntry.commodityId &&
            r.date >= sub.date &&
            r.closingStock < -0.001
        );
        if (neg) {
          return sendJson(res, 400, {
            error: `Correction rejected: causes negative closing stock (${neg.closingStock} kg) on ${neg.date}.`,
          });
        }
      }

      const now = new Date().toISOString();
      const nextVersion = (sub.version || 1) + 1;
      await DailySubmission.updateOne(
        { id },
        {
          $set: {
            version: nextVersion,
            entries: nextEntries,
            originalSnapshot: sub.originalSnapshot || { version: sub.version || 1, submittedAt: sub.submittedAt, submittedBy: sub.submittedBy, entries: sub.entries, summary: sub.summary },
            history: [
              ...(sub.history || []),
              { version: nextVersion, action: 'Admin Historical Correction', timestamp: now, actor: currentUser.fullName, reason: String(reason).trim(), entries: nextEntries },
            ],
          },
        }
      );
      await rebuildStreamsLedger([`${oldEntry.dcmId}|${oldEntry.materialType || 'RM'}|${oldEntry.commodityId}`]);
      await addAudit({
        actor: currentUser,
        action: 'HISTORICAL_STOCK_CORRECTION',
        targetType: 'STOCK',
        targetId: entryId,
        targetLabel: `${oldEntry.dcmId} · ${sub.date}`,
        details: `Corrected historical entry (${oldEntry.materialType}) and recalculated subsequent opening balances.`,
        reason: String(reason).trim(),
        before: { inward: oldEntry.inward, processing: oldEntry.processing, wastage: oldEntry.wastage },
        after: { inward: updatedEntry.inward, processing: updatedEntry.processing, wastage: updatedEntry.wastage },
      });
      return sendJson(res, 200, { ok: true });
    }

    // ---------------- SETTINGS / BACKUP / RESET / STATS ----------------
    if (apiPath === '/settings' && method === 'PUT') {
      if (!requireAdmin()) return;
      const body = await readJsonBody(req);
      const updated = await Setting.findOneAndUpdate(
        { key: 'app' },
        {
          $set: {
            appName: body.appName,
            organization: body.organization,
            allowNegativeStock: Boolean(body.allowNegativeStock),
            autoSaveDelayMs: Math.max(250, Math.min(5000, Number(body.autoSaveDelayMs) || 600)),
          },
        },
        { new: true, upsert: true }
      ).lean();
      await addAudit({ actor: currentUser, action: 'SETTINGS_UPDATED', targetType: 'SETTINGS', targetId: 'app', targetLabel: 'Application Settings', details: 'Updated application preferences.' });
      return sendJson(res, 200, { ok: true, settings: stripId(updated) });
    }

    if (apiPath === '/storage-stats' && method === 'GET') {
      if (!requireAdmin()) return;
      const collections = [
        ['users', User],
        ['fcs', Fc],
        ['fes', Fe],
        ['dcms', Dcm],
        ['rm_commodities', RmCommodity],
        ['sfg_commodities', SfgCommodity],
        ['daily_drafts', DailyDraft],
        ['daily_submissions', DailySubmission],
        ['stock_ledger', StockLedger],
        ['audit_logs', AuditLog],
        ['settings', Setting],
      ];
      const stats = await Promise.all(
        collections.map(async ([name, Model]) => {
          const count = await Model.countDocuments();
          return { name, key: name, count };
        })
      );
      return sendJson(res, 200, { ok: true, collections: stats, totalDocs: stats.reduce((a, b) => a + b.count, 0) });
    }

    if (apiPath === '/backup' && method === 'GET') {
      if (!requireAdmin()) return;
      const [users, fcs, fes, dcms, rmCommodities, sfgCommodities, dailyDrafts, dailySubmissions, stockLedger, auditLogs, settingsDoc] = await Promise.all([
        User.find().lean(),
        Fc.find().lean(),
        Fe.find().lean(),
        Dcm.find().lean(),
        RmCommodity.find().lean(),
        SfgCommodity.find().lean(),
        DailyDraft.find().lean(),
        DailySubmission.find().lean(),
        StockLedger.find().lean(),
        AuditLog.find().sort({ timestamp: -1 }).lean(),
        Setting.findOne({ key: 'app' }).lean(),
      ]);
      return sendJson(res, 200, {
        app: 'DCM Operations & Stock Management System',
        database: 'MongoDB Atlas',
        schemaVersion: MONGO_SCHEMA_VERSION,
        exportedAt: new Date().toISOString(),
        data: {
          users: users.map(sanitizeUser),
          fcs: fcs.map(stripId),
          fes: fes.map(stripId),
          dcms: dcms.map(stripId),
          rm_commodities: rmCommodities.map(stripId),
          sfg_commodities: sfgCommodities.map(stripId),
          daily_drafts: dailyDrafts.map(stripId),
          daily_submissions: dailySubmissions.map(stripId),
          stock_ledger: stockLedger.map(stripId),
          audit_logs: auditLogs.map(stripId),
          settings: stripId(settingsDoc),
        },
      });
    }

    if (apiPath === '/backup/restore' && method === 'POST') {
      if (!requireAdmin()) return;
      const { data } = await readJsonBody(req);
      if (!data || !Array.isArray(data.dcms) || !Array.isArray(data.fcs) || !Array.isArray(data.fes)) {
        return sendJson(res, 400, { error: 'Invalid backup payload structure.' });
      }
      await Promise.all([
        Fc.deleteMany({}),
        Fe.deleteMany({}),
        Dcm.deleteMany({}),
        RmCommodity.deleteMany({}),
        SfgCommodity.deleteMany({}),
        DailyDraft.deleteMany({}),
        DailySubmission.deleteMany({}),
      ]);
      if (data.fcs.length) await Fc.insertMany(data.fcs.map((f) => ({ ...f, nameNormalized: normalizeText(f.name) })));
      if (data.fes.length) await Fe.insertMany(data.fes);
      if (data.dcms.length) await Dcm.insertMany(data.dcms.map((d) => ({ ...d, nameNormalized: normalizeText(d.name) })));
      if (data.rm_commodities?.length) await RmCommodity.insertMany(data.rm_commodities.map((c) => ({ ...c, nameNormalized: normalizeText(c.name) })));
      if (data.sfg_commodities?.length) await SfgCommodity.insertMany(data.sfg_commodities.map((c) => ({ ...c, nameNormalized: normalizeText(c.name) })));
      if (data.daily_drafts?.length) await DailyDraft.insertMany(data.daily_drafts);
      if (data.daily_submissions?.length) await DailySubmission.insertMany(data.daily_submissions);
      await rebuildAndPersistLedger();
      await addAudit({ actor: currentUser, action: 'BACKUP_RESTORED', targetType: 'SYSTEM', targetId: 'MONGODB', targetLabel: 'JSON Backup Restore', details: `Restored ${data.dcms.length} DCMs, ${data.fes.length} FEs, and ${data.daily_submissions?.length || 0} submissions.` });
      return sendJson(res, 200, { ok: true });
    }

    if (apiPath === '/reset-seed' && method === 'POST') {
      if (!requireAdmin()) return;
      const result = await seedDatabase({ forceReset: true });
      clearAuthCookie(req, res);
      return sendJson(res, 200, { ok: true, ...result });
    }

    return sendJson(res, 404, { error: `API endpoint not found: ${method} /api${apiPath}` });
  } catch (err) {
    console.error(`[API ERROR] ${method} ${apiPath}:`, err);
    const status = err.statusCode || (err.code === 11000 ? 409 : 500);
    return sendJson(res, status, {
      error: err.code === 11000 ? 'A duplicate record already exists.' : err.message || 'Internal server error.',
      code: err.code || 'INTERNAL_ERROR',
    });
  }
}
