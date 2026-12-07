import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, Download, ShieldAlert, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  apiFetch,
  formatCurrencyINR,
  formatShortDate,
  formatStatusLabel,
} from '../lib/api.js';

export function AdminPanelPage({ onNavigate }) {
  const { firebaseUser, isAdmin, loading: authLoading } = useAuth();
  const [tab, setTab] = useState('employers');
  const [overview, setOverview] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);

  const loadOverview = useCallback(async () => {
    if (!firebaseUser || !isAdmin) {
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const data = await apiFetch('/api/admin/overview', {}, true);
      setOverview(data);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load admin console.');
    } finally {
      setLoading(false);
    }
  }, [firebaseUser, isAdmin]);

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  const handleEmployerStatus = async (employerId, status) => {
    setError(null);
    setNotice(null);
    try {
      await apiFetch(
        `/api/admin/employers/${employerId}/status`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status }),
        },
        true
      );
      setNotice(`Workshop status updated to ${formatStatusLabel(status)}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update employer.');
    }
  };

  const handleJobModeration = async (jobId, moderationStatus) => {
    setError(null);
    setNotice(null);
    try {
      await apiFetch(
        `/api/admin/jobs/${jobId}/moderation`,
        {
          method: 'PATCH',
          body: JSON.stringify({ moderationStatus }),
        },
        true
      );
      setNotice(`Job posting status set to ${formatStatusLabel(moderationStatus)}.`);
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to moderate job.');
    }
  };

  const handleDeleteJob = async (jobId) => {
    setError(null);
    setNotice(null);
    try {
      await apiFetch(`/api/admin/jobs/${jobId}`, { method: 'DELETE' }, true);
      setNotice('Job posting permanently deleted.');
      await loadOverview();
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete job.');
    }
  };

  const handleDownloadCsv = () => {
    if (!overview) return;
    const headers = [
      'Trade',
      'Active_Openings',
      'Total_Vacancies',
      'Applications',
      'Shortlisted_Or_Selected',
    ];
    const rows = overview.tradeAnalytics.map((r) => [
      `"${r.trade}"`,
      r.jobCount,
      r.vacancies,
      r.applicationCount,
      r.shortlistedCount,
    ]);
    const csv = [headers.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'kaushalsetu_trade_analytics.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (authLoading || loading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-56 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </main>
    );
  }

  if (!firebaseUser) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Admin Management Console
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with the platform administrator account to approve employers, moderate
            listings, and view placement analytics.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/login?next=/admin')}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
          >
            Sign In
          </button>
        </div>
      </main>
    );
  }

  if (!isAdmin) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <ShieldAlert className="w-9 h-9 text-amber-600 mx-auto" aria-hidden="true" />
          <h1 className="mt-3 font-display text-2xl font-bold text-slate-900">
            Administrator Privileges Required
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            This management console is restricted to authorized KaushalSetu administrators.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/jobs')}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
          >
            Return to Job Directory
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-blue-700">Platform Governance & Analytics</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
            Admin Management Console
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Verify employer registrations, moderate apprenticeship postings, and audit placement
            KPIs.
          </p>
        </div>

        <button
          type="button"
          onClick={handleDownloadCsv}
          className="px-4 py-2.5 text-xs font-semibold text-slate-900 bg-white hover:bg-slate-50 border border-slate-300 rounded-md inline-flex items-center gap-2 whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          <Download className="w-3.5 h-3.5" aria-hidden="true" />
          <span>Download CSV Report</span>
        </button>
      </div>

      {overview && (
        <div className="bg-white border border-slate-200 rounded-lg p-5 mb-8 grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-6">
          <div>
            <p className="text-xs text-slate-500">Registered Students</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {overview.kpis.registeredStudents}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Active Job Listings</p>
            <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
              {overview.kpis.activeJobs}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Job Application Rate</p>
            <p className="mt-1 font-mono text-2xl font-bold text-blue-700 tabular-nums">
              {overview.kpis.applicationRate}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Employer Engagement</p>
            <p className="mt-1 font-mono text-2xl font-bold text-blue-700 tabular-nums">
              {overview.kpis.employerEngagementRate}%
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Shortlisted & Completed</p>
            <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
              {overview.kpis.shortlistedOrSelected}
            </p>
          </div>
          <div>
            <p className="text-xs text-slate-500">Pending Approvals</p>
            <p className="mt-1 font-mono text-2xl font-bold text-amber-700 tabular-nums">
              {overview.kpis.pendingEmployers}
            </p>
          </div>
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit mb-6">
        <button
          type="button"
          onClick={() => setTab('employers')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            tab === 'employers'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Employer Approvals ({overview?.employers.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setTab('jobs')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            tab === 'jobs'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Job Moderation ({overview?.jobs.length ?? 0})
        </button>
        <button
          type="button"
          onClick={() => setTab('analytics')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            tab === 'analytics'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Trade Analytics
        </button>
        <button
          type="button"
          onClick={() => setTab('users')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            tab === 'users'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Users & Audit Log
        </button>
      </div>

      {notice && (
        <div className="mb-6 p-3.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          <span>{notice}</span>
        </div>
      )}
      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-800">
          {error}
        </div>
      )}

      {overview && tab === 'employers' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Workshop / Factory</th>
                <th className="py-3 px-4">NAPS / Reg Code</th>
                <th className="py-3 px-4">Location</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-4 text-right">Jobs</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {overview.employers.map((emp) => (
                <tr key={emp.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{emp.companyName}</p>
                    <p className="text-xs text-slate-500">{emp.industryType}</p>
                  </td>
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-700">
                    {emp.registrationCode}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    {emp.city}, {emp.state}
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-600">
                    <p>{emp.contactPerson}</p>
                    <p className="font-mono text-slate-500">{emp.contactPhone}</p>
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                    {emp.jobCount}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold">
                    <span
                      className={
                        emp.approvalStatus === 'approved'
                          ? 'text-emerald-700'
                          : emp.approvalStatus === 'rejected'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }
                    >
                      {formatStatusLabel(emp.approvalStatus)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                    {emp.approvalStatus !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => void handleEmployerStatus(emp.id, 'approved')}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-emerald-700 hover:bg-emerald-800 rounded-md"
                      >
                        Approve
                      </button>
                    )}
                    {emp.approvalStatus !== 'rejected' && (
                      <button
                        type="button"
                        onClick={() => void handleEmployerStatus(emp.id, 'rejected')}
                        className="px-3 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md"
                      >
                        Decline
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {overview && tab === 'jobs' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Job Title & Workshop</th>
                <th className="py-3 px-4">Trade</th>
                <th className="py-3 px-4 text-right">Stipend</th>
                <th className="py-3 px-4 text-right">Apps</th>
                <th className="py-3 px-4">Moderation</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {overview.jobs.map((job) => (
                <tr key={job.id} className="hover:bg-slate-50">
                  <td className="py-3.5 px-4 font-mono text-xs text-slate-700">
                    {job.jobCode}
                  </td>
                  <td className="py-3.5 px-4">
                    <p className="font-semibold text-slate-900">{job.title}</p>
                    <p className="text-xs text-slate-500">
                      {job.companyName} · {job.location}
                    </p>
                  </td>
                  <td className="py-3.5 px-4 text-xs text-slate-700">{job.tradeRequired}</td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                    {formatCurrencyINR(job.stipendMonthly)}
                  </td>
                  <td className="py-3.5 px-4 text-right font-mono text-xs tabular-nums">
                    {job.applicantCount}
                  </td>
                  <td className="py-3.5 px-4 text-xs font-semibold">
                    <span
                      className={
                        job.moderationStatus === 'approved'
                          ? 'text-emerald-700'
                          : job.moderationStatus === 'removed'
                          ? 'text-red-700'
                          : 'text-amber-700'
                      }
                    >
                      {formatStatusLabel(job.moderationStatus)}
                    </span>
                  </td>
                  <td className="py-3.5 px-4 text-right space-x-2 whitespace-nowrap">
                    {job.moderationStatus !== 'approved' && (
                      <button
                        type="button"
                        onClick={() => void handleJobModeration(job.id, 'approved')}
                        className="px-3 py-1.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
                      >
                        Approve
                      </button>
                    )}
                    {job.moderationStatus !== 'removed' && (
                      <button
                        type="button"
                        onClick={() => void handleJobModeration(job.id, 'removed')}
                        className="px-3 py-1.5 text-xs font-semibold text-amber-800 bg-amber-50 hover:bg-amber-100 border border-amber-200 rounded-md"
                      >
                        Flag & Hide
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleDeleteJob(job.id)}
                      className="px-2.5 py-1.5 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md inline-flex items-center gap-1"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Delete</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {overview && tab === 'analytics' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-x-auto">
          <div className="px-6 py-4 border-b border-slate-200">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Trade-Wise Demand & Placement Analytics
            </h2>
          </div>
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 text-xs font-semibold text-slate-600">
                <th className="py-3 px-4">ITI Trade</th>
                <th className="py-3 px-4 text-right">Openings</th>
                <th className="py-3 px-4 text-right">Total Seats</th>
                <th className="py-3 px-4 text-right">Applications</th>
                <th className="py-3 px-4 text-right">Shortlisted / Placed</th>
                <th className="py-3 px-4 text-right">Shortlist Rate</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-sm">
              {overview.tradeAnalytics.map((row) => {
                const rate =
                  row.applicationCount > 0
                    ? Math.round((row.shortlistedCount / row.applicationCount) * 100)
                    : 0;
                return (
                  <tr key={row.trade} className="hover:bg-slate-50">
                    <td className="py-3.5 px-4 font-semibold text-slate-900">{row.trade}</td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {row.jobCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {row.vacancies}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">
                      {row.applicationCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono text-emerald-700 font-semibold tabular-nums">
                      {row.shortlistedCount}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums">{rate}%</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </section>
      )}

      {overview && tab === 'users' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Registered Accounts ({overview.users.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-200 max-h-96 overflow-y-auto">
              {overview.users.map((u) => (
                <div key={u.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {u.displayName}
                    </p>
                    <p className="text-xs font-mono text-slate-500 truncate">{u.email}</p>
                  </div>
                  <span className="text-xs font-semibold text-slate-700 capitalize shrink-0">
                    {u.role}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-5 py-4 border-b border-slate-200">
              <h2 className="font-display text-base font-semibold text-slate-900">
                Recent Applications ({overview.applications.length})
              </h2>
            </div>
            <div className="divide-y divide-slate-200 max-h-96 overflow-y-auto">
              {overview.applications.map((a) => (
                <div key={a.id} className="px-5 py-3 flex items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-sm font-semibold text-slate-900 truncate">
                      {a.applicantName} → {a.jobTitle}
                    </p>
                    <p className="text-xs text-slate-500 truncate">
                      {a.companyName} · {a.itiInstitute} · {formatShortDate(a.appliedAt)}
                    </p>
                  </div>
                  <span className="text-xs font-semibold text-blue-700 shrink-0">
                    {formatStatusLabel(a.status)}
                  </span>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}
    </main>
  );
}
