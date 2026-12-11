import { Router } from 'express';
import { db } from '../config/db.ts';
import { requireAuth, requireRole, type AuthenticatedRequest } from '../middleware/auth.ts';
import { normalizeSkillName } from '../utils/skillCatalog.ts';

const router = Router();

// Public non-sensitive catalog overview for Landing Page
router.get('/public/overview', async (_req, res) => {
  try {
    const [roles, opportunities, studentsCount] = await Promise.all([
      db.industryRoles.findAll(),
      db.opportunities.findAll({ status: 'Active' }),
      db.studentProfiles.count(),
    ]);
    res.json({
      success: true,
      data: {
        industryRolesCount: roles.length,
        activeOpportunitiesCount: opportunities.length,
        registeredStudentsCount: studentsCount,
        rolesPreview: roles.slice(0, 6).map((r) => ({
          id: r.id,
          title: r.title,
          requiredSkillsCount: r.requiredSkills.length,
        })),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// Landing Page Contact Submission
router.post('/contact', async (req, res) => {
  try {
    const { name, email, organization, subject, message } = req.body || {};
    if (!name || !email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email)) || !message) {
      res.status(400).json({ success: false, message: 'Name, valid email, and message are required.' });
      return;
    }

    const saved = await db.contactMessages.create({
      name: String(name).trim().slice(0, 120),
      email: String(email).trim().toLowerCase(),
      organization: organization ? String(organization).trim().slice(0, 120) : undefined,
      subject: subject ? String(subject).trim().slice(0, 160) : 'Platform Inquiry',
      message: String(message).trim().slice(0, 2000),
    });

    res.status(201).json({ success: true, data: saved, message: 'Inquiry recorded. Our team will respond shortly.' });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// College Admin Dashboard & Analytics
router.get('/admin/dashboard', requireAuth, requireRole('college_admin'), async (_req, res) => {
  try {
    const [profiles, skills, analyses, roadmaps, roles, opportunities] = await Promise.all([
      db.studentProfiles.findAll(),
      db.skills.findAll(),
      db.skillGapAnalyses.findAll(),
      db.learningRoadmaps.findAll(),
      db.industryRoles.findAll(),
      db.opportunities.findAll(),
    ]);

    const latestByStudent = new Map<string, number>();
    for (const a of [...analyses].sort((x, y) => x.createdAt.localeCompare(y.createdAt))) {
      latestByStudent.set(a.userId, a.weightedMatchPercent);
    }
    const matchValues = Array.from(latestByStudent.values());
    const avgSkillMatch =
      matchValues.length > 0 ? Math.round(matchValues.reduce((sum, v) => sum + v, 0) / matchValues.length) : 0;

    const avgRoadmapProgress =
      roadmaps.length > 0
        ? Math.round(roadmaps.reduce((sum, r) => sum + r.progressPercent, 0) / roadmaps.length)
        : 0;

    const skillCounts = new Map<string, number>();
    for (const s of skills) {
      skillCounts.set(s.name, (skillCounts.get(s.name) || 0) + 1);
    }
    const topSkills = Array.from(skillCounts.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 8);

    const roleCounts = new Map<string, number>();
    for (const p of profiles) {
      if (p.targetRoleTitle) {
        roleCounts.set(p.targetRoleTitle, (roleCounts.get(p.targetRoleTitle) || 0) + 1);
      }
    }
    const popularRoles = Array.from(roleCounts.entries())
      .map(([role, count]) => ({ role, count }))
      .sort((a, b) => b.count - a.count);

    const deptMap = new Map<string, { department: string; students: number; matchTotal: number; matchCount: number }>();
    for (const p of profiles) {
      const dept = p.department || 'General';
      const entry = deptMap.get(dept) || { department: dept, students: 0, matchTotal: 0, matchCount: 0 };
      entry.students += 1;
      const m = latestByStudent.get(p.userId);
      if (m !== undefined) {
        entry.matchTotal += m;
        entry.matchCount += 1;
      }
      deptMap.set(dept, entry);
    }

    const departmentAnalytics = Array.from(deptMap.values()).map((d) => ({
      department: d.department,
      students: d.students,
      avgMatchPercent: d.matchCount > 0 ? Math.round(d.matchTotal / d.matchCount) : 0,
    }));

    res.json({
      success: true,
      data: {
        summary: {
          totalStudents: profiles.length,
          avgSkillMatch,
          avgRoadmapProgress,
          totalRolesManaged: roles.length,
          activeOpportunities: opportunities.filter((o) => o.status === 'Active').length,
          totalSkillsLogged: skills.length,
        },
        topSkills,
        popularRoles,
        departmentAnalytics,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.get('/admin/students', requireAuth, requireRole('college_admin'), async (req, res) => {
  try {
    const { search, department, role } = req.query;
    const [profiles, skills, analyses, roadmaps] = await Promise.all([
      db.studentProfiles.findAll(),
      db.skills.findAll(),
      db.skillGapAnalyses.findAll(),
      db.learningRoadmaps.findAll(),
    ]);

    let enriched = profiles.map((p) => {
      const studentSkills = skills.filter((s) => s.userId === p.userId);
      const studentAnalyses = analyses
        .filter((a) => a.userId === p.userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
      const studentRoadmaps = roadmaps.filter((r) => r.userId === p.userId);
      const avgProgress =
        studentRoadmaps.length > 0
          ? Math.round(studentRoadmaps.reduce((s, r) => s + r.progressPercent, 0) / studentRoadmaps.length)
          : 0;

      return {
        ...p,
        skillsCount: studentSkills.length,
        skills: studentSkills.map((s) => s.name),
        latestMatchPercent: studentAnalyses[0]?.weightedMatchPercent ?? null,
        roadmapProgressPercent: avgProgress,
      };
    });

    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      enriched = enriched.filter(
        (s) =>
          s.fullName.toLowerCase().includes(q) ||
          s.email.toLowerCase().includes(q) ||
          s.skills.some((sk) => sk.toLowerCase().includes(q))
      );
    }
    if (department && typeof department === 'string' && department !== 'All') {
      enriched = enriched.filter((s) => s.department === department);
    }
    if (role && typeof role === 'string' && role !== 'All') {
      enriched = enriched.filter((s) => s.targetRoleTitle === role);
    }

    res.json({ success: true, data: enriched });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.get('/admin/analytics', requireAuth, requireRole('college_admin'), async (_req, res) => {
  try {
    const [skills, analyses] = await Promise.all([db.skills.findAll(), db.skillGapAnalyses.findAll()]);
    const categoryDistribution = new Map<string, number>();
    for (const s of skills) {
      categoryDistribution.set(s.category, (categoryDistribution.get(s.category) || 0) + 1);
    }
    const missingFrequency = new Map<string, number>();
    for (const a of analyses) {
      for (const m of a.missingSkills) {
        missingFrequency.set(m.name, (missingFrequency.get(m.name) || 0) + 1);
      }
    }

    res.json({
      success: true,
      data: {
        categoryDistribution: Array.from(categoryDistribution.entries()).map(([category, count]) => ({
          category,
          count,
        })),
        topSkillGaps: Array.from(missingFrequency.entries())
          .map(([skill, gapCount]) => ({ skill, gapCount }))
          .sort((a, b) => b.gapCount - a.gapCount)
          .slice(0, 10),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.get('/admin/reports/csv', requireAuth, requireRole('college_admin'), async (_req, res) => {
  try {
    const [profiles, skills, analyses] = await Promise.all([
      db.studentProfiles.findAll(),
      db.skills.findAll(),
      db.skillGapAnalyses.findAll(),
    ]);

    const escapeCsv = (val: string | number | null | undefined) => {
      const str = String(val ?? '').replace(/"/g, '""');
      return `"${str}"`;
    };

    const headers = ['Full Name', 'Email', 'Department', 'Graduation Year', 'Target Role', 'Skills Count', 'Weighted Match %'];
    const rows = profiles.map((p) => {
      const count = skills.filter((s) => s.userId === p.userId).length;
      const latest = analyses
        .filter((a) => a.userId === p.userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0];
      return [
        escapeCsv(p.fullName),
        escapeCsv(p.email),
        escapeCsv(p.department),
        escapeCsv(p.graduationYear),
        escapeCsv(p.targetRoleTitle || 'Unassigned'),
        escapeCsv(count),
        escapeCsv(latest ? `${latest.weightedMatchPercent}%` : 'Not Analyzed'),
      ].join(',');
    });

    const csv = [headers.join(','), ...rows].join('\n');
    res.setHeader('Content-Type', 'text/csv; charset=utf-8');
    res.setHeader('Content-Disposition', 'attachment; filename="skillmap-cohort-report.csv"');
    res.send(csv);
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// Recruiter Portal Endpoints (Privacy-Enforced)
router.get('/recruiter/dashboard', requireAuth, requireRole('recruiter'), async (req: AuthenticatedRequest, res) => {
  try {
    const [profile, jobs, allProfiles, allApps] = await Promise.all([
      db.recruiterProfiles.findOne({ userId: req.user!.sub }),
      db.opportunities.findAll({ recruiterId: req.user!.sub }),
      db.studentProfiles.findAll(),
      db.applications.findAll(),
    ]);

    const jobIds = new Set(jobs.map((j) => j.id));
    const recruiterApps = allApps.filter((a) => jobIds.has(a.opportunityId));
    const visibleCandidatesCount = allProfiles.filter((p) => p.shareProfileWithRecruiters).length;

    res.json({
      success: true,
      data: {
        profile,
        stats: {
          postedJobsCount: jobs.length,
          activeJobsCount: jobs.filter((j) => j.status === 'Active').length,
          applicationsReceived: recruiterApps.length,
          shortlistedCount: recruiterApps.filter((a) => a.status === 'Shortlisted').length,
          visibleCandidatesCount,
        },
        jobs,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.put('/recruiter/profile', requireAuth, requireRole('recruiter'), async (req: AuthenticatedRequest, res) => {
  try {
    let profile = await db.recruiterProfiles.findOne({ userId: req.user!.sub });
    const { companyName, designation, industry, website, location, aboutCompany } = req.body || {};
    if (!profile) {
      profile = await db.recruiterProfiles.create({
        userId: req.user!.sub,
        companyName: String(companyName || 'Partner Organization').trim(),
        designation: String(designation || 'Talent Lead').trim(),
        industry: String(industry || 'Technology').trim(),
        website: website && /^https?:\/\//i.test(website) ? website : undefined,
        location: String(location || 'Bengaluru, India').trim(),
        aboutCompany: aboutCompany ? String(aboutCompany).slice(0, 1000) : undefined,
      });
    } else {
      profile = await db.recruiterProfiles.updateById(profile.id, {
        companyName: companyName ? String(companyName).trim() : profile.companyName,
        designation: designation ? String(designation).trim() : profile.designation,
        industry: industry ? String(industry).trim() : profile.industry,
        website: website !== undefined && /^https?:\/\//i.test(website) ? website : profile.website,
        location: location ? String(location).trim() : profile.location,
        aboutCompany: aboutCompany !== undefined ? String(aboutCompany).slice(0, 1000) : profile.aboutCompany,
      });
    }
    res.json({ success: true, data: profile });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.post('/recruiter/jobs', requireAuth, requireRole('recruiter'), async (req: AuthenticatedRequest, res) => {
  try {
    const recruiterProfile = await db.recruiterProfiles.findOne({ userId: req.user!.sub });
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
    } = req.body || {};

    if (!title || !location || !description || !Array.isArray(requiredSkills) || requiredSkills.length === 0) {
      res.status(400).json({
        success: false,
        message: 'Job title, location, description, and required skills are mandatory.',
      });
      return;
    }

    const opp = await db.opportunities.create({
      title: String(title).trim(),
      company: String(company || recruiterProfile?.companyName || 'Partner Organization').trim(),
      location: String(location).trim(),
      workMode: workMode || 'Hybrid',
      type: type === 'Full-Time' ? 'Full-Time' : 'Internship',
      experienceLevel: experienceLevel || '0-2 years',
      compensationRange: compensationRange || 'Competitive',
      description: String(description).trim(),
      requiredSkills: requiredSkills.map((s: string) => normalizeSkillName(s).name),
      preferredSkills: Array.isArray(preferredSkills) ? preferredSkills.map((s: string) => normalizeSkillName(s).name) : [],
      recruiterId: req.user!.sub,
      isSampleData: false,
      sourceLabel: 'Recruiter Job Posting',
      status: 'Active',
    });

    res.status(201).json({ success: true, data: opp });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.put('/recruiter/jobs/:id', requireAuth, requireRole('recruiter'), async (req: AuthenticatedRequest, res) => {
  try {
    const opp = await db.opportunities.findById(String(req.params.id));
    if (!opp || opp.recruiterId !== req.user!.sub) {
      res.status(404).json({ success: false, message: 'Job listing not found or unauthorized.' });
      return;
    }
    const updated = await db.opportunities.updateById(opp.id, {
      status: req.body?.status === 'Closed' ? 'Closed' : 'Active',
      title: req.body?.title ? String(req.body.title).trim() : opp.title,
      location: req.body?.location ? String(req.body.location).trim() : opp.location,
      description: req.body?.description ? String(req.body.description).trim() : opp.description,
    });
    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.delete('/recruiter/jobs/:id', requireAuth, requireRole('recruiter'), async (req: AuthenticatedRequest, res) => {
  try {
    const opp = await db.opportunities.findById(String(req.params.id));
    if (!opp || opp.recruiterId !== req.user!.sub) {
      res.status(404).json({ success: false, message: 'Job listing not found or unauthorized.' });
      return;
    }
    await db.opportunities.deleteById(opp.id);
    res.json({ success: true, message: 'Job listing deleted.' });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// Recruiter Candidate Search: Strictly enforces student opt-in privacy!
router.get('/recruiter/candidates', requireAuth, requireRole('recruiter'), async (req, res) => {
  try {
    const { skill, search, roleSkills } = req.query;
    const [profiles, allSkills, resumes] = await Promise.all([
      db.studentProfiles.findAll({ shareProfileWithRecruiters: true }),
      db.skills.findAll(),
      db.resumes.findAll(),
    ]);

    const targetSkills =
      typeof roleSkills === 'string' && roleSkills.trim()
        ? roleSkills.split(',').map((s) => normalizeSkillName(s).normalizedName)
        : [];

    let candidates = profiles.map((p) => {
      const candidateSkills = allSkills.filter((s) => s.userId === p.userId);
      const ownedSet = new Set(candidateSkills.map((s) => s.normalizedName));
      const matchPercent =
        targetSkills.length > 0
          ? Math.round((targetSkills.filter((t) => ownedSet.has(t)).length / targetSkills.length) * 100)
          : null;

      const latestResume = p.shareResumeWithRecruiters
        ? resumes
            .filter((r) => r.userId === p.userId)
            .sort((a, b) => b.createdAt.localeCompare(a.createdAt))[0]
        : null;

      return {
        id: p.id,
        userId: p.userId,
        fullName: p.fullName,
        collegeName: p.collegeName,
        department: p.department,
        graduationYear: p.graduationYear,
        targetRoleTitle: p.targetRoleTitle,
        githubUrl: p.githubUrl,
        linkedinUrl: p.linkedinUrl,
        skills: candidateSkills.map((s) => ({
          name: s.name,
          category: s.category,
          proficiency: s.proficiency,
        })),
        matchPercent,
        resumeAuthorized: Boolean(p.shareResumeWithRecruiters && latestResume),
        resumeSummary: latestResume ? latestResume.summary : null,
      };
    });

    if (search && typeof search === 'string') {
      const q = search.toLowerCase();
      candidates = candidates.filter(
        (c) =>
          c.fullName.toLowerCase().includes(q) ||
          c.department.toLowerCase().includes(q) ||
          c.skills.some((s) => s.name.toLowerCase().includes(q))
      );
    }

    if (skill && typeof skill === 'string' && skill.trim()) {
      const normSkill = normalizeSkillName(skill).normalizedName;
      candidates = candidates.filter((c) =>
        c.skills.some((s) => normalizeSkillName(s.name).normalizedName === normSkill)
      );
    }

    if (targetSkills.length > 0) {
      candidates.sort((a, b) => (b.matchPercent ?? 0) - (a.matchPercent ?? 0));
    }

    res.json({ success: true, data: candidates });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.get('/recruiter/applications', requireAuth, requireRole('recruiter'), async (req: AuthenticatedRequest, res) => {
  try {
    const myJobs = await db.opportunities.findAll({ recruiterId: req.user!.sub });
    const myJobIds = new Set(myJobs.map((j) => j.id));
    const allApps = await db.applications.findAll();
    const apps = allApps.filter((a) => myJobIds.has(a.opportunityId));
    apps.sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    res.json({ success: true, data: apps });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.put('/recruiter/applications/:id/status', requireAuth, requireRole('recruiter'), async (req: AuthenticatedRequest, res) => {
  try {
    const app = await db.applications.findById(String(req.params.id));
    if (!app) {
      res.status(404).json({ success: false, message: 'Application not found.' });
      return;
    }
    const job = await db.opportunities.findById(app.opportunityId);
    if (!job || job.recruiterId !== req.user!.sub) {
      res.status(403).json({ success: false, message: 'You are not authorized to update this application.' });
      return;
    }

    const allowed = ['Applied', 'Under Review', 'Shortlisted', 'Interview', 'Rejected'];
    const nextStatus = req.body?.status;
    if (!allowed.includes(nextStatus)) {
      res.status(400).json({ success: false, message: 'Invalid application status.' });
      return;
    }

    const updated = await db.applications.updateById(app.id, { status: nextStatus });

    await db.notifications.create({
      userId: app.userId,
      title: `Application Status Updated: ${app.opportunityTitle}`,
      message: `${app.company} updated your application status to "${nextStatus}".`,
      category: 'application',
      read: false,
    });

    res.json({ success: true, data: updated });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

export default router;
