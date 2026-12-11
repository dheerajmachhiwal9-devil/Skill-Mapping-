import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import mongoose from 'mongoose';
import { MongooseModels } from '../models/mongooseSchemas.ts';
import {
  INITIAL_COLLEGES,
  INITIAL_INDUSTRY_ROLES,
  INITIAL_SAMPLE_OPPORTUNITIES,
} from '../utils/skillCatalog.ts';
import type {
  ApplicationRecord,
  CollegeRecord,
  ContactMessageRecord,
  IndustryRoleRecord,
  LearningRoadmapRecord,
  NotificationRecord,
  OpportunityRecord,
  RecruiterProfileRecord,
  ResumeRecord,
  SkillGapAnalysisRecord,
  SkillRecord,
  StudentProfileRecord,
  UserRecord,
} from '../types/domain.ts';

interface LocalDatabaseSnapshot {
  users: UserRecord[];
  studentProfiles: StudentProfileRecord[];
  resumes: ResumeRecord[];
  skills: SkillRecord[];
  industryRoles: IndustryRoleRecord[];
  skillGapAnalyses: SkillGapAnalysisRecord[];
  learningRoadmaps: LearningRoadmapRecord[];
  opportunities: OpportunityRecord[];
  applications: ApplicationRecord[];
  notifications: NotificationRecord[];
  recruiterProfiles: RecruiterProfileRecord[];
  colleges: CollegeRecord[];
  contactMessages: ContactMessageRecord[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'skillmap-db.json');

let mongoConnected = false;

const emptySnapshot = (): LocalDatabaseSnapshot => ({
  users: [],
  studentProfiles: [],
  resumes: [],
  skills: [],
  industryRoles: [],
  skillGapAnalyses: [],
  learningRoadmaps: [],
  opportunities: [],
  applications: [],
  notifications: [],
  recruiterProfiles: [],
  colleges: [],
  contactMessages: [],
});

let store: LocalDatabaseSnapshot = emptySnapshot();

function ensureDataDir() {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
}

function loadLocalStore() {
  ensureDataDir();
  if (fs.existsSync(DB_FILE)) {
    try {
      const raw = fs.readFileSync(DB_FILE, 'utf8');
      const parsed = JSON.parse(raw) as Partial<LocalDatabaseSnapshot>;
      store = { ...emptySnapshot(), ...parsed };
    } catch {
      store = emptySnapshot();
    }
  } else {
    store = emptySnapshot();
  }
}

function saveLocalStore() {
  if (mongoConnected) return;
  ensureDataDir();
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf8');
  fs.renameSync(tmpFile, DB_FILE);
}

export function generateId(): string {
  return mongoConnected ? new mongoose.Types.ObjectId().toString() : crypto.randomUUID();
}

function serializeDoc<T extends Record<string, any>>(doc: any): T {
  if (!doc) return doc;
  const obj = typeof doc.toObject === 'function' ? doc.toObject() : { ...doc };
  if (obj._id) {
    obj.id = obj._id.toString();
    delete obj._id;
  }
  delete obj.__v;
  for (const key of Object.keys(obj)) {
    if (obj[key] instanceof mongoose.Types.ObjectId) {
      obj[key] = obj[key].toString();
    } else if (obj[key] instanceof Date) {
      obj[key] = obj[key].toISOString();
    }
  }
  return obj as T;
}

export async function initializeDatabase(): Promise<{ mode: 'mongodb' | 'local-store' }> {
  const mongoUri = process.env.MONGODB_URI?.trim();
  if (mongoUri) {
    try {
      await mongoose.connect(mongoUri, { serverSelectionTimeoutMS: 5000 });
      mongoConnected = true;
      await seedInitialCatalog();
      return { mode: 'mongodb' };
    } catch (err) {
      console.warn('MongoDB connection failed, falling back to local persistent store:', (err as Error).message);
      mongoConnected = false;
    }
  }

  loadLocalStore();
  await seedInitialCatalog();
  saveLocalStore();
  return { mode: 'local-store' };
}

export function isMongoMode(): boolean {
  return mongoConnected;
}

async function seedInitialCatalog() {
  const now = new Date().toISOString();
  if (mongoConnected) {
    const roleCount = await MongooseModels.IndustryRole.countDocuments();
    if (roleCount === 0) {
      await MongooseModels.IndustryRole.insertMany(INITIAL_INDUSTRY_ROLES);
    }
    const collegeCount = await MongooseModels.College.countDocuments();
    if (collegeCount === 0) {
      await MongooseModels.College.insertMany(INITIAL_COLLEGES);
    }
    const oppCount = await MongooseModels.Opportunity.countDocuments();
    if (oppCount === 0) {
      await MongooseModels.Opportunity.insertMany(INITIAL_SAMPLE_OPPORTUNITIES);
    }
    return;
  }

  if (store.industryRoles.length === 0) {
    store.industryRoles = INITIAL_INDUSTRY_ROLES.map((r) => ({
      ...r,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    }));
  }

  if (store.colleges.length === 0) {
    store.colleges = INITIAL_COLLEGES.map((c) => ({
      ...c,
      id: generateId(),
      createdAt: now,
    }));
  }

  if (store.opportunities.length === 0) {
    store.opportunities = INITIAL_SAMPLE_OPPORTUNITIES.map((o) => ({
      ...o,
      id: generateId(),
      createdAt: now,
      updatedAt: now,
    }));
  }
}

function createRepo<T extends { id: string }>(
  collectionKey: keyof LocalDatabaseSnapshot,
  mongooseModel?: mongoose.Model<any>
) {
  return {
    async findAll(filter: Partial<Record<keyof T, any>> = {}): Promise<T[]> {
      if (mongoConnected && mongooseModel) {
        const docs = await mongooseModel.find(filter as any).lean();
        return docs.map((d) => serializeDoc<T>(d));
      }
      const list = store[collectionKey] as unknown as T[];
      return list.filter((item) =>
        Object.entries(filter).every(([k, v]) => (item as any)[k] === v)
      );
    },

    async findOne(filter: Partial<Record<keyof T, any>>): Promise<T | null> {
      if (mongoConnected && mongooseModel) {
        const doc = await mongooseModel.findOne(filter as any).lean();
        return doc ? serializeDoc<T>(doc) : null;
      }
      const list = store[collectionKey] as unknown as T[];
      const match = list.find((item) =>
        Object.entries(filter).every(([k, v]) => (item as any)[k] === v)
      );
      return match ? { ...match } : null;
    },

    async findById(id: string): Promise<T | null> {
      if (mongoConnected && mongooseModel) {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        const doc = await mongooseModel.findById(id).lean();
        return doc ? serializeDoc<T>(doc) : null;
      }
      const list = store[collectionKey] as unknown as T[];
      const match = list.find((item) => item.id === id);
      return match ? { ...match } : null;
    },

    async create(data: Omit<T, 'id' | 'createdAt' | 'updatedAt'> & Record<string, any>): Promise<T> {
      const now = new Date().toISOString();
      if (mongoConnected && mongooseModel) {
        const created = await mongooseModel.create(data);
        return serializeDoc<T>(created);
      }
      const record = {
        ...data,
        id: generateId(),
        createdAt: now,
        updatedAt: now,
      } as unknown as T;
      (store[collectionKey] as unknown as T[]).push(record);
      saveLocalStore();
      return { ...record };
    },

    async updateById(id: string, patch: Partial<T>): Promise<T | null> {
      const now = new Date().toISOString();
      if (mongoConnected && mongooseModel) {
        if (!mongoose.Types.ObjectId.isValid(id)) return null;
        const updated = await mongooseModel
          .findByIdAndUpdate(id, { ...patch, updatedAt: now }, { new: true })
          .lean();
        return updated ? serializeDoc<T>(updated) : null;
      }
      const list = store[collectionKey] as unknown as T[];
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) return null;
      list[idx] = { ...list[idx], ...patch, updatedAt: now };
      saveLocalStore();
      return { ...list[idx] };
    },

    async deleteById(id: string): Promise<boolean> {
      if (mongoConnected && mongooseModel) {
        if (!mongoose.Types.ObjectId.isValid(id)) return false;
        const res = await mongooseModel.findByIdAndDelete(id);
        return Boolean(res);
      }
      const list = store[collectionKey] as unknown as T[];
      const idx = list.findIndex((item) => item.id === id);
      if (idx === -1) return false;
      list.splice(idx, 1);
      saveLocalStore();
      return true;
    },

    async count(filter: Partial<Record<keyof T, any>> = {}): Promise<number> {
      if (mongoConnected && mongooseModel) {
        return mongooseModel.countDocuments(filter as any);
      }
      const list = await this.findAll(filter);
      return list.length;
    },
  };
}

export const db = {
  users: createRepo<UserRecord>('users', MongooseModels.User),
  studentProfiles: createRepo<StudentProfileRecord>('studentProfiles', MongooseModels.StudentProfile),
  resumes: createRepo<ResumeRecord>('resumes', MongooseModels.Resume),
  skills: createRepo<SkillRecord>('skills', MongooseModels.Skill),
  industryRoles: createRepo<IndustryRoleRecord>('industryRoles', MongooseModels.IndustryRole),
  skillGapAnalyses: createRepo<SkillGapAnalysisRecord>('skillGapAnalyses', MongooseModels.SkillGapAnalysis),
  learningRoadmaps: createRepo<LearningRoadmapRecord>('learningRoadmaps', MongooseModels.LearningRoadmap),
  opportunities: createRepo<OpportunityRecord>('opportunities', MongooseModels.Opportunity),
  applications: createRepo<ApplicationRecord>('applications', MongooseModels.Application),
  notifications: createRepo<NotificationRecord>('notifications', MongooseModels.Notification),
  recruiterProfiles: createRepo<RecruiterProfileRecord>('recruiterProfiles', MongooseModels.RecruiterProfile),
  colleges: createRepo<CollegeRecord>('colleges', MongooseModels.College),
  contactMessages: createRepo<ContactMessageRecord>('contactMessages'),
};
