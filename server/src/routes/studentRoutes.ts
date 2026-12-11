import fs from 'fs';
import path from 'path';
import { Router } from 'express';
import multer from 'multer';
import { db } from '../config/db.ts';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth.ts';
import { analyzePdfResume, isValidPdfBuffer } from '../services/resumeAnalyzer.ts';
import { SKILL_CATALOG, normalizeSkillName } from '../utils/skillCatalog.ts';
import type { ProficiencyLevel, SkillCategory } from '../types/domain.ts';

const router = Router();
const UPLOADS_DIR = path.resolve(process.cwd(), 'uploads');
if (!fs.existsSync(UPLOADS_DIR)) {
  fs.mkdirSync(UPLOADS_DIR, { recursive: true });
}

const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 5 * 1024 * 1024, // Strict 5 MB limit
    files: 1,
  },
  fileFilter: (_req, file, cb) => {
    const isPdfMime = file.mimetype === 'application/pdf';
    const isPdfExt = file.originalname.toLowerCase().endsWith('.pdf');
    if (!isPdfMime && !isPdfExt) {
      cb(new Error('Unsupported file type. Only PDF resumes up to 5 MB are accepted.'));
      return;
    }
    cb(null, true);
  },
});

// Student Profile Endpoints
router.get('/students/profile', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    let profile = await db.studentProfiles.findOne({ userId: req.user!.sub });
    if (!profile) {
      const user = await db.users.findById(req.user!.sub);
      profile = await db.studentProfiles.create({
        userId: req.user!.sub,
        fullName: user?.fullName || req.user!.fullName,
        email: user?.email || req.user!.email,
        collegeName: user?.collegeName || 'National Institute of Technology',
        department: user?.department || 'Computer Science & Engineering',
        graduationYear: user?.graduationYear || new Date().getFullYear() + 1,
        shareProfileWithRecruiters: false,
        shareResumeWithRecruiters: false,
        savedOpportunityIds: [],
      });
    }
    res.json({ success: true, data: profile });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.put('/students/profile', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const profile = await db.studentProfiles.findOne({ userId: req.user!.sub });
    if (!profile) {
      res.status(404).json({ success: false, message: 'Student profile not found.' });
      return;
    }

    const {
      fullName,
      phone,
      collegeName,
      department,
      graduationYear,
      targetRoleId,
      bio,
      githubUrl,
      linkedinUrl,
      portfolioUrl,
      shareProfileWithRecruiters,
      shareResumeWithRecruiters,
    } = req.body || {};

    let targetRoleTitle = profile.targetRoleTitle;
    if (targetRoleId) {
      const role = await db.industryRoles.findById(String(targetRoleId));
      if (role) {
        targetRoleTitle = role.title;
      }
    }

    const safeUrl = (val: unknown): string | undefined => {
      if (typeof val !== 'string' || !val.trim()) return undefined;
      const trimmed = val.trim();
      if (/^https?:\/\//i.test(trimmed)) return trimmed;
      return undefined;
    };

    const updated = await db.studentProfiles.updateById(profile.id, {
      fullName: typeof fullName === 'string' && fullName.trim() ? fullName.trim() : profile.fullName,
      phone: typeof phone === 'string' ? phone.trim() : profile.phone,
      collegeName: typeof collegeName === 'string' && collegeName.trim() ? collegeName.trim() : profile.collegeName,
      department: typeof department === 'string' && department.trim() ? department.trim() : profile.department,
      graduationYear: graduationYear ? Number(graduationYear) : profile.graduationYear,
      targetRoleId: targetRoleId !== undefined ? String(targetRoleId) : profile.targetRoleId,
      targetRoleTitle,
      bio: typeof bio === 'string' ? bio.slice(0, 1000) : profile.bio,
      githubUrl: githubUrl !== undefined ? safeUrl(githubUrl) : profile.githubUrl,
      linkedinUrl: linkedinUrl !== undefined ? safeUrl(linkedinUrl) : profile.linkedinUrl,
      portfolioUrl: portfolioUrl !== undefined ? safeUrl(portfolioUrl) : profile.portfolioUrl,
      shareProfileWithRecruiters:
        typeof shareProfileWithRecruiters === 'boolean'
          ? shareProfileWithRecruiters
          : profile.shareProfileWithRecruiters,
      shareResumeWithRecruiters:
        typeof shareResumeWithRecruiters === 'boolean'
          ? shareResumeWithRecruiters
          : profile.shareResumeWithRecruiters,
    });

    if (fullName && typeof fullName === 'string' && fullName.trim()) {
      await db.users.updateById(req.user!.sub, { fullName: fullName.trim() });
    }

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// Resume Upload & Analysis Endpoints
router.post('/resumes/upload', requireAuth, requireRole('student'), (req: AuthenticatedRequest, res) => {
  upload.single('resume')(req as any, res as any, async (uploadErr: any) => {
    if (uploadErr) {
      const status = uploadErr.code === 'LIMIT_FILE_SIZE' ? 413 : 400;
      res.status(status).json({
        success: false,
        message:
          uploadErr.code === 'LIMIT_FILE_SIZE'
            ? 'Resume exceeds the 5 MB maximum file size limit.'
            : uploadErr.message,
      });
      return;
    }

    const file = (req as any).file as Express.Multer.File | undefined;
    if (!file) {
      res.status(400).json({ success: false, message: 'No PDF resume file was uploaded.' });
      return;
    }

    if (!isValidPdfBuffer(file.buffer)) {
      res.status(400).json({
        success: false,
        message: 'File content failed PDF header verification. Upload a valid PDF file.',
      });
      return;
    }

    try {
      const safeFileName = `${req.user!.sub}-${Date.now()}-${path.basename(file.originalname).replace(/[^a-zA-Z0-9._-]/g, '_')}`;
      const targetPath = path.resolve(UPLOADS_DIR, safeFileName);
      if (!targetPath.startsWith(UPLOADS_DIR + path.sep)) {
        res.status(400).json({ success: false, message: 'Invalid file name.' });
        return;
      }

      fs.writeFileSync(targetPath, file.buffer);

      const analysis = await analyzePdfResume(file.buffer);
      const resumeRecord = await db.resumes.create({
        userId: req.user!.sub,
        fileName: path.basename(file.originalname),
        fileSizeBytes: file.size,
        mimeType: 'application/pdf',
        storagePath: safeFileName,
        extractedText: analysis.extractedText.slice(0, 25000),
        pageCount: analysis.pageCount,
        analysisMethod: analysis.analysisMethod,
        fallbackReason: analysis.fallbackReason,
        summary: analysis.summary,
        extractedInfo: analysis.extractedInfo,
        detectedSkills: analysis.detectedSkills,
        improvementSuggestions: analysis.improvementSuggestions,
        missingProfileInfo: analysis.missingProfileInfo,
      });

      // Automatically synchronize newly detected skills without overwriting existing proficiency or creating duplicates
      const existingSkills = await db.skills.findAll({ userId: req.user!.sub });
      const existingSet = new Set(existingSkills.map((s) => s.normalizedName));
      let addedCount = 0;

      for (const detected of analysis.detectedSkills) {
        const norm = normalizeSkillName(detected.name);
        if (!existingSet.has(norm.normalizedName)) {
          existingSet.add(norm.normalizedName);
          await db.skills.create({
            userId: req.user!.sub,
            name: norm.name,
            normalizedName: norm.normalizedName,
            category: detected.category,
            // Do not assume advanced proficiency solely from resume appearance
            proficiency: 'Beginner',
            proficiencyExplicitlySet: false,
            source: 'resume',
            evidence: detected.evidence,
            resumeId: resumeRecord.id,
          });
          addedCount += 1;
        }
      }

      await db.notifications.create({
        userId: req.user!.sub,
        title: 'Resume Analyzed',
        message: `Processed ${resumeRecord.fileName}: detected ${analysis.detectedSkills.length} skills (${addedCount} new added to your profile).`,
        category: 'resume',
        read: false,
      });

      res.status(201).json({
        success: true,
        data: {
          resume: resumeRecord,
          addedSkillsCount: addedCount,
        },
      });
    } catch (err) {
      res.status(500).json({ success: false, message: (err as Error).message });
    }
  });
});

router.get('/resumes', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const resumes = await db.resumes.findAll({ userId: req.user!.sub });
    resumes.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ success: true, data: resumes });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.get('/resumes/:id/analysis', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const resume = await db.resumes.findById(String(req.params.id));
    if (!resume || resume.userId !== req.user!.sub) {
      res.status(404).json({ success: false, message: 'Resume analysis not found.' });
      return;
    }
    res.json({ success: true, data: resume });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.delete('/resumes/:id', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const resume = await db.resumes.findById(String(req.params.id));
    if (!resume || resume.userId !== req.user!.sub) {
      res.status(404).json({ success: false, message: 'Resume not found.' });
      return;
    }

    if (resume.storagePath) {
      const resolved = path.resolve(UPLOADS_DIR, path.basename(resume.storagePath));
      if (resolved.startsWith(UPLOADS_DIR + path.sep) && fs.existsSync(resolved)) {
        fs.unlinkSync(resolved);
      }
    }

    await db.resumes.deleteById(resume.id);
    res.json({ success: true, message: 'Resume deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// Skill Intelligence Endpoints
router.get('/skills/catalog', (_req, res) => {
  res.json({
    success: true,
    data: SKILL_CATALOG.map((s) => ({
      name: s.name,
      normalizedName: s.normalizedName,
      category: s.category,
    })),
  });
});

router.get('/skills', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const skills = await db.skills.findAll({ userId: req.user!.sub });
    skills.sort((a, b) => a.category.localeCompare(b.category) || a.name.localeCompare(b.name));
    res.json({ success: true, data: skills });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.post('/skills', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const { name, category, proficiency, evidence } = req.body || {};
    if (!name || typeof name !== 'string' || !name.trim()) {
      res.status(400).json({ success: false, message: 'Skill name is required.' });
      return;
    }

    const norm = normalizeSkillName(name);
    const existing = await db.skills.findOne({ userId: req.user!.sub, normalizedName: norm.normalizedName });
    if (existing) {
      res.status(409).json({ success: false, message: `"${norm.name}" is already in your skill inventory.` });
      return;
    }

    const validCategories: SkillCategory[] = [
      'Programming Languages',
      'Frontend',
      'Backend',
      'Database',
      'AI and Data',
      'Tools',
      'Cloud and DevOps',
    ];
    const selectedCategory = validCategories.includes(category) ? category : norm.category;
    const validProficiencies: ProficiencyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
    const selectedProficiency: ProficiencyLevel = validProficiencies.includes(proficiency)
      ? proficiency
      : 'Beginner';

    const skill = await db.skills.create({
      userId: req.user!.sub,
      name: norm.name,
      normalizedName: norm.normalizedName,
      category: selectedCategory,
      proficiency: selectedProficiency,
      proficiencyExplicitlySet: true,
      source: 'manual',
      evidence: typeof evidence === 'string' && evidence.trim() ? evidence.trim().slice(0, 200) : 'Added manually by student',
    });

    res.status(201).json({ success: true, data: skill });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.put('/skills/:id', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const skill = await db.skills.findById(String(req.params.id));
    if (!skill || skill.userId !== req.user!.sub) {
      res.status(404).json({ success: false, message: 'Skill not found.' });
      return;
    }

    const { proficiency, category, evidence } = req.body || {};
    const validProficiencies: ProficiencyLevel[] = ['Beginner', 'Intermediate', 'Advanced'];
    const validCategories: SkillCategory[] = [
      'Programming Languages',
      'Frontend',
      'Backend',
      'Database',
      'AI and Data',
      'Tools',
      'Cloud and DevOps',
    ];

    const updated = await db.skills.updateById(skill.id, {
      proficiency: validProficiencies.includes(proficiency) ? proficiency : skill.proficiency,
      proficiencyExplicitlySet: validProficiencies.includes(proficiency) ? true : skill.proficiencyExplicitlySet,
      category: validCategories.includes(category) ? category : skill.category,
      evidence: typeof evidence === 'string' ? evidence.trim().slice(0, 200) : skill.evidence,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.delete('/skills/:id', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const skill = await db.skills.findById(String(req.params.id));
    if (!skill || skill.userId !== req.user!.sub) {
      res.status(404).json({ success: false, message: 'Skill not found.' });
      return;
    }

    await db.skills.deleteById(skill.id);
    res.json({ success: true, message: 'Skill removed.' });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// Notifications
router.get('/notifications', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const items = await db.notifications.findAll({ userId: req.user!.sub });
    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.put('/notifications/:id/read', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const item = await db.notifications.findById(String(req.params.id));
    if (!item || item.userId !== req.user!.sub) {
      res.status(404).json({ success: false, message: 'Notification not found.' });
      return;
    }
    const updated = await db.notifications.updateById(item.id, { read: true });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.put('/notifications/read-all', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const items = await db.notifications.findAll({ userId: req.user!.sub, read: false });
    for (const item of items) {
      await db.notifications.updateById(item.id, { read: true });
    }
    res.json({ success: true, message: 'All notifications marked as read.' });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

export default router;
