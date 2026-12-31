import bcrypt from 'bcryptjs';
import { DEMO_USERS } from '../../src/data/demoUsers.js';
import {
  INITIAL_RM_COMMODITIES,
  INITIAL_SFG_COMMODITIES,
} from '../../src/data/initialCommodityData.js';
import {
  DCM_SOURCE_META,
  INITIAL_DCMS,
  INITIAL_FCS,
  INITIAL_FES,
} from '../../src/data/initialDcmData.js';
import { isSeedVerified, markSeedVerified } from './db.js';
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
} from './models.js';

export const MONGO_SCHEMA_VERSION = '3.0.0-mongo';

export function normalizeText(str) {
  return String(str || '').trim().toLowerCase().replace(/\s+/g, ' ');
}

export async function seedDatabase({ forceReset = false } = {}) {
  if (!forceReset) {
    // Skip redundant MongoDB countDocuments() roundtrip on every warm API request!
    if (isSeedVerified()) {
      return { seeded: false, cached: true };
    }
    const existingUsers = await User.exists({});
    if (existingUsers) {
      markSeedVerified(true);
      return { seeded: false };
    }
  } else {
    markSeedVerified(false);
  }

  if (forceReset) {
    await Promise.all([
      User.deleteMany({}),
      Fc.deleteMany({}),
      Fe.deleteMany({}),
      Dcm.deleteMany({}),
      RmCommodity.deleteMany({}),
      SfgCommodity.deleteMany({}),
      DailyDraft.deleteMany({}),
      DailySubmission.deleteMany({}),
      StockLedger.deleteMany({}),
      AuditLog.deleteMany({}),
      Setting.deleteMany({}),
    ]);
  }

  const now = new Date().toISOString();
  const userDocs = await Promise.all(
    DEMO_USERS.map(async (u) => ({
      id: u.id,
      username: u.username.toLowerCase(),
      passwordHash: await bcrypt.hash(u.password, 10),
      role: u.role,
      fullName: u.fullName,
      feId: u.feId || null,
      email: u.email || '',
      phone: u.phone || '',
      status: u.status || 'Active',
      createdAt: u.createdAt || now,
      updatedAt: now,
    }))
  );

  const fcDocs = INITIAL_FCS.map((f) => ({
    ...f,
    nameNormalized: normalizeText(f.name),
    updatedAt: now,
  }));

  const feDocs = INITIAL_FES.map((f) => ({
    ...f,
    username: f.username.toLowerCase(),
    updatedAt: now,
  }));

  const dcmDocs = INITIAL_DCMS.map((d) => ({
    ...d,
    nameNormalized: normalizeText(d.name),
    initialOpeningBalances: d.initialOpeningBalances || { RM001: 0 },
    initialSfgOpeningBalances: d.initialSfgOpeningBalances || {},
    updatedAt: now,
  }));

  const rmDocs = INITIAL_RM_COMMODITIES.map((c) => ({
    ...c,
    nameNormalized: normalizeText(c.name),
    updatedAt: now,
  }));

  const sfgDocs = INITIAL_SFG_COMMODITIES.map((c) => ({
    ...c,
    nameNormalized: normalizeText(c.name),
    updatedAt: now,
  }));

  await Promise.all([
    User.insertMany(userDocs),
    Fc.insertMany(fcDocs),
    Fe.insertMany(feDocs),
    Dcm.insertMany(dcmDocs),
    RmCommodity.insertMany(rmDocs),
    SfgCommodity.insertMany(sfgDocs),
    Setting.create({
      key: 'app',
      schemaVersion: MONGO_SCHEMA_VERSION,
      appName: 'S4S DCM Operations & Stock Management',
      organization: 'Demo DCM Network',
      weightUnit: 'kg',
      allowNegativeStock: false,
      autoSaveEnabled: true,
      autoSaveDelayMs: 600,
      seedMeta: { seededAt: now, ...DCM_SOURCE_META },
    }),
    AuditLog.create({
      id: 'AUD-SEED-MONGO-001',
      timestamp: now,
      actorId: 'SYSTEM',
      actorName: 'System Bootstrap',
      actorRole: 'admin',
      action: 'MONGODB_ATLAS_SEEDED',
      targetType: 'MASTER_DATA',
      targetId: 'dummy-fresh-100',
      targetLabel: 'Fresh 100 Unique Dummy DCMs',
      details: `Initialized MongoDB Atlas with ${dcmDocs.length} unique dummy DCMs (all assigned to fe1), ${fcDocs.length} demo FCs, ${feDocs.length} demo FEs, and zero pre-filled daily entries.`,
      reason: forceReset ? 'Admin reset to fresh seed' : 'First-run Atlas initialization',
    }),
  ]);

  markSeedVerified(true);
  return { seeded: true, dcmCount: dcmDocs.length };
}
