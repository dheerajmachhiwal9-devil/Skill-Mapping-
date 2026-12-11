import bcrypt from 'bcryptjs';
import { Router } from 'express';
import { db } from '../config/db.ts';
import {
  clearSessionCookie,
  requireAuth,
  setSessionCookie,
  signAuthToken,
  type AuthenticatedRequest,
} from '../middleware/auth.ts';
import { normalizeSkillName } from '../utils/skillCatalog.ts';

const router = Router();

function isValidEmail(email: string): boolean {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

function sanitizeUser(user: any) {
  const { passwordHash: _removed, ...safe } = user;
  return safe;
}

router.post('/register', async (req, res) => {
  try {
    const {
      fullName,
      email,
      password,
      confirmPassword,
      role,
      collegeName,
      department,
      graduationYear,
      companyName,
    } = req.body || {};

    if (!fullName || typeof fullName !== 'string' || fullName.trim().length < 2) {
      res.status(400).json({ success: false, message: 'Full name must be at least 2 characters.' });
      return;
    }
    if (!email || typeof email !== 'string' || !isValidEmail(email.trim())) {
      res.status(400).json({ success: false, message: 'Please provide a valid email address.' });
      return;
    }
    if (!password || typeof password !== 'string' || password.length < 8) {
      res.status(400).json({ success: false, message: 'Password must be at least 8 characters long.' });
      return;
    }
    if (confirmPassword !== undefined && password !== confirmPassword) {
      res.status(400).json({ success: false, message: 'Passwords do not match.' });
      return;
    }

    // Security policy: Never allow privileged college_admin self-assignment through public registration
    const requestedRole = role === 'recruiter' ? 'recruiter' : 'student';
    if (role === 'college_admin') {
      res.status(403).json({
        success: false,
        message: 'College Admin accounts cannot be created through open registration. Use the authorized admin claim flow.',
      });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const existing = await db.users.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409).json({ success: false, message: 'An account with this email already exists.' });
      return;
    }

    const passwordHash = await bcrypt.hash(password, 10);
    const parsedYear = Number(graduationYear) || new Date().getFullYear() + 1;

    const user = await db.users.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      passwordHash,
      role: requestedRole,
      collegeName: requestedRole === 'student' ? String(collegeName || 'National Institute of Technology').trim() : undefined,
      department: requestedRole === 'student' ? String(department || 'Computer Science & Engineering').trim() : undefined,
      graduationYear: requestedRole === 'student' ? parsedYear : undefined,
      companyName: requestedRole === 'recruiter' ? String(companyName || 'Partner Organization').trim() : undefined,
      isDemo: false,
    });

    if (requestedRole === 'student') {
      const roles = await db.industryRoles.findAll();
      const defaultRole = roles.find((r) => r.slug === 'full-stack-developer') || roles[0];
      await db.studentProfiles.create({
        userId: user.id,
        fullName: user.fullName,
        email: user.email,
        collegeName: user.collegeName || 'National Institute of Technology',
        department: user.department || 'Computer Science & Engineering',
        graduationYear: parsedYear,
        targetRoleId: defaultRole?.id,
        targetRoleTitle: defaultRole?.title,
        shareProfileWithRecruiters: false,
        shareResumeWithRecruiters: false,
        savedOpportunityIds: [],
      });

      await db.notifications.create({
        userId: user.id,
        title: 'Welcome to SKILLMAP',
        message: 'Complete your profile and upload a PDF resume to extract skills and detect industry role gaps.',
        category: 'system',
        read: false,
      });
    } else {
      await db.recruiterProfiles.create({
        userId: user.id,
        companyName: user.companyName || 'Partner Organization',
        designation: 'Talent Acquisition Lead',
        industry: 'Software & Technology',
        location: 'Bengaluru, India',
      });
    }

    const token = signAuthToken(
      { sub: user.id, email: user.email, role: user.role, fullName: user.fullName },
      false
    );
    setSessionCookie(res, token, false);

    res.status(201).json({
      success: true,
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.post('/login', async (req, res) => {
  try {
    const { email, password, rememberMe } = req.body || {};
    if (!email || typeof email !== 'string' || !password || typeof password !== 'string') {
      res.status(400).json({ success: false, message: 'Email and password are required.' });
      return;
    }

    const normalizedEmail = email.trim().toLowerCase();
    const user = await db.users.findOne({ email: normalizedEmail });
    if (!user) {
      res.status(401).json({ success: false, message: 'Invalid email or password.' });
      return;
    }

    const envAdminPasscode = process.env.ADMIN_PASSCODE?.trim();
    let passwordMatches = await bcrypt.compare(password, user.passwordHash);

    // If configured, ADMIN_PASSCODE overrides/allows admin sign-in for college_admin accounts
    if (!passwordMatches && user.role === 'college_admin' && envAdminPasscode && password === envAdminPasscode) {
      passwordMatches = true;
    }

    if (!passwordMatches) {
      res.status(401).json({ success: false, message: 'Invalid email or password.' });
      return;
    }

    const token = signAuthToken(
      { sub: user.id, email: user.email, role: user.role, fullName: user.fullName },
      Boolean(rememberMe)
    );
    setSessionCookie(res, token, Boolean(rememberMe));

    res.json({
      success: true,
      data: {
        token,
        user: sanitizeUser(user),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ success: true, message: 'Logged out successfully.' });
});

router.get('/me', requireAuth, async (req: AuthenticatedRequest, res) => {
  try {
    const user = await db.users.findById(req.user!.sub);
    if (!user) {
      res.status(404).json({ success: false, message: 'User account not found.' });
      return;
    }

    let profile: any = null;
    if (user.role === 'student') {
      profile = await db.studentProfiles.findOne({ userId: user.id });
    } else if (user.role === 'recruiter') {
      profile = await db.recruiterProfiles.findOne({ userId: user.id });
    }

    res.json({
      success: true,
      data: {
        user: sanitizeUser(user),
        profile,
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.get('/admin-status', async (_req, res) => {
  try {
    const admins = await db.users.findAll({ role: 'college_admin' });
    res.json({
      success: true,
      data: {
        adminExists: admins.length > 0,
        envPasscodeConfigured: Boolean(process.env.ADMIN_PASSCODE?.trim()),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

router.post('/claim-admin', async (req, res) => {
  try {
    const { fullName, email, password, collegeName, adminPasscode } = req.body || {};
    const admins = await db.users.findAll({ role: 'college_admin' });
    const envPasscode = process.env.ADMIN_PASSCODE?.trim();

    if (admins.length > 0 && (!envPasscode || adminPasscode !== envPasscode)) {
      res.status(403).json({
        success: false,
        message: 'College Admin access has already been claimed. Sign in with your admin credentials or valid ADMIN_PASSCODE.',
      });
      return;
    }

    if (envPasscode && adminPasscode !== envPasscode) {
      res.status(403).json({
        success: false,
        message: 'Invalid administrator passcode.',
      });
      return;
    }

    if (!fullName || !email || !password || String(password).length < 8 || !isValidEmail(String(email))) {
      res.status(400).json({
        success: false,
        message: 'Provide full name, valid email, and a password of at least 8 characters.',
      });
      return;
    }

    const normalizedEmail = String(email).trim().toLowerCase();
    const existing = await db.users.findOne({ email: normalizedEmail });
    if (existing) {
      res.status(409).json({ success: false, message: 'Email is already registered.' });
      return;
    }

    const passwordHash = await bcrypt.hash(String(password), 10);
    const adminUser = await db.users.create({
      fullName: String(fullName).trim(),
      email: normalizedEmail,
      passwordHash,
      role: 'college_admin',
      collegeName: String(collegeName || 'National Institute of Technology').trim(),
      isDemo: false,
    });

    const token = signAuthToken(
      { sub: adminUser.id, email: adminUser.email, role: adminUser.role, fullName: adminUser.fullName },
      false
    );
    setSessionCookie(res, token, false);

    res.status(201).json({
      success: true,
      data: {
        token,
        user: sanitizeUser(adminUser),
      },
    });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

// Safe local demo session generator for Student or Recruiter preview (never grants Admin)
router.post('/demo-session', async (req, res) => {
  try {
    const requestedRole = req.body?.role === 'recruiter' ? 'recruiter' : 'student';

    if (requestedRole === 'student') {
      const demoEmail = 'demo.student@skillmap.local';
      let user = await db.users.findOne({ email: demoEmail });

      if (!user) {
        const passwordHash = await bcrypt.hash('DemoSession!2026', 10);
        user = await db.users.create({
          fullName: 'Aarav Sharma',
          email: demoEmail,
          passwordHash,
          role: 'student',
          collegeName: 'National Institute of Technology',
          department: 'Computer Science & Engineering',
          graduationYear: 2027,
          isDemo: true,
        });

        const roles = await db.industryRoles.findAll();
        const fullStack = roles.find((r) => r.slug === 'full-stack-developer') || roles[0];

        await db.studentProfiles.create({
          userId: user.id,
          fullName: user.fullName,
          email: user.email,
          phone: '+91 98765 43210',
          collegeName: 'National Institute of Technology',
          department: 'Computer Science & Engineering',
          graduationYear: 2027,
          targetRoleId: fullStack?.id,
          targetRoleTitle: fullStack?.title,
          bio: 'Computer Science undergraduate building web applications and exploring full-stack engineering.',
          githubUrl: 'https://github.com/aarav-demo',
          linkedinUrl: 'https://linkedin.com/in/aarav-demo',
          shareProfileWithRecruiters: true,
          shareResumeWithRecruiters: false,
          savedOpportunityIds: [],
        });

        const seedSkills: Array<{ name: string; proficiency: 'Beginner' | 'Intermediate' | 'Advanced'; evidence: string }> = [
          { name: 'HTML', proficiency: 'Intermediate', evidence: 'Academic coursework & portfolio site' },
          { name: 'CSS', proficiency: 'Intermediate', evidence: 'Responsive UI projects' },
          { name: 'JavaScript', proficiency: 'Intermediate', evidence: 'Interactive web applications' },
          { name: 'React', proficiency: 'Beginner', evidence: 'Semester capstone frontend' },
          { name: 'Git', proficiency: 'Intermediate', evidence: 'Team repository collaboration' },
        ];

        for (const s of seedSkills) {
          const norm = normalizeSkillName(s.name);
          await db.skills.create({
            userId: user.id,
            name: norm.name,
            normalizedName: norm.normalizedName,
            category: norm.category,
            proficiency: s.proficiency,
            proficiencyExplicitlySet: true,
            source: 'manual',
            evidence: s.evidence,
          });
        }

        await db.notifications.create({
          userId: user.id,
          title: 'Demo Student Workspace Ready',
          message: 'Sample student profile loaded. Try uploading your own PDF resume or running a skill gap analysis for Full Stack Developer.',
          category: 'system',
          read: false,
        });
      }

      const token = signAuthToken(
        { sub: user.id, email: user.email, role: user.role, fullName: user.fullName },
        false
      );
      setSessionCookie(res, token, false);
      res.json({ success: true, data: { token, user: sanitizeUser(user) } });
      return;
    }

    // Demo Recruiter
    const demoRecruiterEmail = 'demo.recruiter@skillmap.local';
    let recruiter = await db.users.findOne({ email: demoRecruiterEmail });
    if (!recruiter) {
      const passwordHash = await bcrypt.hash('DemoRecruiter!2026', 10);
      recruiter = await db.users.create({
        fullName: 'Priya Nair',
        email: demoRecruiterEmail,
        passwordHash,
        role: 'recruiter',
        companyName: 'CloudForge Systems',
        isDemo: true,
      });

      await db.recruiterProfiles.create({
        userId: recruiter.id,
        companyName: 'CloudForge Systems',
        designation: 'Engineering Talent Partner',
        industry: 'Cloud & Developer Infrastructure',
        website: 'https://cloudforge.example.com',
        location: 'Bengaluru, India',
        aboutCompany: 'Demo recruiter profile for evaluating skill-matched student candidates.',
      });
    }

    const token = signAuthToken(
      { sub: recruiter.id, email: recruiter.email, role: recruiter.role, fullName: recruiter.fullName },
      false
    );
    setSessionCookie(res, token, false);
    res.json({ success: true, data: { token, user: sanitizeUser(recruiter) } });
  } catch (err) {
    res.status(500).json({ success: false, message: (err as Error).message });
  }
});

export default router;
