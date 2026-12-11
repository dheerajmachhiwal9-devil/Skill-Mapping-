export type UserRole = 'student' | 'college_admin' | 'recruiter';
export type ProficiencyLevel = 'Beginner' | 'Intermediate' | 'Advanced';
export type SkillCategory =
  | 'Programming Languages'
  | 'Frontend'
  | 'Backend'
  | 'Database'
  | 'AI and Data'
  | 'Tools'
  | 'Cloud and DevOps';

export interface UserRecord {
  id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: UserRole;
  collegeName?: string;
  department?: string;
  graduationYear?: number;
  companyName?: string;
  isDemo?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface StudentProfileRecord {
  id: string;
  userId: string;
  fullName: string;
  email: string;
  phone?: string;
  collegeName: string;
  department: string;
  graduationYear: number;
  targetRoleId?: string;
  targetRoleTitle?: string;
  bio?: string;
  githubUrl?: string;
  linkedinUrl?: string;
  portfolioUrl?: string;
  shareProfileWithRecruiters: boolean;
  shareResumeWithRecruiters: boolean;
  savedOpportunityIds: string[];
  createdAt: string;
  updatedAt: string;
}

export interface ExtractedProject {
  title: string;
  description: string;
  technologies: string[];
}

export interface ResumeRecord {
  id: string;
  userId: string;
  fileName: string;
  fileSizeBytes: number;
  mimeType: string;
  storagePath: string;
  extractedText: string;
  pageCount: number;
  analysisMethod: 'gemini-ai' | 'rule-based-fallback' | 'scanned-pdf-unreadable';
  fallbackReason?: string;
  summary: string;
  extractedInfo: {
    name?: string;
    email?: string;
    phone?: string;
    links: string[];
    education: string[];
    experience: string[];
    projects: ExtractedProject[];
  };
  detectedSkills: Array<{
    name: string;
    category: SkillCategory;
    evidence: string;
  }>;
  improvementSuggestions: string[];
  missingProfileInfo: string[];
  createdAt: string;
  updatedAt: string;
}

export interface SkillRecord {
  id: string;
  userId: string;
  name: string;
  normalizedName: string;
  category: SkillCategory;
  proficiency: ProficiencyLevel;
  proficiencyExplicitlySet: boolean;
  source: 'resume' | 'manual';
  evidence: string;
  resumeId?: string;
  createdAt: string;
  updatedAt: string;
}

export interface RoleSkillRequirement {
  name: string;
  category: SkillCategory;
  weight: number; // 1 to 5 importance weight
  importance: 'Critical' | 'High' | 'Medium';
}

export interface IndustryRoleRecord {
  id: string;
  title: string;
  slug: string;
  description: string;
  experienceLevel: 'Entry / Intern' | 'Junior (0-2 yrs)' | 'Mid-Level (2-4 yrs)';
  requiredSkills: RoleSkillRequirement[];
  preferredSkills: string[];
  learningRecommendations: string[];
  isCustom?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface SkillGapAnalysisRecord {
  id: string;
  userId: string;
  roleId: string;
  roleTitle: string;
  unweightedMatchPercent: number;
  weightedMatchPercent: number;
  proficiencyAdjustedPercent: number;
  matchedSkills: Array<{
    name: string;
    category: SkillCategory;
    proficiency: ProficiencyLevel;
    weight: number;
    importance: 'Critical' | 'High' | 'Medium';
  }>;
  missingSkills: Array<{
    name: string;
    category: SkillCategory;
    weight: number;
    importance: 'Critical' | 'High' | 'Medium';
    priorityRank: number;
  }>;
  matchedPreferredSkills: string[];
  formulaExplanation: string;
  readinessDisclaimer: string;
  recommendedNextSteps: string[];
  createdAt: string;
}

export interface RoadmapStep {
  id: string;
  order: number;
  skillName: string;
  title: string;
  level: ProficiencyLevel;
  priority: 'Critical' | 'High' | 'Medium';
  estimatedHours: number;
  weeklyTarget: string;
  description: string;
  resourceTitle: string;
  resourceUrl: string;
  completed: boolean;
  completedAt?: string;
}

export interface LearningRoadmapRecord {
  id: string;
  userId: string;
  roleId: string;
  roleTitle: string;
  totalEstimatedHours: number;
  durationDisclaimer: string;
  steps: RoadmapStep[];
  progressPercent: number;
  createdAt: string;
  updatedAt: string;
}

export interface OpportunityRecord {
  id: string;
  title: string;
  company: string;
  location: string;
  workMode: 'Remote' | 'Hybrid' | 'On-site';
  type: 'Internship' | 'Full-Time';
  experienceLevel: string;
  compensationRange: string;
  description: string;
  requiredSkills: string[];
  preferredSkills: string[];
  applicationUrl?: string;
  recruiterId?: string;
  isSampleData: boolean;
  sourceLabel: string;
  status: 'Active' | 'Closed';
  createdAt: string;
  updatedAt: string;
}

export interface ApplicationRecord {
  id: string;
  userId: string;
  opportunityId: string;
  opportunityTitle: string;
  company: string;
  applicantName: string;
  applicantEmail: string;
  matchPercentAtApply: number;
  coverNote?: string;
  status: 'Applied' | 'Under Review' | 'Shortlisted' | 'Interview' | 'Rejected' | 'Withdrawn';
  createdAt: string;
  updatedAt: string;
}

export interface NotificationRecord {
  id: string;
  userId: string;
  title: string;
  message: string;
  category: 'resume' | 'skill_gap' | 'roadmap' | 'application' | 'system';
  read: boolean;
  createdAt: string;
}

export interface RecruiterProfileRecord {
  id: string;
  userId: string;
  companyName: string;
  designation: string;
  industry: string;
  website?: string;
  location: string;
  aboutCompany?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CollegeRecord {
  id: string;
  name: string;
  code: string;
  city: string;
  departments: string[];
  createdAt: string;
}

export interface ContactMessageRecord {
  id: string;
  name: string;
  email: string;
  organization?: string;
  subject: string;
  message: string;
  createdAt: string;
}
