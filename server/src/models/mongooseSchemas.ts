import mongoose, { Schema } from 'mongoose';

const UserSchema = new Schema(
  {
    fullName: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true, index: true },
    passwordHash: { type: String, required: true },
    role: { type: String, enum: ['student', 'college_admin', 'recruiter'], default: 'student', index: true },
    collegeName: { type: String, trim: true },
    department: { type: String, trim: true },
    graduationYear: { type: Number },
    companyName: { type: String, trim: true },
    isDemo: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const StudentProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    fullName: { type: String, required: true },
    email: { type: String, required: true, lowercase: true },
    phone: { type: String },
    collegeName: { type: String, required: true, index: true },
    department: { type: String, required: true, index: true },
    graduationYear: { type: Number, required: true },
    targetRoleId: { type: String },
    targetRoleTitle: { type: String },
    bio: { type: String, maxlength: 1000 },
    githubUrl: { type: String },
    linkedinUrl: { type: String },
    portfolioUrl: { type: String },
    shareProfileWithRecruiters: { type: Boolean, default: false },
    shareResumeWithRecruiters: { type: Boolean, default: false },
    savedOpportunityIds: [{ type: String }],
  },
  { timestamps: true }
);

const ResumeSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    fileName: { type: String, required: true },
    fileSizeBytes: { type: Number, required: true, max: 5 * 1024 * 1024 },
    mimeType: { type: String, required: true },
    storagePath: { type: String, required: true },
    extractedText: { type: String, default: '' },
    pageCount: { type: Number, default: 1 },
    analysisMethod: {
      type: String,
      enum: ['gemini-ai', 'rule-based-fallback', 'scanned-pdf-unreadable'],
      required: true,
    },
    fallbackReason: { type: String },
    summary: { type: String, default: '' },
    extractedInfo: { type: Schema.Types.Mixed, default: {} },
    detectedSkills: { type: [Schema.Types.Mixed], default: [] },
    improvementSuggestions: { type: [String], default: [] },
    missingProfileInfo: { type: [String], default: [] },
  },
  { timestamps: true }
);

const SkillSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    name: { type: String, required: true, trim: true },
    normalizedName: { type: String, required: true, lowercase: true, trim: true },
    category: {
      type: String,
      enum: ['Programming Languages', 'Frontend', 'Backend', 'Database', 'AI and Data', 'Tools', 'Cloud and DevOps'],
      required: true,
    },
    proficiency: { type: String, enum: ['Beginner', 'Intermediate', 'Advanced'], default: 'Beginner' },
    proficiencyExplicitlySet: { type: Boolean, default: false },
    source: { type: String, enum: ['resume', 'manual'], default: 'manual' },
    evidence: { type: String, default: '' },
    resumeId: { type: String },
  },
  { timestamps: true }
);
SkillSchema.index({ userId: 1, normalizedName: 1 }, { unique: true });

const IndustryRoleSchema = new Schema(
  {
    title: { type: String, required: true, unique: true, trim: true },
    slug: { type: String, required: true, unique: true, lowercase: true },
    description: { type: String, required: true },
    experienceLevel: { type: String, required: true },
    requiredSkills: { type: [Schema.Types.Mixed], default: [] },
    preferredSkills: { type: [String], default: [] },
    learningRecommendations: { type: [String], default: [] },
    isCustom: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const SkillGapAnalysisSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    roleId: { type: String, required: true },
    roleTitle: { type: String, required: true },
    unweightedMatchPercent: { type: Number, required: true },
    weightedMatchPercent: { type: Number, required: true },
    proficiencyAdjustedPercent: { type: Number, required: true },
    matchedSkills: { type: [Schema.Types.Mixed], default: [] },
    missingSkills: { type: [Schema.Types.Mixed], default: [] },
    matchedPreferredSkills: { type: [String], default: [] },
    formulaExplanation: { type: String, required: true },
    readinessDisclaimer: { type: String, required: true },
    recommendedNextSteps: { type: [String], default: [] },
  },
  { timestamps: true }
);

const LearningRoadmapSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    roleId: { type: String, required: true },
    roleTitle: { type: String, required: true },
    totalEstimatedHours: { type: Number, default: 0 },
    durationDisclaimer: { type: String, required: true },
    steps: { type: [Schema.Types.Mixed], default: [] },
    progressPercent: { type: Number, default: 0 },
  },
  { timestamps: true }
);
LearningRoadmapSchema.index({ userId: 1, roleId: 1 }, { unique: true });

const OpportunitySchema = new Schema(
  {
    title: { type: String, required: true, trim: true },
    company: { type: String, required: true, trim: true },
    location: { type: String, required: true },
    workMode: { type: String, enum: ['Remote', 'Hybrid', 'On-site'], default: 'Hybrid' },
    type: { type: String, enum: ['Internship', 'Full-Time'], default: 'Internship' },
    experienceLevel: { type: String, required: true },
    compensationRange: { type: String, default: 'Competitive' },
    description: { type: String, required: true },
    requiredSkills: { type: [String], default: [] },
    preferredSkills: { type: [String], default: [] },
    applicationUrl: { type: String },
    recruiterId: { type: String, index: true },
    isSampleData: { type: Boolean, default: false },
    sourceLabel: { type: String, default: 'Recruiter Listing' },
    status: { type: String, enum: ['Active', 'Closed'], default: 'Active' },
  },
  { timestamps: true }
);

const ApplicationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    opportunityId: { type: String, required: true, index: true },
    opportunityTitle: { type: String, required: true },
    company: { type: String, required: true },
    applicantName: { type: String, required: true },
    applicantEmail: { type: String, required: true },
    matchPercentAtApply: { type: Number, required: true },
    coverNote: { type: String },
    status: {
      type: String,
      enum: ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Rejected', 'Withdrawn'],
      default: 'Applied',
    },
  },
  { timestamps: true }
);
ApplicationSchema.index({ userId: 1, opportunityId: 1 }, { unique: true });

const NotificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    title: { type: String, required: true },
    message: { type: String, required: true },
    category: { type: String, enum: ['resume', 'skill_gap', 'roadmap', 'application', 'system'], default: 'system' },
    read: { type: Boolean, default: false },
  },
  { timestamps: true }
);

const RecruiterProfileSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, unique: true, index: true },
    companyName: { type: String, required: true },
    designation: { type: String, default: 'Talent Acquisition Lead' },
    industry: { type: String, default: 'Software & Technology' },
    website: { type: String },
    location: { type: String, default: 'Bengaluru, India' },
    aboutCompany: { type: String },
  },
  { timestamps: true }
);

const CollegeSchema = new Schema(
  {
    name: { type: String, required: true, unique: true },
    code: { type: String, required: true, unique: true },
    city: { type: String, required: true },
    departments: { type: [String], default: [] },
  },
  { timestamps: true }
);

export const MongooseModels = {
  User: mongoose.models.User || mongoose.model('User', UserSchema),
  StudentProfile: mongoose.models.StudentProfile || mongoose.model('StudentProfile', StudentProfileSchema),
  Resume: mongoose.models.Resume || mongoose.model('Resume', ResumeSchema),
  Skill: mongoose.models.Skill || mongoose.model('Skill', SkillSchema),
  IndustryRole: mongoose.models.IndustryRole || mongoose.model('IndustryRole', IndustryRoleSchema),
  SkillGapAnalysis: mongoose.models.SkillGapAnalysis || mongoose.model('SkillGapAnalysis', SkillGapAnalysisSchema),
  LearningRoadmap: mongoose.models.LearningRoadmap || mongoose.model('LearningRoadmap', LearningRoadmapSchema),
  Opportunity: mongoose.models.Opportunity || mongoose.model('Opportunity', OpportunitySchema),
  Application: mongoose.models.Application || mongoose.model('Application', ApplicationSchema),
  Notification: mongoose.models.Notification || mongoose.model('Notification', NotificationSchema),
  RecruiterProfile: mongoose.models.RecruiterProfile || mongoose.model('RecruiterProfile', RecruiterProfileSchema),
  College: mongoose.models.College || mongoose.model('College', CollegeSchema),
};
