import { Router } from 'express';
import { db } from '../config/db.ts';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth.ts';
import { buildPersonalizedRoadmap, computeSkillGap } from '../services/skillGapEngine.ts';
import { normalizeSkillName } from '../utils/skillCatalog.ts';

const router = Router();

// Industry Role Mapping Endpoints
router.get('/industry/roles', async (_req, res) => {
  try {
    const roles = await db.industryRoles.findAll();
    res.json({ success: true, data: roles });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.get('/industry/roles/:id', async (req, res) => {
  try {
    const role = await db.industryRoles.findById(String(req.params.id));
    if (!role) {
      res.status(404).json({ success: false, message: 'Industry role not found.' });
      return;
    }
    res.json({ success: true, data: role });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.post('/industry/roles', requireAuth, requireRole('college_admin'), async (req, res) => {
  try {
    const { title, description, experienceLevel, requiredSkills, preferredSkills, learningRecommendations } = req.body || {};
    if (!title || !description || !Array.isArray(requiredSkills) || requiredSkills.length === 0) {
      res.status(400).json({ success: false, message: 'Title, description, and required skills are mandatory.' });
      return;
    }

    const slug = String(title)
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/(^-|-$)/g, '');

    const created = await db.industryRoles.create({
      title: String(title).trim(),
      slug,
      description: String(description).trim(),
      experienceLevel: experienceLevel || 'Entry / Intern',
      requiredSkills: requiredSkills.map((r: any) => ({
        name: normalizeSkillName(String(r.name)).name,
        category: r.category || normalizeSkillName(String(r.name)).category,
        weight: Math.min(5, Math.max(1, Number(r.weight) || 3)),
        importance: r.importance || 'High',
      })),
      preferredSkills: Array.isArray(preferredSkills) ? preferredSkills.map(String) : [],
      learningRecommendations: Array.isArray(learningRecommendations) ? learningRecommendations.map(String) : [],
      isCustom: true,
    });

    res.status(201).json({ success: true, data: created });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.put('/industry/roles/:id', requireAuth, requireRole('college_admin'), async (req, res) => {
  try {
    const role = await db.industryRoles.findById(String(req.params.id));
    if (!role) {
      res.status(404).json({ success: false, message: 'Role not found.' });
      return;
    }
    const { title, description, experienceLevel, requiredSkills, preferredSkills, learningRecommendations } = req.body || {};
    const updated = await db.industryRoles.updateById(role.id, {
      title: title ? String(title).trim() : role.title,
      description: description ? String(description).trim() : role.description,
      experienceLevel: experienceLevel || role.experienceLevel,
      requiredSkills: Array.isArray(requiredSkills) ? requiredSkills : role.requiredSkills,
      preferredSkills: Array.isArray(preferredSkills) ? preferredSkills : role.preferredSkills,
      learningRecommendations: Array.isArray(learningRecommendations)
        ? learningRecommendations
        : role.learningRecommendations,
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.delete('/industry/roles/:id', requireAuth, requireRole('college_admin'), async (req, res) => {
  try {
    const deleted = await db.industryRoles.deleteById(String(req.params.id));
    if (!deleted) {
      res.status(404).json({ success: false, message: 'Role not found.' });
      return;
    }
    res.json({ success: true, message: 'Role deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// Skill Gap Analysis Endpoints
router.post('/skill-gap/analyze', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const { roleId } = req.body || {};
    const profile = await db.studentProfiles.findOne({ userId: req.user!.sub });
    const targetRoleId = roleId || profile?.targetRoleId;
    const roles = await db.industryRoles.findAll();
    const role = targetRoleId ? roles.find((r) => r.id === targetRoleId) : roles[0];

    if (!role) {
      res.status(404).json({ success: false, message: 'Target industry role not found.' });
      return;
    }

    const studentSkills = await db.skills.findAll({ userId: req.user!.sub });
    const gapData = computeSkillGap(req.user!.sub, studentSkills, role);
    const savedAnalysis = await db.skillGapAnalyses.create(gapData);

    // Update student target role
    if (profile) {
      await db.studentProfiles.updateById(profile.id, {
        targetRoleId: role.id,
        targetRoleTitle: role.title,
      });
    }

    // Automatically generate or update personalized roadmap for this role
    const existingRoadmaps = await db.learningRoadmaps.findAll({ userId: req.user!.sub });
    const existingForRole = existingRoadmaps.find((rm) => rm.roleId === role.id) || null;
    const roadmapPayload = buildPersonalizedRoadmap(req.user!.sub, role, gapData, existingForRole);

    let savedRoadmap;
    if (existingForRole) {
      savedRoadmap = await db.learningRoadmaps.updateById(existingForRole.id, roadmapPayload);
    } else {
      savedRoadmap = await db.learningRoadmaps.create(roadmapPayload);
    }

    await db.notifications.create({
      userId: req.user!.sub,
      title: `Skill Gap Evaluated: ${role.title}`,
      message: `Weighted skill match is ${savedAnalysis.weightedMatchPercent}% (${savedAnalysis.matchedSkills.length}/${role.requiredSkills.length} required skills). Learning roadmap updated.`,
      category: 'skill_gap',
      read: false,
    });

    res.status(201).json({
      success: true,
      data: {
        analysis: savedAnalysis,
        roadmap: savedRoadmap,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.get('/skill-gap/history', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const history = await db.skillGapAnalyses.findAll({ userId: req.user!.sub });
    history.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ success: true, data: history });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// Personalized Learning Roadmap Endpoints
router.get('/roadmap', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const roadmaps = await db.learningRoadmaps.findAll({ userId: req.user!.sub });
    roadmaps.sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
    res.json({ success: true, data: roadmaps });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.post('/roadmap/generate', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const { roleId } = req.body || {};
    const profile = await db.studentProfiles.findOne({ userId: req.user!.sub });
    const roles = await db.industryRoles.findAll();
    const role = roles.find((r) => r.id === (roleId || profile?.targetRoleId)) || roles[0];

    if (!role) {
      res.status(404).json({ success: false, message: 'Role not found.' });
      return;
    }

    const studentSkills = await db.skills.findAll({ userId: req.user!.sub });
    const gapData = computeSkillGap(req.user!.sub, studentSkills, role);
    const existingRoadmaps = await db.learningRoadmaps.findAll({ userId: req.user!.sub });
    const existingForRole = existingRoadmaps.find((rm) => rm.roleId === role.id) || null;
    const roadmapPayload = buildPersonalizedRoadmap(req.user!.sub, role, gapData, existingForRole);

    const saved = existingForRole
      ? await db.learningRoadmaps.updateById(existingForRole.id, roadmapPayload)
      : await db.learningRoadmaps.create(roadmapPayload);

    res.json({ success: true, data: saved });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.put('/roadmap/:id/progress', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const roadmap = await db.learningRoadmaps.findById(String(req.params.id));
    if (!roadmap || roadmap.userId !== req.user!.sub) {
      res.status(404).json({ success: false, message: 'Learning roadmap not found.' });
      return;
    }

    const { stepId, completed } = req.body || {};
    const updatedSteps = roadmap.steps.map((step) => {
      if (step.id === stepId) {
        return {
          ...step,
          completed: Boolean(completed),
          completedAt: completed ? new Date().toISOString() : undefined,
        };
      }
      return step;
    });

    const completedCount = updatedSteps.filter((s) => s.completed).length;
    const progressPercent = updatedSteps.length > 0 ? Math.round((completedCount / updatedSteps.length) * 100) : 0;

    const updated = await db.learningRoadmaps.updateById(roadmap.id, {
      steps: updatedSteps,
      progressPercent,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// Opportunities & Matching Endpoints
router.get('/opportunities', async (req, res) => {
  try {
    const { search, location, type, skill } = req.query;
    let items = await db.opportunities.findAll({ status: 'Active' });

    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      items = items.filter(
        (o) =>
          o.title.toLowerCase().includes(q) ||
          o.company.toLowerCase().includes(q) ||
          o.description.toLowerCase().includes(q)
      );
    }
    if (location && typeof location === 'string') {
      const loc = location.toLowerCase();
      items = items.filter((o) => o.location.toLowerCase().includes(loc) || o.workMode.toLowerCase().includes(loc));
    }
    if (type && typeof type === 'string' && type !== 'All') {
      items = items.filter((o) => o.type === type);
    }
    if (skill && typeof skill === 'string') {
      const sk = normalizeSkillName(skill).normalizedName;
      items = items.filter((o) =>
        o.requiredSkills.some((r) => normalizeSkillName(r).normalizedName === sk)
      );
    }

    items.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ success: true, data: items });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.get('/opportunities/matches', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const studentSkills = await db.skills.findAll({ userId: req.user!.sub });
    const ownedSet = new Set(studentSkills.map((s) => s.normalizedName));
    const profile = await db.studentProfiles.findOne({ userId: req.user!.sub });
    const savedIds = new Set(profile?.savedOpportunityIds || []);
    const myApps = await db.applications.findAll({ userId: req.user!.sub });
    const appliedMap = new Map(myApps.map((a) => [a.opportunityId, a]));

    const opportunities = await db.opportunities.findAll({ status: 'Active' });
    const enriched = opportunities.map((opp) => {
      const matchedSkills: string[] = [];
      const missingSkills: string[] = [];
      for (const reqSkill of opp.requiredSkills) {
        const norm = normalizeSkillName(reqSkill).normalizedName;
        if (ownedSet.has(norm)) {
          matchedSkills.push(reqSkill);
        } else {
          missingSkills.push(reqSkill);
        }
      }
      const total = opp.requiredSkills.length || 1;
      const matchPercent = Math.round((matchedSkills.length / total) * 100);

      return {
        ...opp,
        matchPercent,
        matchedSkills,
        missingSkills,
        isSaved: savedIds.has(opp.id),
        application: appliedMap.get(opp.id) || null,
      };
    });

    enriched.sort((a, b) => b.matchPercent - a.matchPercent);
    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.post('/opportunities', requireAuth, requireRole('recruiter', 'college_admin'), async (req: AuthenticatedRequest, res) => {
  try {
    const {
      title,
      company,
      location,
      workMode,
      type,
      experienceLevel,
      compensationRange,
      description,
      requiredSkills,
      preferredSkills,
      applicationUrl,
    } = req.body || {};

    if (!title || !company || !location || !description || !Array.isArray(requiredSkills) || requiredSkills.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Title, company, location, description, and at least one required skill are mandatory.',
      });
      return;
    }

    const opp = await db.opportunities.create({
      title: String(title).trim(),
      company: String(company).trim(),
      location: String(location).trim(),
      workMode: workMode || 'Hybrid',
      type: type === 'Full-Time' ? 'Full-Time' : 'Internship',
      experienceLevel: experienceLevel || '0-1 years',
      compensationRange: compensationRange || 'Competitive',
      description: String(description).trim(),
      requiredSkills: requiredSkills.map((s: string) => normalizeSkillName(s).name),
      preferredSkills: Array.isArray(preferredSkills) ? preferredSkills.map((s: string) => normalizeSkillName(s).name) : [],
      applicationUrl: typeof applicationUrl === 'string' && /^https?:\/\//i.test(applicationUrl) ? applicationUrl : undefined,
      recruiterId: req.user!.sub,
      isSampleData: false,
      sourceLabel: 'Posted via Recruiter Portal',
      status: 'Active',
    });

    res.status(201).json({ success: true, data: opp });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.post('/opportunities/:id/save', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const profile = await db.studentProfiles.findOne({ userId: req.user!.sub });
    if (!profile) {
      res.status(404).json({ success: false, message: 'Student profile not found.' });
      return;
    }
    const oppId = String(req.params.id);
    const saved = new Set(profile.savedOpportunityIds || []);
    let isSaved = false;
    if (saved.has(oppId)) {
      saved.delete(oppId);
      isSaved = false;
    } else {
      saved.add(oppId);
      isSaved = true;
    }
    await db.studentProfiles.updateById(profile.id, { savedOpportunityIds: Array.from(saved) });
    res.json({ success: true, data: { isSaved, savedOpportunityIds: Array.from(saved) } });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.post('/applications', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const { opportunityId, coverNote } = req.body || {};
    if (!opportunityId) {
      res.status(400).json({ success: false, message: 'Opportunity ID is required.' });
      return;
    }

    const opp = await db.opportunities.findById(String(opportunityId));
    if (!opp) {
      res.status(404).json({ success: false, message: 'Opportunity not found.' });
      return;
    }

    const existing = await db.applications.findOne({ userId: req.user!.sub, opportunityId: opp.id });
    if (existing) {
      res.status(409).json({ success: false, message: 'You have already applied to this opportunity.' });
      return;
    }

    const studentSkills = await db.skills.findAll({ userId: req.user!.sub });
    const ownedSet = new Set(studentSkills.map((s) => s.normalizedName));
    const matchedCount = opp.requiredSkills.filter((r) => ownedSet.has(normalizeSkillName(r).normalizedName)).length;
    const matchPercentAtApply = Math.round((matchedCount / (opp.requiredSkills.length || 1)) * 100);

    const app = await db.applications.create({
      userId: req.user!.sub,
      opportunityId: opp.id,
      opportunityTitle: opp.title,
      company: opp.company,
      applicantName: req.user!.fullName,
      applicantEmail: req.user!.email,
      matchPercentAtApply,
      coverNote: typeof coverNote === 'string' ? coverNote.slice(0, 1000) : undefined,
      status: 'Applied',
    });

    await db.notifications.create({
      userId: req.user!.sub,
      title: `Application Submitted: ${opp.title}`,
      message: `Your application to ${opp.company} (${matchPercentAtApply}% skill match) has been recorded.`,
      category: 'application',
      read: false,
    });

    res.status(201).json({ success: true, data: app });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.get('/applications', requireAuth, requireRole('student'), async (req: AuthenticatedRequest, res) => {
  try {
    const apps = await db.applications.findAll({ userId: req.user!.sub });
    apps.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ success: true, data: apps });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

export default router;
