import React, { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  Briefcase,
  Download,
  LayoutDashboard,
  Plus,
  Search,
  Trash2,
  Users,
} from 'lucide-react';
import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import DashboardShell, { type SidebarNavItem } from '../layouts/DashboardShell';
import { api } from '../services/api';

type AdminTab = 'overview' | 'students' | 'analytics' | 'roles';

export default function AdminDashboard() {
  const [activeTab, setActiveTab] = useState<AdminTab>('overview');
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState<{ type: 'success' | 'error'; msg: string } | null>(null);

  const [dashboard, setDashboard] = useState<any>(null);
  const [students, setStudents] = useState<any[]>([]);
  const [analytics, setAnalytics] = useState<any>(null);
  const [roles, setRoles] = useState<any[]>([]);

  const [studentSearch, setStudentSearch] = useState('');
  const [deptFilter, setDeptFilter] = useState('All');
  const [roleFilter, setRoleFilter] = useState('All');
  const [selectedStudent, setSelectedStudent] = useState<any>(null);

  const [newRole, setNewRole] = useState({
    title: '',
    description: '',
    experienceLevel: 'Entry / Intern',
    requiredSkillsCsv: 'Python, SQL, Git',
    preferredSkillsCsv: 'Docker',
  });

  const showNotice = (type: 'success' | 'error', msg: string) => {
    setToast({ type, msg });
    setTimeout(() => setToast(null), 4000);
  };

  const loadData = useCallback(async () => {
    try {
      const [dashRes, studRes, anaRes, roleRes] = await Promise.all([
        api.get('/admin/dashboard'),
        api.get('/admin/students'),
        api.get('/admin/analytics'),
        api.get('/industry/roles'),
      ]);
      setDashboard(dashRes.data.data);
      setStudents(studRes.data.data);
      setAnalytics(anaRes.data.data);
      setRoles(roleRes.data.data);
    } catch (err) {
      showNotice('error', (err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleExportCsv = async () => {
    try {
      const res = await api.get('/admin/reports/csv', { responseType: 'blob' });
      const url = window.URL.createObjectURL(new Blob([res.data]));
      const a = document.createElement('a');
      a.href = url;
      a.download = 'skillmap-cohort-report.csv';
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);
      showNotice('success', 'CSV cohort report downloaded.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleCreateRole = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const reqSkills = newRole.requiredSkillsCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean)
        .map((name) => ({ name, weight: 4, importance: 'High' }));
      const prefSkills = newRole.preferredSkillsCsv
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);

      await api.post('/industry/roles', {
        title: newRole.title,
        description: newRole.description,
        experienceLevel: newRole.experienceLevel,
        requiredSkills: reqSkills,
        preferredSkills: prefSkills,
      });

      setNewRole({
        title: '',
        description: '',
        experienceLevel: 'Entry / Intern',
        requiredSkillsCsv: 'Python, SQL, Git',
        preferredSkillsCsv: 'Docker',
      });
      await loadData();
      showNotice('success', 'Industry role requirement added.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const handleDeleteRole = async (id: string) => {
    try {
      await api.delete(`/industry/roles/${id}`);
      await loadData();
      showNotice('success', 'Industry role deleted.');
    } catch (err) {
      showNotice('error', (err as Error).message);
    }
  };

  const navItems: SidebarNavItem[] = [
    { id: 'overview', label: 'Overview', icon: LayoutDashboard },
    { id: 'students', label: 'Students Cohort', icon: Users, badgeCount: students.length },
    { id: 'analytics', label: 'Skill Analytics', icon: BarChart3 },
    { id: 'roles', label: 'Role Requirements', icon: Briefcase, badgeCount: roles.length },
  ];

  const departments = ['All', ...Array.from(new Set(students.map((s) => s.department).filter(Boolean)))];
  const targetRoles = ['All', ...Array.from(new Set(students.map((s) => s.targetRoleTitle).filter(Boolean)))];

  const filteredStudents = students.filter((s) => {
    if (deptFilter !== 'All' && s.department !== deptFilter) return false;
    if (roleFilter !== 'All' && s.targetRoleTitle !== roleFilter) return false;
    if (
      studentSearch &&
      !`${s.fullName} ${s.email} ${(s.skills || []).join(' ')}`.toLowerCase().includes(studentSearch.toLowerCase())
    ) {
      return false;
    }
    return true;
  });

  return (
    <DashboardShell
      workspaceTitle="College Admin Portal"
      navItems={navItems}
      activeTab={activeTab}
      onTabChange={(id) => setActiveTab(id as AdminTab)}
      headerAction={
        <button
          type="button"
          onClick={handleExportCsv}
          className="inline-flex items-center gap-2 rounded-lg bg-[#3B82F6] px-3.5 py-2 text-xs font-semibold text-white hover:bg-blue-500 cursor-pointer whitespace-nowrap"
        >
          <Download className="w-3.5 h-3.5" />
          Export CSV Report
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
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[1, 2, 3].map((n) => (
            <div
              key={n}
              className="h-28 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] animate-pulse"
            />
          ))}
        </div>
      ) : (
        <>
          {activeTab === 'overview' && dashboard && (
            <div className="space-y-6">
              <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Registered Students</p>
                  <p className="mt-2 text-2xl font-bold font-mono tabular-nums">{dashboard.summary.totalStudents}</p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Avg Skill Match</p>
                  <p className="mt-2 text-2xl font-bold font-mono text-[#3B82F6] tabular-nums">
                    {dashboard.summary.avgSkillMatch}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Avg Learning Progress</p>
                  <p className="mt-2 text-2xl font-bold font-mono text-[#22C55E] tabular-nums">
                    {dashboard.summary.avgRoadmapProgress}%
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Industry Roles</p>
                  <p className="mt-2 text-2xl font-bold font-mono tabular-nums">{dashboard.summary.totalRolesManaged}</p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Active Listings</p>
                  <p className="mt-2 text-2xl font-bold font-mono text-[#06B6D4] tabular-nums">
                    {dashboard.summary.activeOpportunities}
                  </p>
                </div>
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4">
                  <p className="text-xs text-slate-500 dark:text-[#94A3B8]">Skills Logged</p>
                  <p className="mt-2 text-2xl font-bold font-mono tabular-nums">{dashboard.summary.totalSkillsLogged}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
                  <h2 className="text-sm font-semibold mb-4">Most Common Student Skills</h2>
                  {dashboard.topSkills.length === 0 ? (
                    <p className="text-xs text-slate-500">No student skills logged yet.</p>
                  ) : (
                    <div className="h-60">
                      <ResponsiveContainer width="100%" height="100%">
                        <BarChart data={dashboard.topSkills}>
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
                  <h2 className="text-sm font-semibold mb-4">Department Readiness Analytics</h2>
                  {dashboard.departmentAnalytics.length === 0 ? (
                    <p className="text-xs text-slate-500">No department cohorts available yet.</p>
                  ) : (
                    <div className="space-y-3">
                      {dashboard.departmentAnalytics.map((d: any) => (
                        <div
                          key={d.department}
                          className="rounded-lg bg-slate-50 dark:bg-[#172033] p-3.5 flex items-center justify-between text-xs"
                        >
                          <div>
                            <p className="font-semibold">{d.department}</p>
                            <p className="text-slate-500 dark:text-[#94A3B8]">{d.students} student(s)</p>
                          </div>
                          <span className="font-mono font-bold text-[#06B6D4] tabular-nums">
                            {d.avgMatchPercent}% avg match
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {activeTab === 'students' && (
            <div className="space-y-5">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-4 grid grid-cols-1 md:grid-cols-3 gap-3">
                <div className="relative">
                  <Search className="w-4 h-4 absolute left-3 top-2.5 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search student or skill..."
                    value={studentSearch}
                    onChange={(e) => setStudentSearch(e.target.value)}
                    className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] pl-9 pr-3 py-2 text-sm"
                  />
                </div>
                <select
                  value={deptFilter}
                  onChange={(e) => setDeptFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
                >
                  {departments.map((d) => (
                    <option key={d} value={d}>
                      Department: {d}
                    </option>
                  ))}
                </select>
                <select
                  value={roleFilter}
                  onChange={(e) => setRoleFilter(e.target.value)}
                  className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3 py-2 text-sm"
                >
                  {targetRoles.map((r) => (
                    <option key={r} value={r}>
                      Target Role: {r}
                    </option>
                  ))}
                </select>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] overflow-hidden">
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead className="bg-slate-50 dark:bg-[#172033] text-slate-500 dark:text-[#94A3B8]">
                      <tr>
                        <th className="px-4 py-3 font-medium">Student</th>
                        <th className="px-4 py-3 font-medium">Department</th>
                        <th className="px-4 py-3 font-medium">Target Role</th>
                        <th className="px-4 py-3 font-medium">Skills</th>
                        <th className="px-4 py-3 font-medium">Match %</th>
                        <th className="px-4 py-3 font-medium">Roadmap</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-200 dark:divide-slate-800">
                      {filteredStudents.length === 0 ? (
                        <tr>
                          <td colSpan={6} className="px-4 py-8 text-center text-slate-500">
                            No students match the current filter.
                          </td>
                        </tr>
                      ) : (
                        filteredStudents.map((s) => (
                          <tr
                            key={s.id}
                            onClick={() => setSelectedStudent(s)}
                            className="hover:bg-slate-50 dark:hover:bg-[#172033]/50 cursor-pointer"
                          >
                            <td className="px-4 py-3">
                              <p className="font-semibold">{s.fullName}</p>
                              <p className="text-slate-500 dark:text-[#94A3B8]">{s.email}</p>
                            </td>
                            <td className="px-4 py-3">{s.department}</td>
                            <td className="px-4 py-3">{s.targetRoleTitle || 'Unassigned'}</td>
                            <td className="px-4 py-3 font-mono tabular-nums">{s.skillsCount}</td>
                            <td className="px-4 py-3 font-mono tabular-nums text-[#3B82F6]">
                              {s.latestMatchPercent !== null ? `${s.latestMatchPercent}%` : '—'}
                            </td>
                            <td className="px-4 py-3 font-mono tabular-nums">{s.roadmapProgressPercent}%</td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              </div>

              {selectedStudent && (
                <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 space-y-2 text-xs">
                  <div className="flex items-center justify-between">
                    <h3 className="text-sm font-bold">{selectedStudent.fullName} — Authorized Institutional View</h3>
                    <button
                      type="button"
                      onClick={() => setSelectedStudent(null)}
                      className="text-slate-400 hover:text-white cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <p className="text-slate-500 dark:text-[#94A3B8]">
                    {selectedStudent.collegeName} · {selectedStudent.department} · Class of {selectedStudent.graduationYear}
                  </p>
                  <div className="flex flex-wrap gap-1.5 pt-2">
                    {(selectedStudent.skills || []).map((sk: string) => (
                      <span
                        key={sk}
                        className="rounded-md border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#172033] px-2.5 py-1"
                      >
                        {sk}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'analytics' && analytics && (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
                <h2 className="text-sm font-semibold mb-4">Skill Inventory by Domain Category</h2>
                <div className="h-64">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={analytics.categoryDistribution}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#1E293B" opacity={0.3} />
                      <XAxis dataKey="category" tick={{ fontSize: 10, fill: '#94A3B8' }} />
                      <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: '#94A3B8' }} />
                      <Tooltip
                        contentStyle={{
                          backgroundColor: '#111827',
                          borderColor: '#334155',
                          color: '#F8FAFC',
                          fontSize: '12px',
                        }}
                      />
                      <Bar dataKey="count" fill="#06B6D4" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              </div>

              <div className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6">
                <h2 className="text-sm font-semibold mb-4">Most Frequent Missing Skills Across Cohort</h2>
                {analytics.topSkillGaps.length === 0 ? (
                  <p className="text-xs text-slate-500">No skill gap analyses have been run by students yet.</p>
                ) : (
                  <div className="space-y-2.5">
                    {analytics.topSkillGaps.map((g: any) => (
                      <div
                        key={g.skill}
                        className="flex items-center justify-between rounded-lg bg-slate-50 dark:bg-[#172033] px-3.5 py-2.5 text-xs"
                      >
                        <span className="font-semibold">{g.skill}</span>
                        <span className="font-mono text-amber-500 tabular-nums">{g.gapCount} gap occurrence(s)</span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          )}

          {activeTab === 'roles' && (
            <div className="space-y-6">
              <form
                onSubmit={handleCreateRole}
                className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-6 space-y-4"
              >
                <h2 className="text-sm font-bold">Add Industry Role Benchmark</h2>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <input
                    type="text"
                    required
                    placeholder="Role Title (e.g. Cloud Security Analyst)"
                    value={newRole.title}
                    onChange={(e) => setNewRole({ ...newRole, title: e.target.value })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  />
                  <select
                    value={newRole.experienceLevel}
                    onChange={(e) => setNewRole({ ...newRole, experienceLevel: e.target.value })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  >
                    <option value="Entry / Intern">Entry / Intern</option>
                    <option value="Junior (0-2 yrs)">Junior (0-2 yrs)</option>
                    <option value="Mid-Level (2-4 yrs)">Mid-Level (2-4 yrs)</option>
                  </select>
                  <input
                    type="text"
                    required
                    placeholder="Required skills (comma-separated)"
                    value={newRole.requiredSkillsCsv}
                    onChange={(e) => setNewRole({ ...newRole, requiredSkillsCsv: e.target.value })}
                    className="rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                  />
                </div>
                <input
                  type="text"
                  required
                  placeholder="Role Description"
                  value={newRole.description}
                  onChange={(e) => setNewRole({ ...newRole, description: e.target.value })}
                  className="w-full rounded-lg border border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-[#080D1A] px-3.5 py-2 text-sm"
                />
                <button
                  type="submit"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#3B82F6] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Create Role Benchmark
                </button>
              </form>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {roles.map((r) => (
                  <div
                    key={r.id}
                    className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-[#111827] p-5 flex items-start justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs text-slate-500 dark:text-[#94A3B8]">{r.experienceLevel}</p>
                      <h3 className="text-sm font-bold mt-0.5">{r.title}</h3>
                      <p className="text-xs text-slate-500 dark:text-[#94A3B8] mt-1">{r.description}</p>
                      <p className="text-xs font-mono text-[#3B82F6] mt-2">
                        {r.requiredSkills.map((sk: any) => sk.name).join(' · ')}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => handleDeleteRole(r.id)}
                      aria-label={`Delete ${r.title}`}
                      className="p-1.5 text-slate-400 hover:text-red-400 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </DashboardShell>
  );
}
