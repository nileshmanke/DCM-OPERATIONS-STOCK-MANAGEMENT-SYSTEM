import mongoose from 'mongoose';

const opts = { versionKey: false, minimize: false };

const UserSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    username: { type: String, required: true, unique: true, lowercase: true, trim: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['admin', 'fe'], required: true },
    fullName: { type: String, required: true, trim: true },
    feId: { type: String, default: null },
    email: { type: String, default: '' },
    phone: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  opts
);

const FcSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    nameNormalized: { type: String, required: true, unique: true },
    cluster: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  opts
);

const FeSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    userId: { type: String, required: true, index: true },
    name: { type: String, required: true, trim: true },
    username: { type: String, required: true, lowercase: true, trim: true },
    fcId: { type: String, default: '' },
    phone: { type: String, default: '' },
    email: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  opts
);

const DcmSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    nameNormalized: { type: String, required: true, unique: true },
    projectName: { type: String, default: 'Demo DCM Network' },
    cluster: { type: String, default: '' },
    subCluster: { type: String, default: '' },
    village: { type: String, default: '' },
    fcId: { type: String, required: true, index: true },
    feId: { type: String, required: true, index: true },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    initialOpeningBalances: { type: mongoose.Schema.Types.Mixed, default: () => ({ RM001: 0 }) },
    initialSfgOpeningBalances: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  opts
);

const RmCommoditySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    nameNormalized: { type: String, required: true, unique: true },
    unit: { type: String, default: 'kg' },
    description: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    isDefault: { type: Boolean, default: false },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  opts
);

const SfgCommoditySchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true, index: true },
    name: { type: String, required: true, trim: true },
    nameNormalized: { type: String, required: true, unique: true },
    unit: { type: String, default: 'kg' },
    avgBagWeightKg: { type: Number, default: 10 },
    description: { type: String, default: '' },
    status: { type: String, enum: ['Active', 'Inactive'], default: 'Active' },
    isDefault: { type: Boolean, default: false },
    createdAt: { type: String, default: () => new Date().toISOString() },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  opts
);

const DailyDraftSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    feId: { type: String, required: true, index: true },
    date: { type: String, required: true, index: true },
    entries: { type: Array, default: [] },
    notes: { type: String, default: '' },
    savedCount: { type: Number, default: 1 },
    updatedAt: { type: String, default: () => new Date().toISOString() },
  },
  opts
);
DailyDraftSchema.index({ feId: 1, date: 1 }, { unique: true });

const DailySubmissionSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    feId: { type: String, required: true, index: true },
    feName: { type: String, required: true },
    date: { type: String, required: true, index: true },
    status: {
      type: String,
      enum: ['Submitted', 'Unlocked', 'Resubmitted'],
      default: 'Submitted',
    },
    locked: { type: Boolean, default: true },
    version: { type: Number, default: 1 },
    submittedAt: { type: String, default: () => new Date().toISOString() },
    submittedBy: { type: String, default: '' },
    unlockedAt: { type: String, default: null },
    unlockedBy: { type: String, default: null },
    unlockReason: { type: String, default: null },
    notes: { type: String, default: '' },
    isSeededHistorical: { type: Boolean, default: false },
    entries: { type: Array, default: [] },
    summary: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
    originalSnapshot: { type: mongoose.Schema.Types.Mixed, default: null },
    history: { type: Array, default: [] },
  },
  opts
);
DailySubmissionSchema.index({ feId: 1, date: 1 }, { unique: true });

const StockLedgerSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true },
    streamKey: { type: String, required: true, index: true },
    dcmId: { type: String, required: true, index: true },
    feId: { type: String, default: '', index: true },
    fcId: { type: String, default: '', index: true },
    materialType: { type: String, enum: ['RM', 'SFG'], required: true },
    commodityId: { type: String, required: true },
    date: { type: String, required: true, index: true },
    openingStock: { type: Number, default: 0 },
    inward: { type: Number, default: 0 },
    processing: { type: Number, default: 0 },
    wastage: { type: Number, default: 0 },
    closingStock: { type: Number, default: 0 },
    sfgDispatchKg: { type: Number, default: 0 },
    sfgDispatchBags: { type: Number, default: 0 },
    sourceStatus: { type: String, default: 'Submitted' },
    txCount: { type: Number, default: 1 },
  },
  opts
);

const AuditLogSchema = new mongoose.Schema(
  {
    id: { type: String, required: true, unique: true },
    timestamp: { type: String, default: () => new Date().toISOString(), index: true },
    actorId: { type: String, default: 'SYSTEM' },
    actorName: { type: String, default: 'System' },
    actorRole: { type: String, default: 'admin' },
    action: { type: String, required: true },
    targetType: { type: String, default: '' },
    targetId: { type: String, default: '' },
    targetLabel: { type: String, default: '' },
    details: { type: String, default: '' },
    reason: { type: String, default: '' },
    before: { type: mongoose.Schema.Types.Mixed, default: null },
    after: { type: mongoose.Schema.Types.Mixed, default: null },
  },
  opts
);

const SettingSchema = new mongoose.Schema(
  {
    key: { type: String, required: true, unique: true, default: 'app' },
    schemaVersion: { type: String, default: '3.0.0-mongo' },
    appName: { type: String, default: 'S4S DCM Operations & Stock Management' },
    organization: { type: String, default: 'Demo DCM Network' },
    weightUnit: { type: String, default: 'kg' },
    allowNegativeStock: { type: Boolean, default: false },
    autoSaveEnabled: { type: Boolean, default: true },
    autoSaveDelayMs: { type: Number, default: 600 },
    seedMeta: { type: mongoose.Schema.Types.Mixed, default: () => ({}) },
  },
  opts
);

export const User = mongoose.models.User || mongoose.model('User', UserSchema, 'users');
export const Fc = mongoose.models.Fc || mongoose.model('Fc', FcSchema, 'fcs');
export const Fe = mongoose.models.Fe || mongoose.model('Fe', FeSchema, 'fes');
export const Dcm = mongoose.models.Dcm || mongoose.model('Dcm', DcmSchema, 'dcms');
export const RmCommodity =
  mongoose.models.RmCommodity || mongoose.model('RmCommodity', RmCommoditySchema, 'rm_commodities');
export const SfgCommodity =
  mongoose.models.SfgCommodity ||
  mongoose.model('SfgCommodity', SfgCommoditySchema, 'sfg_commodities');
export const DailyDraft =
  mongoose.models.DailyDraft || mongoose.model('DailyDraft', DailyDraftSchema, 'daily_drafts');
export const DailySubmission =
  mongoose.models.DailySubmission ||
  mongoose.model('DailySubmission', DailySubmissionSchema, 'daily_submissions');
export const StockLedger =
  mongoose.models.StockLedger || mongoose.model('StockLedger', StockLedgerSchema, 'stock_ledger');
export const AuditLog =
  mongoose.models.AuditLog || mongoose.model('AuditLog', AuditLogSchema, 'audit_logs');
export const Setting =
  mongoose.models.Setting || mongoose.model('Setting', SettingSchema, 'settings');
