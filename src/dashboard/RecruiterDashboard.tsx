import React, { useCallback, useEffect, useState } from 'react';
import {
  Briefcase,
  Building2,
  ClipboardList,
  LayoutDashboard,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import DashboardShell, { type SidebarNavItem } from '../layouts/DashboardShell';
import { api } from '../services/api';

type RecruiterTab = 'overview' | 'jobs' | 'candidates' | 'applications' | 'profile';

export default function RecruiterDashboard() {
  const [activeTab, setActiveTab] = useState<RecruiterTab>('overview');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [dashboard, setDashboard] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [candidates, setCandidates] = useState<any[]>([]);
  const [applications, setApplications] = useState<any[]>([]);

  const [candSearch, setCandSearch] = useState('');
  const [candSkill, setCandSkill] = useState('');
  const [roleSkillsInput, setRoleSkillsInput] = useState('JavaScript, React, Node.js');

  const [newJob, setNewJob] = useState({
    title: '',
    location: 'Bengaluru, India',
    workMode: 'Hybrid',
    type: 'Internship',
    experienceLevel: '0-1 years',
    compensationRange: 'INR 35,000 / month',
    description: '',
    requiredSkillsCsv: 'JavaScript, React, Node.js, Git',
    preferredSkillsCsv: 'TypeScript',
  });

  const showNotice = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    try {
      const [dashRes, candRes, appRes] = await Promise.all([
        api.get('/recruiter/dashboard'),
        api.get('/recruiter/candidates', { params: { roleSkills: roleSkillsInput } }),
        api.get('/recruiter/applications'),
      ]);
      setDashboard(dashRes.data.data);
      setProfile(dashRes.data.data.profile);
      setCandidates(candRes.data.data);
      setApplications(appRes.data.data);
    } catch (err) {
      showNotice('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, [roleSkillsInput]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.put('/recruiter/profile', profile);
      setProfile(res.data.data);
      showNotice('success', 'Recruiter company profile saved.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handlePostJob = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await api.post('/recruiter/jobs', {
        ...newJob,
        company: profile?.companyName,
        requiredSkills: newJob.requiredSkillsCsv.split(',').map((s) => s.trim()).filter(Boolean),
        preferredSkills: newJob.preferredSkillsCsv.split(',').map((s) => s.trim()).filter(Boolean),
      });
      setNewJob({
        title: '',
        location: 'Bengaluru, India',
        workMode: 'Hybrid',
        type: 'Internship',
        experienceLevel: '0-1 years',
        compensationRange: 'INR 35,000 / month',
        description: '',
        requiredSkillsCsv: 'JavaScript, React, Node.js, Git',
        preferredSkillsCsv: 'TypeScript',
      });
      await loadData();
      showNotice('success', 'Opportunity published to matched students.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleDeleteJob = async (id: string) => {
    try {
      await api.delete(`/recruiter/jobs/${id}`);
      await loadData();
      showNotice('success', 'Job listing removed.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleSearchCandidates = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const res = await api.get('/recruiter/candidates', {
        params: {
          search: candSearch,
          skill: candSkill,
          roleSkills: roleSkillsInput,
        },
      });
      setCandidates(res.data.data);
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleUpdateAppStatus = async (appId: string, status: string) => {
    try {
      await api.put(`/recruiter/applications/${appId}/status`, { status });
      await loadData();
      showNotice('success', `Application updated to ${status}.`);
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'jobs', label: 'Job Listings', icon: Briefcase, badgeCount: dashboard?.jobs?.length || 0 },
    { id: 'candidates', label: 'Candidate Search', icon: Users, badgeCount: candidates.length },
    { id: 'applications', label: 'Applications', icon: ClipboardList, badgeCount: applications.length },
    { id: 'profile', label: 'Company Profile', icon: Building2 },
  ];

  return (
    <DashboardShell
      workspaceTitle="Recruiter Portal"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as RecruiterTab)}
      headerAction={
        <button
          type="button"
          onClick={() => setActiveTab('jobs')}
          className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer whitespace-nowrap"
        >
          <Plus className="w-3.5 h-3.5" />
          Post Opportunity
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

      {loading ? (
        <div className="h-32 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] animate-pulse" />
      ) : (
        <>
          {activeTab === 'overview' && dashboard && (
            <div className="space-y-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
                <p className="text-xs font-medium text-[#06B6D4]">{profile?.companyName}</p>
                <h1 className="text-2xl font-bold mt-1">Recruiter Talent Workspace</h1>
                <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-1">
                  Discover opt-in students ranked by verified skills and manage incoming applications.
                </p>
              </div>

              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Posted Opportunities</p>
                  <p className="mt-2 text-2xl font-bold font-mono tabular-nums">{dashboard.stats.postedJobsCount}</p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Applications Received</p>
                  <p className="mt-2 text-2xl font-bold font-mono text-[#3B82F6] tabular-nums">
                    {dashboard.stats.applicationsReceived}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Shortlisted</p>
                  <p className="mt-2 text-2xl font-bold font-mono text-[#22C55E] tabular-nums">
                    {dashboard.stats.shortlistedCount}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Opt-In Candidates</p>
                  <p className="mt-2 text-2xl font-bold font-mono text-[#06B6D4] tabular-nums">
                    {dashboard.stats.visibleCandidatesCount}
                  </p>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'jobs' && (
            <div className="space-y-6">
              <form
                onSubmit={handlePostJob}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
              >
                <h2 className="text-base font-bold">Post New Job or Internship</h2>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Role Title"
                    value={newJob.title}
                    onChange={(e) => setNewJob({ ...newJob, title: e.target.value })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    required
                    placeholder="Location"
                    value={newJob.location}
                    onChange={(e) => setNewJob({ ...newJob, location: e.target.value })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  />
                  <select
                    value={newJob.type}
                    onChange={(e) => setNewJob({ ...newJob, type: e.target.value })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  >
                    <option value="Internship">Internship</option>
                    <option value="Full-Time">Full-Time</option>
                  </select>
                  <select
                    value={newJob.workMode}
                    onChange={(e) => setNewJob({ ...newJob, workMode: e.target.value })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  >
                    <option value="Hybrid">Hybrid</option>
                    <option value="Remote">Remote</option>
                    <option value="On-site">On-site</option>
                  </select>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Required skills (comma-separated)"
                    value={newJob.requiredSkillsCsv}
                    onChange={(e) => setNewJob({ ...newJob, requiredSkillsCsv: e.target.value })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  />
                  <input
                    type="text"
                    placeholder="Compensation range"
                    value={newJob.compensationRange}
                    onChange={(e) => setNewJob({ ...newJob, compensationRange: e.target.value })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  />
                </div>

                <textarea
                  rows={3}
                  required
                  placeholder="Role description and responsibilities..."
                  value={newJob.description}
                  onChange={(e) => setNewJob({ ...newJob, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                />

                <button
                  type="submit"
                  className="rounded-lg bg-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white hover:bg-blue-500 cursor-pointer"
                >
                  Publish Opportunity
                </button>
              </form>

              <div className="space-y-3">
                {(dashboard?.jobs || []).map((job: any) => (
                  <div
                    key={job.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                        {job.type} · {job.location} ({job.workMode}) · {job.status}
                      </p>
                      <h3 className="text-base font-bold mt-0.5">{job.title}</h3>
                      <p className="text-xs font-mono text-[#3B82F6] mt-1">{job.requiredSkills.join(' · ')}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteJob(job.id)}
                      aria-label="Delete job"
                      className="p-2 text-slate-400 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {activeTab === 'candidates' && (
            <div className="space-y-6">
              <form
                onSubmit={handleSearchCandidates}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 grid grid-cols-1 md:grid-cols-4 gap-3 items-end"
              >
                <div>
                  <label className="block text-xs text-slate-500 dark:text-[#94A3B8] mb-1">Search Name / Dept</label>
                  <input
                    type="text"
                    placeholder="Search opt-in students..."
                    value={candSearch}
                    onChange={(e) => setCandSearch(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-[#94A3B8] mb-1">Must Have Skill</label>
                  <input
                    type="text"
                    placeholder="e.g. React"
                    value={candSkill}
                    onChange={(e) => setCandSkill(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-[#94A3B8] mb-1">
                    Rank By Role Skills
                  </label>
                  <input
                    type="text"
                    value={roleSkillsInput}
                    onChange={(e) => setRoleSkillsInput(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
                  />
                </div>
                <button
                  type="submit"
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#3B82F6] px-4 py-2 text-sm font-semibold text-white cursor-pointer"
                >
                  <Search className="w-4 h-4" />
                  Filter Candidates
                </button>
              </form>

              <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                Privacy Guard: Only students who explicitly enabled recruiter visibility appear here. Resume summaries
                appear only when resume sharing is separately authorized.
              </p>

              {candidates.length === 0 ? (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-8 text-center text-xs text-slate-500">
                  No opt-in candidates matched your criteria.
                </div>
              ) : (
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                  {candidates.map((c) => (
                    <div
                      key={c.id}
                      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h3 className="text-base font-bold">{c.fullName}</h3>
                          <p className="text-xs text-slate-500 dark:text-[#94A3B8]">
                            {c.collegeName} · {c.department} · Class of {c.graduationYear}
                          </p>
                        </div>
                        {c.matchPercent !== null && (
                          <span className="font-mono text-sm font-bold text-[#3B82F6] tabular-nums">
                            {c.matchPercent}% match
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap gap-1.5">
                        {c.skills.map((s: any) => (
                          <span
                            key={s.name}
                            className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#172033] px-2.5 py-1 text-xs"
                          >
                            {s.name} · {s.proficiency}
                          </span>
                        ))}
                      </div>

                      <div className="pt-2 border-t border-slate-200 dark:border-slate-800 text-xs text-slate-500 dark:text-[#94A3B8]">
                        {c.resumeAuthorized ? (
                          <p className="text-emerald-600 dark:text-emerald-300">
                            Authorized Resume Summary: {c.resumeSummary}
                          </p>
                        ) : (
                          <p>Resume summary not shared by student privacy preference.</p>
                        )}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'applications' && (
            <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-200 dark:border-slate-800">
                <h2 className="text-sm font-semibold">Applicant Pipeline ({applications.length})</h2>
              </div>
              {applications.length === 0 ? (
                <div className="p-8 text-center text-xs text-slate-500">
                  No applications received for your posted listings yet.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-[#172033] text-slate-500 dark:text-[#94A3B8]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Candidate</th>
                        <th className="px-4 py-3 font-medium">Role</th>
                        <th className="px-4 py-3 font-medium">Skill Match</th>
                        <th className="px-4 py-3 font-medium">Status</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {applications.map((a) => (
                        <tr key={a.id}>
                          <td className="px-4 py-3">
                            <p className="font-semibold">{a.applicantName}</p>
                            <p className="text-slate-500">{a.applicantEmail}</p>
                          </td>
                          <td className="px-4 py-3">{a.opportunityTitle}</td>
                          <td className="px-4 py-3 font-mono tabular-nums">{a.matchPercentAtApply}%</td>
                          <td className="px-4 py-3">
                            <select
                              value={a.status}
                              onChange={(e) => handleUpdateAppStatus(a.id, e.target.value)}
                              className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-2.5 py-1 text-xs"
                            >
                              <option value="Applied">Applied</option>
                              <option value="Under Review">Under Review</option>
                              <option value="Shortlisted">Shortlisted</option>
                              <option value="Interview">Interview</option>
                              <option value="Rejected">Rejected</option>
                            </select>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {activeTab === 'profile' && profile && (
            <form
              onSubmit={handleSaveProfile}
              className="max-w-2xl rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
            >
              <h2 className="text-lg font-bold">Company Profile</h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs text-slate-500 dark:text-[#94A3B8] mb-1">Company Name</label>
                  <input
                    type="text"
                    required
                    value={profile.companyName || ''}
                    onChange={(e) => setProfile({ ...profile, companyName: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-[#94A3B8] mb-1">Designation</label>
                  <input
                    type="text"
                    value={profile.designation || ''}
                    onChange={(e) => setProfile({ ...profile, designation: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-[#94A3B8] mb-1">Industry</label>
                  <input
                    type="text"
                    value={profile.industry || ''}
                    onChange={(e) => setProfile({ ...profile, industry: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  />
                </div>
                <div>
                  <label className="block text-xs text-slate-500 dark:text-[#94A3B8] mb-1">Location</label>
                  <input
                    type="text"
                    value={profile.location || ''}
                    onChange={(e) => setProfile({ ...profile, location: e.target.value })}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  />
                </div>
              </div>
              <div>
                <label className="block text-xs text-slate-500 dark:text-[#94A3B8] mb-1">About Company</label>
                <textarea
                  rows={3}
                  value={profile.aboutCompany || ''}
                  onChange={(e) => setProfile({ ...profile, aboutCompany: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                />
              </div>
              <button
                type="submit"
                className="rounded-lg bg-[#3B82F6] px-5 py-2.5 text-sm font-semibold text-white cursor-pointer"
              >
                Save Company Profile
              </button>
            </form>
          )}
        </>
      )}
    </DashboardShell>
  );
}
