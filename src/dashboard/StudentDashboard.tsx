import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Bell,
  Bookmark,
  Briefcase,
  CheckCircle2,
  Compass,
  FileText,
  Layers,
  LayoutDashboard,
  Map as MapIcon,
  Plus,
  Send,
  Settings,
  Sparkles,
  Target,
  Trash2,
  Upload,
  User,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardShell, { type SidebarNavItem } from '../layouts/DashboardShell';
import { api } from '../services/api';
import { useAuth } from '../context/AuthContext';
import { useTheme } from '../context/ThemeContext';

type StudentTab =
  | 'overview'
  | 'profile'
  | 'resume'
  | 'skills'
  | 'industry'
  | 'gap'
  | 'roadmap'
  | 'jobs'
  | 'applications'
  | 'notifications'
  | 'settings';

const CATEGORIES = [
  'Programming Languages',
  'Frontend',
  'Backend',
  'Database',
  'AI and Data',
  'Tools',
  'Cloud and DevOps',
] as const;

const CHART_COLORS = ['#3B82F6', '#06B6D4', '#8B5CF6', '#22C55E', '#F59E0B', '#EC4899', '#64748B'];

export default function StudentDashboard() {
  const { user, refreshSession } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const [activeTab, setActiveTab] = useState<StudentTab>('overview');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [profile, setProfile] = useState<any>(null);
  const [skills, setSkills] = useState<any[]>([]);
  const [catalog, setCatalog] = useState<Array<{ name: string; category: string }>>([]);
  const [resumes, setResumes] = useState<any[]>([]);
  const [selectedResume, setSelectedResume] = useState<any>(null);
  const [roles, setRoles] = useState<any[]>([]);
  const [gapHistory, setGapHistory] = useState<any[]>([]);
  const [roadmaps, setRoadmaps] = useState<any[]>([]);
  const [opportunities, setOpportunities] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);

  // Forms & Filters
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [newSkill, setNewSkill] = useState({
    name: '',
    category: 'Programming Languages',
    proficiency: 'Beginner',
    evidence: '',
  });
  const [selectedRoleId, setSelectedRoleId] = useState<string>('');
  const [analyzingGap, setAnalyzingGap] = useState(false);

  const [jobSearch, setJobSearch] = useState('');
  const [jobLocation, setJobLocation] = useState('');
  const [jobType, setJobType] = useState<'All' | 'Internship' | 'Full-Time'>('All');
  const [jobSkillFilter, setJobSkillFilter] = useState('');
  const [applyingOppId, setApplyingOppId] = useState<string | null>(null);
  const [coverNote, setCoverNote] = useState('');

  const showNotice = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4500);
  };

  const loadAllData = useCallback(async () => {
    try {
      const [profRes, skillRes, catRes, resumeRes, roleRes, gapRes, roadRes, oppRes, appRes, notifRes] =
        await Promise.all([
          api.get('/students/profile'),
          api.get('/skills'),
          api.get('/skills/catalog'),
          api.get('/resumes'),
          api.get('/industry/roles'),
          api.get('/skill-gap/history'),
          api.get('/roadmap'),
          api.get('/opportunities/matches'),
          api.get('/applications'),
          api.get('/notifications'),
        ]);

      const prof = profRes.data.data;
      setProfile(prof);
      setSkills(skillRes.data.data);
      setCatalog(catRes.data.data);
      const resList = resumeRes.data.data;
      setResumes(resList);
      if (resList.length > 0 && !selectedResume) setSelectedResume(resList[0]);
      const roleList = roleRes.data.data;
      setRoles(roleList);
      setSelectedRoleId((prev) => prev || prof?.targetRoleId || roleList[0]?.id || '');
      setGapHistory(gapRes.data.data);
      setRoadmaps(roadRes.data.data);
      setOpportunities(oppRes.data.data);
      setApplications(appRes.data.data);
      setNotifications(notifRes.data.data);
    } catch (err) {
      showNotice('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadAllData();
  }, [loadAllData]);

  const unreadCount = notifications.filter((n) => !n.read).length;
  const latestGap = gapHistory[0] || null;
  const activeRoadmap = roadmaps.find((r) => r.roleId === (profile?.targetRoleId || selectedRoleId)) || roadmaps[0] || null;

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'profile', label: 'My Profile', icon: User },
    { id: 'resume', label: 'Resume Analyzer', icon: FileText },
    { id: 'skills', label: 'My Skills', icon: Layers, badgeCount: skills.length },
    { id: 'industry', label: 'Industry Mapping', icon: Compass },
    { id: 'gap', label: 'Skill Gap Analysis', icon: Target },
    { id: 'roadmap', label: 'Learning Roadmap', icon: MapIcon },
    { id: 'jobs', label: 'Jobs & Internships', icon: Briefcase },
    { id: 'applications', label: 'Applications', icon: Send, badgeCount: applications.length },
    { id: 'notifications', label: 'Notifications', icon: Bell, badgeCount: unreadCount },
    { id: 'settings', label: 'Settings', icon: Settings },
  ];

  // Derived Charts Data from real user records
  const categoryChartData = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of skills) {
      map.set(s.category, (map.get(s.category) || 0) + 1);
    }
    return Array.from(map.entries()).map(([name, count]) => ({ name, count }));
  }, [skills]);

  const proficiencyChartData = useMemo(() => {
    const counts = { Beginner: 0, Intermediate: 0, Advanced: 0 };
    for (const s of skills) {
      if (s.proficiency in counts) counts[s.proficiency as keyof typeof counts] += 1;
    }
    return [
      { level: 'Beginner', count: counts.Beginner },
      { level: 'Intermediate', count: counts.Intermediate },
      { level: 'Advanced', count: counts.Advanced },
    ];
  }, [skills]);

  const matchedRolesCount = useMemo(() => {
    const owned = new Set(skills.map((s) => s.normalizedName));
    return roles.filter((r) => {
      const matched = r.requiredSkills.filter((req: any) => owned.has(req.name.toLowerCase())).length;
      return r.requiredSkills.length > 0 && matched / r.requiredSkills.length >= 0.5;
    }).length;
  }, [skills, roles]);

  const strongOpportunitiesCount = opportunities.filter((o) => o.matchPercent >= 60).length;

  // Handlers
  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.put('/students/profile', profile);
      setProfile(res.data.data);
      await refreshSession();
      showNotice('success', 'Student profile saved.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleResumeUpload = async (file: File | undefined) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith('.pdf') && file.type !== 'application/pdf') {
      showNotice('error', 'Only PDF resume files are accepted.');
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      showNotice('error', 'File exceeds the 5 MB limit.');
      return;
    }

    const formData = new FormData();
    formData.append('resume', file);
    setUploading(true);
    setUploadProgress(15);

    try {
      const res = await api.post('/resumes/upload', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
        onUploadProgress: (evt) => {
          if (evt.total) {
            setUploadProgress(Math.min(90, Math.round((evt.loaded / evt.total) * 100)));
          }
        },
      });
      setUploadProgress(100);
      const uploaded = res.data.data.resume;
      setSelectedResume(uploaded);
      await loadAllData();
      showNotice(
        'success',
        `Resume analyzed (${uploaded.detectedSkills.length} skills detected, ${res.data.data.addedSkillsCount} newly added).`
      );
    } catch (err) {
      showNotice('error', (err as Error).message);
    } finally {
      setUploading(false);
      setTimeout(() => setUploadProgress(0), 600);
    }
  };

  const handleDeleteResume = async (id: string) => {
    try {
      await api.delete(`/resumes/${id}`);
      if (selectedResume?.id === id) setSelectedResume(null);
      await loadAllData();
      showNotice('success', 'Resume deleted.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleAddSkill = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/skills', newSkill);
      setNewSkill({ name: '', category: 'Programming Languages', proficiency: 'Beginner', evidence: '' });
      await loadAllData();
      showNotice('success', 'Skill added to your inventory.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleUpdateSkillProficiency = async (id: string, proficiency: string) => {
    try {
      await api.put(`/skills/${id}`, { proficiency });
      await loadAllData();
      showNotice('success', 'Skill proficiency updated.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleDeleteSkill = async (id: string) => {
    try {
      await api.delete(`/skills/${id}`);
      await loadAllData();
      showNotice('success', 'Skill removed.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleRunSkillGap = async (roleIdOverride?: string) => {
    const targetId = roleIdOverride || selectedRoleId;
    if (!targetId) return;
    setAnalyzingGap(true);
    try {
      await api.post('/skill-gap/analyze', { roleId: targetId });
      setSelectedRoleId(targetId);
      await loadAllData();
      setActiveTab('gap');
      showNotice('success', 'Skill gap evaluated and personalized learning roadmap updated.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    } finally {
      setAnalyzingGap(false);
    }
  };

  const handleToggleRoadmapStep = async (roadmapId: string, stepId: string, completed: boolean) => {
    try {
      const res = await api.put(`/roadmap/${roadmapId}/progress`, { stepId, completed });
      setRoadmaps((prev) => prev.map((r) => (r.id === roadmapId ? res.data.data : r)));
      showNotice('success', completed ? 'Lesson marked completed.' : 'Lesson marked incomplete.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleToggleSaveOpp = async (oppId: string) => {
    try {
      await api.post(`/opportunities/${oppId}/save`);
      await loadAllData();
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleSubmitApplication = async (oppId: string) => {
    try {
      await api.post('/applications', { opportunityId: oppId, coverNote });
      setApplyingOppId(null);
      setCoverNote('');
      await loadAllData();
      showNotice('success', 'Application submitted successfully.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleMarkNotificationRead = async (id?: string) => {
    try {
      if (id) await api.put(`/notifications/${id}/read`);
      else await api.put('/notifications/read-all');
      await loadAllData();
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const filteredOpportunities = opportunities.filter((opp) => {
    if (jobType !== 'All' && opp.type !== jobType) return false;
    if (jobSearch && !`${opp.title} ${opp.company}`.toLowerCase().includes(jobSearch.toLowerCase())) return false;
    if (jobLocation && !`${opp.location} ${opp.workMode}`.toLowerCase().includes(jobLocation.toLowerCase()))
      return false;
    if (
      jobSkillFilter &&
      !opp.requiredSkills.some((s: string) => s.toLowerCase().includes(jobSkillFilter.toLowerCase()))
    )
      return false;
    return true;
  });

  if (loading) {
    return (
      <DashboardShell
        workspaceTitle="Student Workspace"
        navItems={navItems}
        activeTab={activeTab}
        onTabChange={(id) => setActiveTab(id as StudentTab)}
      >
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {[1, 2, 3, 4, 5, 6].map((i) => (
            <div
              key={i}
              className="h-28 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] animate-pulse"
            />
          ))}
        </div>
      </DashboardShell>
    );
  }

  return (
    <DashboardShell
      workspaceTitle="Student Workspace"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as StudentTab)}
      headerAction={
        <button
          type="button"
          onClick={() => setActiveTab('resume')}
          className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Upload className="w-3.5 h-3.5" />
          Upload Resume
        </button>
      }
    >
      {toast && (
        <div
          className={`mb-5 rounded-lg border px-4 py-3 text-xs font-medium ${
            toast.type === 'success'
              ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
              : 'border-red-500/40 bg-red-500/10 text-red-700 dark:text-red-300'
          }`}
        >
          {toast.msg}
        </div>
      )}

      {/* 1. OVERVIEW */}
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <p className="text-xs font-medium text-blue-600 dark:text-[#06B6D4]">
                {profile?.collegeName} · {profile?.department} · Class of {profile?.graduationYear}
              </p>
              <h1 className="text-2xl font-bold mt-1">Welcome back, {user?.fullName}</h1>
              <p className="text-sm text-slate-600 dark:text-[#94A3B8] mt-1">
                Target Career Role:{' '}
                <span className="font-semibold text-slate-900 dark:text-white">
                  {profile?.targetRoleTitle || 'Select a target role in Industry Mapping'}
                </span>
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={() => handleRunSkillGap()}
                disabled={analyzingGap}
                className="rounded-lg bg-[#3B82F6] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                {analyzingGap ? 'Analyzing...' : 'Run Skill Gap Analysis'}
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('roadmap')}
                className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold hover:border-blue-500 transition-colors cursor-pointer whitespace-nowrap"
              >
                Open Roadmap
              </button>
            </div>
          </div>

          {/* 6 Real KPI Widgets */}
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Total Skills</p>
              <p className="mt-2 text-2xl font-bold font-mono tabular-nums">{skills.length}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Role Match Score</p>
              <p className="mt-2 text-2xl font-bold font-mono text-[#3B82F6] tabular-nums">
                {latestGap ? `${latestGap.weightedMatchPercent}%` : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Matched Roles</p>
              <p className="mt-2 text-2xl font-bold font-mono text-[#06B6D4] tabular-nums">{matchedRolesCount}</p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Missing Skills</p>
              <p className="mt-2 text-2xl font-bold font-mono text-[#F59E0B] tabular-nums">
                {latestGap ? latestGap.missingSkills.length : '—'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Learning Progress</p>
              <p className="mt-2 text-2xl font-bold font-mono text-[#22C55E] tabular-nums">
                {activeRoadmap ? `${activeRoadmap.progressPercent}%` : '0%'}
              </p>
            </div>
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Strong Matches</p>
              <p className="mt-2 text-2xl font-bold font-mono tabular-nums">{strongOpportunitiesCount}</p>
            </div>
          </div>

          {/* Charts */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
              <h2 className="text-sm font-semibold mb-4">Skill Distribution by Category</h2>
              {categoryChartData.length === 0 ? (
                <div className="h-56 flex flex-col items-center justify-center text-xs text-slate-500 dark:text-[#94A3B8]">
                  <p>No skills logged yet. Upload a PDF resume or add skills manually.</p>
                </div>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={categoryChartData}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" opacity={0.3} />
                      <XAxis dataKey="name" tick={{ fontSize: 11, fill: '#94A3B8' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#111827',
                          borderColor: '#334155',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#3B82F6" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
              <h2 className="text-sm font-semibold mb-4">Technical Proficiency Breakdown</h2>
              {skills.length === 0 ? (
                <div className="h-56 flex flex-col items-center justify-center text-xs text-slate-500 dark:text-[#94A3B8]">
                  <p>Add skills to visualize proficiency distribution.</p>
                </div>
              ) : (
                <div className="h-60">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={proficiencyChartData}
                        dataKey="count"
                        nameKey="level"
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={82}
                        paddingAngle={3}
                      >
                        {proficiencyChartData.map((_, idx) => (
                          <Cell key={idx} fill={CHART_COLORS[idx % CHART_COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#111827',
                          borderColor: '#334155',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
              <div className="flex items-center justify-center gap-6 text-xs text-slate-500 dark:text-[#94A3B8] mt-2">
                {proficiencyChartData.map((p, i) => (
                  <span key={p.level} className="font-mono tabular-nums">
                    <span style={{ color: CHART_COLORS[i] }}>■</span> {p.level}: {p.count}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Recent Analysis & Upcoming Learning Goals */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Recent Resume Analysis</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('resume')}
                  className="text-xs font-medium text-blue-600 dark:text-[#3B82F6] hover:underline cursor-pointer"
                >
                  Open Analyzer
                </button>
              </div>
              {resumes.length === 0 ? (
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  No resume uploaded yet. Upload a PDF resume to automatically detect skills and projects.
                </p>
              ) : (
                <div className="space-y-2 text-xs">
                  <p className="font-semibold text-sm">{resumes[0].fileName}</p>
                  <p className="text-slate-500 dark:text-[#94A3B8]">
                    {resumes[0].detectedSkills.length} skills extracted · {resumes[0].pageCount} page(s) ·{' '}
                    {resumes[0].analysisMethod}
                  </p>
                  <p className="text-slate-600 dark:text-slate-300 leading-relaxed">{resumes[0].summary}</p>
                </div>
              )}
            </div>

            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-semibold">Upcoming Learning Goals</h2>
                <button
                  type="button"
                  onClick={() => setActiveTab('roadmap')}
                  className="text-xs font-medium text-blue-600 dark:text-[#3B82F6] hover:underline cursor-pointer"
                >
                  View Full Roadmap
                </button>
              </div>
              {!activeRoadmap ? (
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                  Run a skill gap analysis to generate prioritized learning steps for your target role.
                </p>
              ) : (
                <div className="space-y-2.5">
                  {activeRoadmap.steps
                    .filter((s: any) => !s.completed)
                    .slice(0, 3)
                    .map((step: any) => (
                      <div
                        key={step.id}
                        className="flex items-center justify-between gap-3 rounded-lg bg-slate-50 dark:bg-[#172033] px-3.5 py-2.5 text-xs"
                      >
                        <div className="min-w-0">
                          <p className="font-semibold truncate">{step.title}</p>
                          <p className="text-slate-500 dark:text-[#94A3B8] mt-0.5">
                            {step.skillName} · {step.priority} Priority · ~{step.estimatedHours} hrs
                          </p>
                        </div>
                        <button
                          type="button"
                          onClick={() => handleToggleRoadmapStep(activeRoadmap.id, step.id, true)}
                          className="shrink-0 rounded-md border border-slate-300 dark:border-slate-700 px-2.5 py-1 hover:border-emerald-500 cursor-pointer"
                        >
                          Complete
                        </button>
                      </div>
                    ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2. MY PROFILE */}
      {activeTab === 'profile' && profile && (
        <form
          onSubmit={handleSaveProfile}
          className="max-w-3xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-5"
        >
          <h2 className="text-lg font-bold">Student Profile & Recruitment Privacy</h2>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">Full Name</label>
              <input
                type="text"
                required
                value={profile.fullName || ''}
                onChange={(e) => setProfile({ ...profile, fullName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">Phone</label>
              <input
                type="text"
                value={profile.phone || ''}
                onChange={(e) => setProfile({ ...profile, phone: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">College Name</label>
              <input
                type="text"
                required
                value={profile.collegeName || ''}
                onChange={(e) => setProfile({ ...profile, collegeName: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">Department</label>
              <input
                type="text"
                required
                value={profile.department || ''}
                onChange={(e) => setProfile({ ...profile, department: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">
                Graduation Year
              </label>
              <input
                type="number"
                required
                value={profile.graduationYear || 2027}
                onChange={(e) => setProfile({ ...profile, graduationYear: Number(e.target.value) })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm font-mono"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">
                Target Career Role
              </label>
              <select
                value={profile.targetRoleId || ''}
                onChange={(e) => setProfile({ ...profile, targetRoleId: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">GitHub URL</label>
              <input
                type="url"
                value={profile.githubUrl || ''}
                onChange={(e) => setProfile({ ...profile, githubUrl: e.target.value })}
                placeholder="https://github.com/..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">
                LinkedIn URL
              </label>
              <input
                type="url"
                value={profile.linkedinUrl || ''}
                onChange={(e) => setProfile({ ...profile, linkedinUrl: e.target.value })}
                placeholder="https://linkedin.com/in/..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">
                Portfolio URL
              </label>
              <input
                type="url"
                value={profile.portfolioUrl || ''}
                onChange={(e) => setProfile({ ...profile, portfolioUrl: e.target.value })}
                placeholder="https://..."
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1.5">Bio</label>
            <textarea
              rows={3}
              value={profile.bio || ''}
              onChange={(e) => setProfile({ ...profile, bio: e.target.value })}
              className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
            />
          </div>

          <div className="pt-4 border-t border-slate-200 dark:border-slate-800 space-y-3">
            <h3 className="text-sm font-semibold">Recruiter Privacy Controls</h3>
            <label className="flex items-center gap-3 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(profile.shareProfileWithRecruiters)}
                onChange={(e) => setProfile({ ...profile, shareProfileWithRecruiters: e.target.checked })}
                className="rounded border-slate-600"
              />
              <span>Allow verified recruiters to discover my skill profile in candidate search</span>
            </label>
            <label className="flex items-center gap-3 text-xs cursor-pointer">
              <input
                type="checkbox"
                checked={Boolean(profile.shareResumeWithRecruiters)}
                onChange={(e) => setProfile({ ...profile, shareResumeWithRecruiters: e.target.checked })}
                className="rounded border-slate-600"
              />
              <span>Allow recruiters to view my extracted resume summary</span>
            </label>
          </div>

          <button
            type="submit"
            className="rounded-lg bg-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
          >
            Save Profile
          </button>
        </form>
      )}

      {/* 3. RESUME ANALYZER */}
      {activeTab === 'resume' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-white dark:bg-[#111827] p-8 text-center">
            <Upload className="w-8 h-8 mx-auto text-[#3B82F6] mb-3" />
            <h2 className="text-lg font-bold">Upload PDF Resume for Extraction & Skill Analysis</h2>
            <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-1 max-w-lg mx-auto">
              Accepts text-selectable PDF documents up to 5 MB. Extracts real text, detects normalized technical
              skills with line evidence, and reports scanned PDFs transparently.
            </p>
            <label className="mt-5 inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer">
              <span>{uploading ? 'Analyzing PDF...' : 'Select PDF Resume'}</span>
              <input
                type="file"
                accept=".pdf,application/pdf"
                disabled={uploading}
                onChange={(e) => handleResumeUpload(e.target.files?.[0])}
                className="hidden"
              />
            </label>
            {uploading && (
              <div className="mt-4 max-w-md mx-auto">
                <div className="h-2 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#3B82F6] transition-all duration-200"
                    style={{ width: `${uploadProgress}%` }}
                  />
                </div>
                <p className="mt-1.5 text-xs font-mono text-slate-400 tabular-nums">{uploadProgress}%</p>
              </div>
            )}
          </div>

          {resumes.length > 0 && (
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
              <div className="lg:col-span-4 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-3">
                <h3 className="text-sm font-semibold">Uploaded Resumes ({resumes.length})</h3>
                <div className="space-y-2">
                  {resumes.map((r) => (
                    <div
                      key={r.id}
                      className={`flex items-center justify-between gap-2 rounded-lg border p-3 text-xs cursor-pointer ${
                        selectedResume?.id === r.id
                          ? 'border-[#3B82F6] bg-blue-500/10'
                          : 'border-slate-200 dark:border-slate-800'
                      }`}
                      onClick={() => setSelectedResume(r)}
                    >
                      <div className="min-w-0">
                        <p className="font-semibold truncate">{r.fileName}</p>
                        <p className="text-slate-500 dark:text-[#94A3B8] font-mono tabular-nums mt-0.5">
                          {(r.fileSizeBytes / 1024).toFixed(1)} KB · {r.detectedSkills.length} skills
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDeleteResume(r.id);
                        }}
                        aria-label="Delete resume"
                        className="p-1.5 text-slate-400 hover:text-red-400"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              {selectedResume && (
                <div className="lg:col-span-8 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 pb-4 border-b border-slate-200 dark:border-slate-800">
                    <div>
                      <h3 className="text-lg font-bold">{selectedResume.fileName}</h3>
                      <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-0.5">
                        Method: <span className="font-mono">{selectedResume.analysisMethod}</span> · Pages:{' '}
                        <span className="font-mono tabular-nums">{selectedResume.pageCount}</span>
                      </p>
                    </div>
                  </div>

                  {selectedResume.fallbackReason && (
                    <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3.5 text-xs text-amber-700 dark:text-amber-200">
                      {selectedResume.fallbackReason}
                    </div>
                  )}

                  <div>
                    <h4 className="text-xs font-semibold text-slate-500 dark:text-[#94A3B8] mb-1.5">
                      Analysis Summary
                    </h4>
                    <p className="text-sm leading-relaxed">{selectedResume.summary}</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
                    <div className="rounded-lg bg-slate-50 dark:bg-[#172033] p-4 space-y-1.5">
                      <p className="font-semibold text-sm mb-2">Extracted Entities</p>
                      <p>Name: {selectedResume.extractedInfo?.name || 'Not identified'}</p>
                      <p>Email: {selectedResume.extractedInfo?.email || 'Not identified'}</p>
                      <p>Phone: {selectedResume.extractedInfo?.phone || 'Not identified'}</p>
                      <p>Links: {selectedResume.extractedInfo?.links?.length || 0} detected</p>
                    </div>
                    <div className="rounded-lg bg-slate-50 dark:bg-[#172033] p-4 space-y-1.5">
                      <p className="font-semibold text-sm mb-2">Missing Profile Signals</p>
                      {selectedResume.missingProfileInfo?.length === 0 ? (
                        <p className="text-emerald-500">All core contact and project sections detected.</p>
                      ) : (
                        <ul className="list-disc pl-4 space-y-1">
                          {selectedResume.missingProfileInfo.map((m: string) => (
                            <li key={m}>{m}</li>
                          ))}
                        </ul>
                      )}
                    </div>
                  </div>

                  <div>
                    <h4 className="text-sm font-semibold mb-3">
                      Detected Skills & Document Evidence ({selectedResume.detectedSkills.length})
                    </h4>
                    <div className="space-y-2">
                      {selectedResume.detectedSkills.map((sk: any) => (
                        <div
                          key={sk.name}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 px-3.5 py-2.5 text-xs"
                        >
                          <div className="flex items-center justify-between font-semibold">
                            <span>{sk.name}</span>
                            <span className="text-slate-500 dark:text-[#94A3B8]">{sk.category}</span>
                          </div>
                          <p className="mt-1 text-slate-500 dark:text-[#94A3B8] font-mono text-[11px] truncate">
                            {sk.evidence}
                          </p>
                        </div>
                      ))}
                    </div>
                  </div>

                  {selectedResume.improvementSuggestions?.length > 0 && (
                    <div>
                      <h4 className="text-sm font-semibold mb-2">Improvement Suggestions</h4>
                      <ul className="list-disc pl-5 space-y-1.5 text-xs text-slate-600 dark:text-[#94A3B8]">
                        {selectedResume.improvementSuggestions.map((s: string, i: number) => (
                          <li key={i}>{s}</li>
                        ))}
                      </ul>
                    </div>
                  )}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 4. MY SKILLS */}
      {activeTab === 'skills' && (
        <div className="space-y-6">
          <form
            onSubmit={handleAddSkill}
            className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 grid grid-cols-1 md:grid-cols-12 gap-3 items-end"
          >
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1">Skill Name</label>
              <input
                type="text"
                list="skill-catalog-options"
                required
                value={newSkill.name}
                onChange={(e) => setNewSkill({ ...newSkill, name: e.target.value })}
                placeholder="e.g. Node.js, Docker"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
              />
              <datalist id="skill-catalog-options">
                {catalog.map((c) => (
                  <option key={c.name} value={c.name} />
                ))}
              </datalist>
            </div>
            <div className="md:col-span-3">
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1">Category</label>
              <select
                value={newSkill.category}
                onChange={(e) => setNewSkill({ ...newSkill, category: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
              >
                {CATEGORIES.map((c) => (
                  <option key={c} value={c}>
                    {c}
                  </option>
                ))}
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1">Proficiency</label>
              <select
                value={newSkill.proficiency}
                onChange={(e) => setNewSkill({ ...newSkill, proficiency: e.target.value })}
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
              >
                <option value="Beginner">Beginner</option>
                <option value="Intermediate">Intermediate</option>
                <option value="Advanced">Advanced</option>
              </select>
            </div>
            <div className="md:col-span-2">
              <label className="block text-xs font-medium text-slate-500 dark:text-[#94A3B8] mb-1">Evidence</label>
              <input
                type="text"
                value={newSkill.evidence}
                onChange={(e) => setNewSkill({ ...newSkill, evidence: e.target.value })}
                placeholder="Project / Course"
                className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
              />
            </div>
            <div className="md:col-span-2">
              <button
                type="submit"
                className="w-full inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                Add Skill
              </button>
            </div>
          </form>

          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between">
              <h2 className="text-sm font-semibold">Skill Inventory ({skills.length})</h2>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                Resume-detected skills default to Beginner until you verify proficiency.
              </p>
            </div>
            {skills.length === 0 ? (
              <div className="p-8 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
                Your skill inventory is empty. Add skills above or upload a PDF resume.
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50 dark:bg-[#172033] text-slate-500 dark:text-[#94A3B8]">
                    <tr>
                      <th className="px-4 py-3 font-medium">Skill</th>
                      <th className="px-4 py-3 font-medium">Category</th>
                      <th className="px-4 py-3 font-medium">Source & Evidence</th>
                      <th className="px-4 py-3 font-medium">Proficiency</th>
                      <th className="px-4 py-3 font-medium text-right">Action</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                    {skills.map((s) => (
                      <tr key={s.id} className="hover:bg-slate-50 dark:hover:bg-[#172033]/50">
                        <td className="px-4 py-3 font-semibold text-sm">{s.name}</td>
                        <td className="px-4 py-3 text-slate-500 dark:text-[#94A3B8]">{s.category}</td>
                        <td className="px-4 py-3 max-w-xs truncate text-slate-500 dark:text-[#94A3B8]">
                          {s.source} · {s.evidence}
                        </td>
                        <td className="px-4 py-3">
                          <select
                            value={s.proficiency}
                            onChange={(e) => handleUpdateSkillProficiency(s.id, e.target.value)}
                            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-2.5 py-1 text-xs"
                          >
                            <option value="Beginner">Beginner</option>
                            <option value="Intermediate">Intermediate</option>
                            <option value="Advanced">Advanced</option>
                          </select>
                        </td>
                        <td className="px-4 py-3 text-right">
                          <button
                            type="button"
                            onClick={() => handleDeleteSkill(s.id)}
                            aria-label={`Remove ${s.name}`}
                            className="p-1.5 text-slate-400 hover:text-red-400 cursor-pointer"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 5. INDUSTRY MAPPING */}
      {activeTab === 'industry' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          {roles.map((role) => {
            const owned = new Set(skills.map((s) => s.normalizedName));
            const matchedCount = role.requiredSkills.filter((req: any) =>
              owned.has(req.name.toLowerCase())
            ).length;
            const quickPct = Math.round((matchedCount / (role.requiredSkills.length || 1)) * 100);
            const isTarget = profile?.targetRoleId === role.id;

            return (
              <div
                key={role.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                        {role.experienceLevel} {isTarget ? '· Active Target Role' : ''}
                      </p>
                      <h3 className="text-lg font-bold mt-0.5">{role.title}</h3>
                    </div>
                    <span className="font-mono text-sm font-bold text-[#3B82F6] tabular-nums">{quickPct}%</span>
                  </div>
                  <p className="mt-2 text-xs text-slate-600 dark:text-[#94A3B8] leading-relaxed">
                    {role.description}
                  </p>

                  <div className="mt-4">
                    <p className="text-xs font-medium mb-2">Required Skills & Weights</p>
                    <div className="flex flex-wrap gap-1.5">
                      {role.requiredSkills.map((req: any) => {
                        const has = owned.has(req.name.toLowerCase());
                        return (
                          <span
                            key={req.name}
                            className={`rounded-md px-2.5 py-1 text-xs border ${
                              has
                                ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-700 dark:text-emerald-300'
                                : 'border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#172033] text-slate-600 dark:text-slate-300'
                            }`}
                          >
                            {req.name} · w{req.weight}
                          </span>
                        );
                      })}
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                  <span className="text-xs text-slate-500 dark:text-[#94A3B8] font-mono tabular-nums">
                    {matchedCount}/{role.requiredSkills.length} matched
                  </span>
                  <button
                    type="button"
                    onClick={() => handleRunSkillGap(role.id)}
                    className="rounded-lg bg-[#3B82F6] px-4 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                  >
                    Analyze Role Gap
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* 6. SKILL GAP ANALYSIS */}
      {activeTab === 'gap' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-wrap items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-3">
              <label className="text-xs font-medium text-slate-500 dark:text-[#94A3B8]">Target Industry Role:</label>
              <select
                value={selectedRoleId}
                onChange={(e) => setSelectedRoleId(e.target.value)}
                className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
              >
                {roles.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.title}
                  </option>
                ))}
              </select>
            </div>
            <button
              type="button"
              disabled={analyzingGap}
              onClick={() => handleRunSkillGap()}
              className="rounded-lg bg-[#3B82F6] px-5 py-2 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
            >
              {analyzingGap ? 'Evaluating...' : 'Compare & Generate Roadmap'}
            </button>
          </div>

          {!latestGap ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center text-sm text-slate-500 dark:text-[#94A3B8]">
              Select a target role and run your first Skill Gap Analysis.
            </div>
          ) : (
            <div className="space-y-6">
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Weighted Match Score</p>
                  <p className="mt-2 text-3xl font-bold font-mono text-[#3B82F6] tabular-nums">
                    {latestGap.weightedMatchPercent}%
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">{latestGap.roleTitle}</p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Unweighted Coverage</p>
                  <p className="mt-2 text-3xl font-bold font-mono text-[#06B6D4] tabular-nums">
                    {latestGap.unweightedMatchPercent}%
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">
                    {latestGap.matchedSkills.length} matched / {latestGap.matchedSkills.length + latestGap.missingSkills.length} required
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Proficiency-Adjusted Index</p>
                  <p className="mt-2 text-3xl font-bold font-mono text-[#8B5CF6] tabular-nums">
                    {latestGap.proficiencyAdjustedPercent}%
                  </p>
                  <p className="mt-1 text-xs text-slate-500 dark:text-[#94A3B8]">Reflects self-verified proficiency</p>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-2 text-xs">
                <p className="font-semibold text-sm">Explainable Calculation Breakdown</p>
                <p className="font-mono text-slate-600 dark:text-slate-300">{latestGap.formulaExplanation}</p>
                <p className="text-slate-500 dark:text-[#94A3B8]">{latestGap.readinessDisclaimer}</p>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
                  <h3 className="text-sm font-semibold text-emerald-600 dark:text-[#22C55E] mb-3">
                    Matched Required Skills ({latestGap.matchedSkills.length})
                  </h3>
                  <div className="space-y-2">
                    {latestGap.matchedSkills.map((m: any) => (
                      <div
                        key={m.name}
                        className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-[#172033] px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-semibold">{m.name}</span>
                        <span className="text-slate-500 dark:text-[#94A3B8]">
                          {m.proficiency} · {m.importance} (w{m.weight})
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5">
                  <h3 className="text-sm font-semibold text-amber-600 dark:text-[#F59E0B] mb-3">
                    Missing Priority Skills ({latestGap.missingSkills.length})
                  </h3>
                  {latestGap.missingSkills.length === 0 ? (
                    <p className="text-xs text-emerald-500">All required skills for this role are matched!</p>
                  ) : (
                    <div className="space-y-2">
                      {latestGap.missingSkills.map((m: any) => (
                        <div
                          key={m.name}
                          className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-[#172033] px-3.5 py-2.5 text-xs"
                        >
                          <span className="font-semibold">
                            #{m.priorityRank} {m.name}
                          </span>
                          <span className="text-amber-600 dark:text-amber-300">
                            {m.importance} · Weight {m.weight}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 7. LEARNING ROADMAP */}
      {activeTab === 'roadmap' && (
        <div className="space-y-6">
          {!activeRoadmap ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-10 text-center space-y-3">
              <p className="text-sm text-slate-500 dark:text-[#94A3B8]">
                No learning roadmap generated yet. Run a Skill Gap Analysis to build your personalized study plan.
              </p>
              <button
                type="button"
                onClick={() => handleRunSkillGap()}
                className="rounded-lg bg-[#3B82F6] px-5 py-2 text-xs font-semibold text-white cursor-pointer"
              >
                Generate Roadmap Now
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div>
                    <p className="text-xs text-[#06B6D4] font-medium">Personalized Learning Path</p>
                    <h2 className="text-xl font-bold mt-0.5">{activeRoadmap.roleTitle}</h2>
                  </div>
                  <div className="text-right">
                    <p className="text-2xl font-bold font-mono text-[#22C55E] tabular-nums">
                      {activeRoadmap.progressPercent}%
                    </p>
                    <p className="text-xs text-slate-500 dark:text-[#94A3B8] font-mono tabular-nums">
                      ~{activeRoadmap.totalEstimatedHours} hrs estimated total
                    </p>
                  </div>
                </div>
                <div className="h-2.5 rounded-full bg-slate-200 dark:bg-slate-800 overflow-hidden">
                  <div
                    className="h-full bg-[#22C55E] transition-all duration-300"
                    style={{ width: `${activeRoadmap.progressPercent}%` }}
                  />
                </div>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8]">{activeRoadmap.durationDisclaimer}</p>
              </div>

              <div className="space-y-3">
                {activeRoadmap.steps.map((step: any) => (
                  <div
                    key={step.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div className="flex items-start gap-3.5">
                      <input
                        type="checkbox"
                        checked={Boolean(step.completed)}
                        onChange={(e) => handleToggleRoadmapStep(activeRoadmap.id, step.id, e.target.checked)}
                        className="mt-1 h-4 w-4 rounded border-slate-600 text-[#22C55E] cursor-pointer"
                      />
                      <div>
                        <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                          Step {step.order} · {step.skillName} · {step.level} · {step.priority} Priority ·{' '}
                          {step.weeklyTarget}
                        </p>
                        <h3 className={`text-sm font-bold mt-0.5 ${step.completed ? 'line-through opacity-60' : ''}`}>
                          {step.title}
                        </h3>
                        <p className="text-xs text-slate-600 dark:text-[#94A3B8] mt-1">{step.description}</p>
                      </div>
                    </div>
                    <a
                      href={step.resourceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="shrink-0 rounded-lg border border-slate-300 dark:border-slate-700 px-3.5 py-2 text-xs font-semibold hover:border-blue-500 transition-colors whitespace-nowrap"
                    >
                      {step.resourceTitle}
                    </a>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 8. JOBS & INTERNSHIPS */}
      {activeTab === 'jobs' && (
        <div className="space-y-6">
          <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            <input
              type="text"
              placeholder="Search title or company..."
              value={jobSearch}
              onChange={(e) => setJobSearch(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Location or Remote..."
              value={jobLocation}
              onChange={(e) => setJobLocation(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
            />
            <input
              type="text"
              placeholder="Filter by skill (e.g. React)..."
              value={jobSkillFilter}
              onChange={(e) => setJobSkillFilter(e.target.value)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
            />
            <select
              value={jobType}
              onChange={(e) => setJobType(e.target.value as any)}
              className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
            >
              <option value="All">All Opportunity Types</option>
              <option value="Internship">Internship</option>
              <option value="Full-Time">Full-Time</option>
            </select>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
            {filteredOpportunities.map((opp) => (
              <div
                key={opp.id}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 flex flex-col justify-between space-y-4"
              >
                <div>
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                        {opp.company} · {opp.location} ({opp.workMode}) · {opp.type}
                      </p>
                      <h3 className="text-lg font-bold mt-0.5">{opp.title}</h3>
                    </div>
                    <span className="font-mono text-sm font-bold text-[#3B82F6] tabular-nums">
                      {opp.matchPercent}% match
                    </span>
                  </div>
                  <p className="text-xs text-slate-500 dark:text-[#06B6D4] mt-1">{opp.sourceLabel}</p>
                  <p className="text-xs text-slate-600 dark:text-[#94A3B8] mt-2 leading-relaxed">{opp.description}</p>

                  <div className="mt-4 space-y-2 text-xs">
                    <div className="flex flex-wrap gap-1.5">
                      {opp.matchedSkills.map((s: string) => (
                        <span
                          key={s}
                          className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-2 py-0.5 text-emerald-700 dark:text-emerald-300"
                        >
                          {s}
                        </span>
                      ))}
                      {opp.missingSkills.map((s: string) => (
                        <span
                          key={s}
                          className="rounded-md border border-amber-500/30 bg-amber-500/10 px-2 py-0.5 text-amber-700 dark:text-amber-300"
                        >
                          Missing: {s}
                        </span>
                      ))}
                    </div>
                  </div>
                </div>

                {applyingOppId === opp.id ? (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 space-y-2.5">
                    <textarea
                      rows={2}
                      placeholder="Optional cover note highlighting relevant projects..."
                      value={coverNote}
                      onChange={(e) => setCoverNote(e.target.value)}
                      className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-xs"
                    />
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSubmitApplication(opp.id)}
                        className="rounded-lg bg-[#3B82F6] px-4 py-1.5 text-xs font-semibold text-white cursor-pointer"
                      >
                        Confirm Application
                      </button>
                      <button
                        type="button"
                        onClick={() => setApplyingOppId(null)}
                        className="rounded-lg border border-slate-300 dark:border-slate-700 px-3 py-1.5 text-xs cursor-pointer"
                      >
                        Cancel
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-slate-200 dark:border-slate-800 flex items-center justify-between">
                    <span className="text-xs font-mono text-slate-500 dark:text-[#94A3B8]">
                      {opp.compensationRange}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleToggleSaveOpp(opp.id)}
                        className={`inline-flex items-center gap-1 rounded-lg border px-3 py-1.5 text-xs font-medium cursor-pointer ${
                          opp.isSaved
                            ? 'border-[#3B82F6] text-[#3B82F6]'
                            : 'border-slate-300 dark:border-slate-700 text-slate-500 dark:text-[#94A3B8]'
                        }`}
                      >
                        <Bookmark className="w-3.5 h-3.5" />
                        {opp.isSaved ? 'Saved' : 'Save'}
                      </button>
                      {opp.application ? (
                        <span className="text-xs font-semibold text-emerald-500">
                          {opp.application.status}
                        </span>
                      ) : (
                        <button
                          type="button"
                          onClick={() => setApplyingOppId(opp.id)}
                          className="rounded-lg bg-[#3B82F6] px-4 py-1.5 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer"
                        >
                          Apply
                        </button>
                      )}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {/* 9. APPLICATIONS */}
      {activeTab === 'applications' && (
        <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
          <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
            <h2 className="text-sm font-semibold">Application Tracker ({applications.length})</h2>
          </div>
          {applications.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 dark:text-[#94A3B8]">
              No applications submitted yet. Visit Jobs & Internships to apply to matched roles.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 dark:bg-[#172033] text-slate-500 dark:text-[#94A3B8]">
                  <tr>
                    <th className="px-4 py-3 font-medium">Role</th>
                    <th className="px-4 py-3 font-medium">Company</th>
                    <th className="px-4 py-3 font-medium">Skill Match</th>
                    <th className="px-4 py-3 font-medium">Status</th>
                    <th className="px-4 py-3 font-medium">Applied On</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                  {applications.map((a) => (
                    <tr key={a.id}>
                      <td className="px-4 py-3 font-semibold">{a.opportunityTitle}</td>
                      <td className="px-4 py-3">{a.company}</td>
                      <td className="px-4 py-3 font-mono tabular-nums">{a.matchPercentAtApply}%</td>
                      <td className="px-4 py-3 font-semibold text-[#3B82F6]">{a.status}</td>
                      <td className="px-4 py-3 font-mono tabular-nums text-slate-500">
                        {new Date(a.createdAt).toLocaleDateString()}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* 10. NOTIFICATIONS */}
      {activeTab === 'notifications' && (
        <div className="space-y-4 max-w-3xl">
          <div className="flex items-center justify-between">
            <h2 className="text-lg font-bold">Notifications</h2>
            {unreadCount > 0 && (
              <button
                type="button"
                onClick={() => handleMarkNotificationRead()}
                className="text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
              >
                Mark all as read
              </button>
            )}
          </div>
          {notifications.length === 0 ? (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center text-xs text-slate-500">
              No notifications yet.
            </div>
          ) : (
            <div className="space-y-2.5">
              {notifications.map((n) => (
                <div
                  key={n.id}
                  className={`rounded-xl border p-4 flex items-start justify-between gap-4 ${
                    n.read
                      ? 'border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] opacity-80'
                      : 'border-[#3B82F6]/50 bg-blue-50/40 dark:bg-[#172033]'
                  }`}
                >
                  <div>
                    <p className="text-sm font-semibold">{n.title}</p>
                    <p className="text-xs text-slate-600 dark:text-[#94A3B8] mt-1">{n.message}</p>
                    <p className="text-[11px] font-mono text-slate-400 mt-1.5">
                      {new Date(n.createdAt).toLocaleString()}
                    </p>
                  </div>
                  {!n.read && (
                    <button
                      type="button"
                      onClick={() => handleMarkNotificationRead(n.id)}
                      className="shrink-0 text-xs font-medium text-[#3B82F6] hover:underline cursor-pointer"
                    >
                      Mark Read
                    </button>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* 11. SETTINGS */}
      {activeTab === 'settings' && (
        <div className="max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-6">
          <h2 className="text-lg font-bold">Workspace Preferences</h2>
          <div className="flex items-center justify-between py-3 border-b border-slate-200 dark:border-slate-800">
            <div>
              <p className="text-sm font-semibold">Appearance Theme</p>
              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                Switch between Dark Mode (#080D1A) and Light Mode.
              </p>
            </div>
            <button
              type="button"
              onClick={toggleTheme}
              className="rounded-lg border border-slate-300 dark:border-slate-700 px-4 py-2 text-xs font-semibold cursor-pointer"
            >
              Active: {theme === 'dark' ? 'Dark' : 'Light'}
            </button>
          </div>

          <div className="text-xs text-slate-500 dark:text-[#94A3B8] space-y-1">
            <p>Signed in as: {user?.email}</p>
            <p>Role: Student</p>
          </div>
        </div>
      )}
    </DashboardShell>
  );
}
