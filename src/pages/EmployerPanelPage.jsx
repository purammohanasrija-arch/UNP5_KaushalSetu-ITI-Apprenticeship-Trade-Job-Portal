import { useCallback, useEffect, useState } from 'react';
import { CheckCircle2, ExternalLink, Mail, Phone, Trash2 } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  apiFetch,
  formatCurrencyINR,
  formatShortDate,
  formatStatusLabel,
  resolveApiUrl,
} from '../lib/api.js';
import { OPPORTUNITY_TYPES, TRADES } from '../constants.js';

export function EmployerPanelPage({ onNavigate }) {
  const {
    firebaseUser,
    portalUser,
    employerProfile,
    isAdmin,
    loading: authLoading,
    refreshAccount,
    switchRole,
  } = useAuth();

  const [tab, setTab] = useState('applicants');
  const [jobs, setJobs] = useState([]);
  const [applications, setApplications] = useState([]);
  const [filterJobId, setFilterJobId] = useState('all');
  const [loadingData, setLoadingData] = useState(true);
  const [error, setError] = useState(null);
  const [notice, setNotice] = useState(null);
  const [saving, setSaving] = useState(false);

  const [companyName, setCompanyName] = useState('');
  const [industryType, setIndustryType] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [address, setAddress] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [contactEmail, setContactEmail] = useState('');
  const [registrationCode, setRegistrationCode] = useState('');
  const [description, setDescription] = useState('');

  const [jobTitle, setJobTitle] = useState('');
  const [tradeRequired, setTradeRequired] = useState(TRADES[0]);
  const [opportunityType, setOpportunityType] = useState(OPPORTUNITY_TYPES[0]);
  const [jobLocation, setJobLocation] = useState('');
  const [jobState, setJobState] = useState('');
  const [stipendMonthly, setStipendMonthly] = useState('13500');
  const [durationMonths, setDurationMonths] = useState('12');
  const [vacancies, setVacancies] = useState('4');
  const [minExperienceMonths, setMinExperienceMonths] = useState('0');
  const [qualificationRequired, setQualificationRequired] = useState('ITI (NCVT / SCVT)');
  const [shiftDetails, setShiftDetails] = useState('Day Shift (08:30 AM – 05:00 PM)');
  const [jobDescription, setJobDescription] = useState('');
  const [responsibilities, setResponsibilities] = useState('');
  const [safetyGearProvided, setSafetyGearProvided] = useState(true);

  const [statusEdits, setStatusEdits] = useState({});
  const [noteEdits, setNoteEdits] = useState({});

  const loadEmployerData = useCallback(async () => {
    if (!firebaseUser || (portalUser?.role !== 'employer' && !isAdmin)) {
      setLoadingData(false);
      return;
    }
    setLoadingData(true);
    setError(null);
    try {
      const [jobsRes, appsRes] = await Promise.all([
        apiFetch('/api/employer/jobs', {}, true),
        apiFetch('/api/employer/applications', {}, true),
      ]);
      setJobs(jobsRes.jobs);
      setApplications(appsRes.applications);

      const initialStatus = {};
      const initialNotes = {};
      for (const a of appsRes.applications) {
        initialStatus[a.id] = a.status;
        initialNotes[a.id] = a.employerNote;
      }
      setStatusEdits(initialStatus);
      setNoteEdits(initialNotes);

      if (!jobsRes.employer) {
        setTab('workshop');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load employer dashboard.');
    } finally {
      setLoadingData(false);
    }
  }, [firebaseUser, portalUser?.role, isAdmin]);

  useEffect(() => {
    void loadEmployerData();
  }, [loadEmployerData]);

  useEffect(() => {
    if (employerProfile) {
      setCompanyName(employerProfile.companyName);
      setIndustryType(employerProfile.industryType);
      setCity(employerProfile.city);
      setStateName(employerProfile.state);
      setAddress(employerProfile.address);
      setContactPerson(employerProfile.contactPerson);
      setContactPhone(employerProfile.contactPhone);
      setContactEmail(employerProfile.contactEmail);
      setRegistrationCode(employerProfile.registrationCode);
      setDescription(employerProfile.description);
      setJobLocation((prev) => prev || employerProfile.city);
      setJobState((prev) => prev || employerProfile.state);
    } else if (portalUser) {
      setContactPerson((prev) => prev || portalUser.displayName);
      setContactEmail((prev) => prev || portalUser.email);
    }
  }, [employerProfile, portalUser]);

  const handleSaveWorkshop = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(
        '/api/employer/profile',
        {
          method: 'PUT',
          body: JSON.stringify({
            companyName,
            industryType,
            city,
            state: stateName,
            address,
            contactPerson,
            contactPhone,
            contactEmail,
            registrationCode,
            description,
          }),
        },
        true
      );
      await refreshAccount();
      await loadEmployerData();
      setNotice('Workshop profile saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to save workshop profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleCreateJob = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setNotice(null);
    try {
      await apiFetch(
        '/api/employer/jobs',
        {
          method: 'POST',
          body: JSON.stringify({
            title: jobTitle,
            tradeRequired,
            opportunityType,
            location: jobLocation || city,
            state: jobState || stateName,
            stipendMonthly: Number(stipendMonthly),
            durationMonths: Number(durationMonths),
            vacancies: Number(vacancies),
            minExperienceMonths: Number(minExperienceMonths),
            qualificationRequired,
            shiftDetails,
            description: jobDescription,
            responsibilities,
            safetyGearProvided,
          }),
        },
        true
      );
      setJobTitle('');
      setJobDescription('');
      setResponsibilities('');
      await loadEmployerData();
      setNotice('Job opening published.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to post job opening.');
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteJob = async (jobId) => {
    setError(null);
    try {
      await apiFetch(`/api/employer/jobs/${jobId}`, { method: 'DELETE' }, true);
      setJobs((prev) => prev.filter((j) => j.id !== jobId));
      setNotice('Job posting removed.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to delete job.');
    }
  };

  const handleUpdateApplication = async (appId) => {
    setError(null);
    setNotice(null);
    try {
      const status = statusEdits[appId] || 'under_review';
      const employerNote = noteEdits[appId] || '';
      await apiFetch(
        `/api/employer/applications/${appId}`,
        {
          method: 'PATCH',
          body: JSON.stringify({ status, employerNote }),
        },
        true
      );
      setApplications((prev) =>
        prev.map((a) =>
          a.id === appId
            ? {
                ...a,
                status,
                employerNote,
              }
            : a
        )
      );
      setNotice('Candidate status updated.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to update applicant.');
    }
  };

  if (authLoading) {
    return (
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-48 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </main>
    );
  }

  if (!firebaseUser) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Employer & Workshop Hiring Panel
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to register your workshop or manufacturing plant, publish apprenticeship
            openings, and shortlist ITI candidates.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/login?next=/employer')}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
          >
            Sign In with Google
          </button>
        </div>
      </main>
    );
  }

  if (portalUser?.role === 'student' && !isAdmin) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Switch to Workshop Employer Mode
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account is currently active as an ITI Student. Switch to Employer mode to
            register a workshop and hire apprentices.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void switchRole('employer')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              Switch to Employer Workspace
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/student')}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 rounded-md"
            >
              Back to Student Desk
            </button>
          </div>
        </div>
      </main>
    );
  }

  const filteredApplications =
    filterJobId === 'all'
      ? applications
      : applications.filter((a) => String(a.jobId) === filterJobId);

  const shortlistedCount = applications.filter(
    (a) => a.status === 'shortlisted' || a.status === 'selected' || a.status === 'completed'
  ).length;

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <p className="text-xs font-medium text-blue-700">Employer & Workshop Management</p>
        <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
          {employerProfile ? employerProfile.companyName : 'Register Your Workshop / Factory'}
        </h1>
        <p className="mt-1 text-sm text-slate-600">
          {employerProfile
            ? `${employerProfile.industryType} · ${employerProfile.city}, ${employerProfile.state} · Reg: ${employerProfile.registrationCode}`
            : 'Complete your factory registration to publish NAPS apprenticeships and review ITI applicants.'}
        </p>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5 mb-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <p className="text-xs text-slate-500">Approval Status</p>
          <p className="mt-1 text-base font-bold text-slate-900">
            {employerProfile ? formatStatusLabel(employerProfile.approvalStatus) : 'Not Registered'}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Published Openings</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {jobs.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Total Applicants</p>
          <p className="mt-1 font-mono text-2xl font-bold text-slate-900 tabular-nums">
            {applications.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Shortlisted / Completed</p>
          <p className="mt-1 font-mono text-2xl font-bold text-emerald-700 tabular-nums">
            {shortlistedCount}
          </p>
        </div>
      </div>

      {employerProfile?.approvalStatus === 'pending' && (
        <div className="mb-6 p-4 bg-amber-50 border border-amber-200 rounded-lg text-xs text-amber-900">
          Your workshop registration is pending administrator verification. Any openings you post
          will go live automatically once an administrator approves your workshop.
        </div>
      )}

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit mb-6">
        <button
          type="button"
          onClick={() => setTab('applicants')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            tab === 'applicants'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Review Applicants ({applications.length})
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
          Post & Manage Jobs ({jobs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('workshop')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            tab === 'workshop'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Workshop Profile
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

      {tab === 'applicants' && (
        <section className="space-y-4">
          {jobs.length > 0 && (
            <div className="bg-white border border-slate-200 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <label htmlFor="emp-filter-job" className="text-xs font-semibold text-slate-700">
                Filter Candidates by Job Opening
              </label>
              <select
                id="emp-filter-job"
                value={filterJobId}
                onChange={(e) => setFilterJobId(e.target.value)}
                className="h-10 px-3 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="all">All Openings ({applications.length})</option>
                {jobs.map((j) => (
                  <option key={j.id} value={String(j.id)}>
                    {j.jobCode} — {j.title}
                  </option>
                ))}
              </select>
            </div>
          )}

          {loadingData ? (
            <div className="p-8 bg-white border border-slate-200 rounded-lg text-sm text-slate-500">
              Loading candidates...
            </div>
          ) : filteredApplications.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                No Applicants Yet
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Once ITI graduates apply to your posted roles, their certifications and contact
                details will appear here for shortlisting.
              </p>
            </div>
          ) : (
            filteredApplications.map((app) => (
              <article
                key={app.id}
                className="bg-white border border-slate-200 rounded-lg p-6 space-y-4"
              >
                <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div>
                    <p className="text-xs font-mono text-slate-500">
                      {app.jobCode} · {app.jobTitle} · Applied {formatShortDate(app.appliedAt)}
                    </p>
                    <h3 className="mt-1 font-display text-lg font-bold text-slate-900">
                      {app.applicantName}
                    </h3>
                    <p className="mt-0.5 text-sm text-slate-700">
                      {app.tradeSkill} · {app.itiInstitute} ·{' '}
                      <span className="font-mono text-xs">{app.certNumber}</span> ·{' '}
                      {app.experienceMonths} mo exp · {app.shiftPreference}
                    </p>
                    <div className="mt-2 flex flex-wrap items-center gap-4 text-xs text-blue-700">
                      <a
                        href={`tel:${app.applicantPhone}`}
                        className="inline-flex items-center gap-1 font-mono hover:underline"
                      >
                        <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                        {app.applicantPhone}
                      </a>
                      <a
                        href={`mailto:${app.applicantEmail}`}
                        className="inline-flex items-center gap-1 hover:underline"
                      >
                        <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                        {app.applicantEmail}
                      </a>
                      {app.resumeUrl && (
                        <a
                          href={resolveApiUrl(app.resumeUrl)}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 hover:underline"
                        >
                          <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                          View Resume
                        </a>
                      )}
                    </div>
                  </div>

                  <div className="text-xs font-semibold text-slate-700 shrink-0">
                    Current: {formatStatusLabel(app.status)}
                  </div>
                </div>

                <p className="text-sm text-slate-600 bg-slate-50 border border-slate-200 rounded-md p-3.5">
                  {app.coverNote}
                </p>

                <div className="pt-2 grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
                  <div className="md:col-span-3">
                    <label
                      htmlFor={`status-${app.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Decision Status
                    </label>
                    <select
                      id={`status-${app.id}`}
                      value={statusEdits[app.id] ?? app.status}
                      onChange={(e) =>
                        setStatusEdits((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                      className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm bg-white"
                    >
                      <option value="applied">Applied</option>
                      <option value="under_review">Under Review</option>
                      <option value="shortlisted">Shortlisted</option>
                      <option value="selected">Selected (Offer)</option>
                      <option value="completed">Apprenticeship Completed</option>
                      <option value="rejected">Not Selected</option>
                    </select>
                  </div>

                  <div className="md:col-span-7">
                    <label
                      htmlFor={`note-${app.id}`}
                      className="block text-xs font-semibold text-slate-700 mb-1"
                    >
                      Workshop Feedback / Trade Test Schedule Note
                    </label>
                    <input
                      id={`note-${app.id}`}
                      type="text"
                      placeholder="e.g., Invited for practical welding test on Monday 10:00 AM"
                      value={noteEdits[app.id] ?? app.employerNote}
                      onChange={(e) =>
                        setNoteEdits((prev) => ({ ...prev, [app.id]: e.target.value }))
                      }
                      className="w-full h-10 px-3 border border-slate-300 rounded-md text-sm"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <button
                      type="button"
                      onClick={() => void handleUpdateApplication(app.id)}
                      className="w-full h-10 px-4 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap"
                    >
                      Save Decision
                    </button>
                  </div>
                </div>
              </article>
            ))
          )}
        </section>
      )}

      {tab === 'jobs' && (
        <div className="space-y-8">
          <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Post a New Apprenticeship or Trade Job
            </h2>
            {!employerProfile ? (
              <p className="mt-2 text-sm text-slate-600">
                Please register your workshop profile first before posting openings.
              </p>
            ) : (
              <form onSubmit={handleCreateJob} className="mt-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="job-title"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Role Title *
                    </label>
                    <input
                      id="job-title"
                      type="text"
                      required
                      placeholder="e.g., Industrial Panel Electrician Apprentice"
                      value={jobTitle}
                      onChange={(e) => setJobTitle(e.target.value)}
                      className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="job-trade"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Required ITI Trade *
                    </label>
                    <select
                      id="job-trade"
                      value={tradeRequired}
                      onChange={(e) => setTradeRequired(e.target.value)}
                      className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm bg-white"
                    >
                      {TRADES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="job-type"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Opportunity Type *
                    </label>
                    <select
                      id="job-type"
                      value={opportunityType}
                      onChange={(e) => setOpportunityType(e.target.value)}
                      className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm bg-white"
                    >
                      {OPPORTUNITY_TYPES.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label
                        htmlFor="job-city"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Plant City *
                      </label>
                      <input
                        id="job-city"
                        type="text"
                        required
                        value={jobLocation}
                        onChange={(e) => setJobLocation(e.target.value)}
                        className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="job-state"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        State *
                      </label>
                      <input
                        id="job-state"
                        type="text"
                        required
                        value={jobState}
                        onChange={(e) => setJobState(e.target.value)}
                        className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 sm:col-span-2">
                    <div>
                      <label
                        htmlFor="job-stipend"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Monthly Stipend (₹) *
                      </label>
                      <input
                        id="job-stipend"
                        type="number"
                        min={5000}
                        max={200000}
                        required
                        value={stipendMonthly}
                        onChange={(e) => setStipendMonthly(e.target.value)}
                        className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="job-duration"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Duration (Months)
                      </label>
                      <input
                        id="job-duration"
                        type="number"
                        min={1}
                        max={60}
                        required
                        value={durationMonths}
                        onChange={(e) => setDurationMonths(e.target.value)}
                        className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="job-vacancies"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Vacancies *
                      </label>
                      <input
                        id="job-vacancies"
                        type="number"
                        min={1}
                        max={500}
                        required
                        value={vacancies}
                        onChange={(e) => setVacancies(e.target.value)}
                        className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm font-mono"
                      />
                    </div>
                    <div>
                      <label
                        htmlFor="job-exp"
                        className="block text-xs font-semibold text-slate-700 mb-1.5"
                      >
                        Min Exp (Months)
                      </label>
                      <input
                        id="job-exp"
                        type="number"
                        min={0}
                        max={120}
                        value={minExperienceMonths}
                        onChange={(e) => setMinExperienceMonths(e.target.value)}
                        className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="job-qual"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Required Qualification *
                    </label>
                    <input
                      id="job-qual"
                      type="text"
                      required
                      value={qualificationRequired}
                      onChange={(e) => setQualificationRequired(e.target.value)}
                      className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="job-shift"
                      className="block text-xs font-semibold text-slate-700 mb-1.5"
                    >
                      Shift Schedule *
                    </label>
                    <input
                      id="job-shift"
                      type="text"
                      required
                      value={shiftDetails}
                      onChange={(e) => setShiftDetails(e.target.value)}
                      className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="job-desc"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Role Description *
                  </label>
                  <textarea
                    id="job-desc"
                    rows={3}
                    required
                    value={jobDescription}
                    onChange={(e) => setJobDescription(e.target.value)}
                    placeholder="Describe the shop floor environment, machines used, and training scope."
                    className="w-full p-3 border border-slate-300 rounded-md text-sm"
                  />
                </div>

                <div>
                  <label
                    htmlFor="job-resp"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Key Shop-Floor Responsibilities *
                  </label>
                  <textarea
                    id="job-resp"
                    rows={3}
                    required
                    value={responsibilities}
                    onChange={(e) => setResponsibilities(e.target.value)}
                    placeholder="Detail daily tasks, inspection tools, and safety protocols."
                    className="w-full p-3 border border-slate-300 rounded-md text-sm"
                  />
                </div>

                <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={safetyGearProvided}
                    onChange={(e) => setSafetyGearProvided(e.target.checked)}
                    className="w-4 h-4 rounded border-slate-300 text-blue-700"
                  />
                  <span>Personal Protective Equipment (PPE) provided by workshop</span>
                </label>

                <div className="flex justify-end">
                  <button
                    type="submit"
                    disabled={saving}
                    className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md"
                  >
                    {saving ? 'Publishing...' : 'Publish Opening'}
                  </button>
                </div>
              </form>
            )}
          </section>

          <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-slate-200">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Your Posted Openings
              </h2>
            </div>
            {jobs.length === 0 ? (
              <p className="p-6 text-sm text-slate-500">No job openings posted yet.</p>
            ) : (
              <div className="divide-y divide-slate-200">
                {jobs.map((job) => (
                  <div
                    key={job.id}
                    className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                  >
                    <div>
                      <p className="text-xs font-mono text-slate-500">
                        {job.jobCode} · {job.tradeRequired} ·{' '}
                        {formatStatusLabel(job.moderationStatus || 'approved')}
                      </p>
                      <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                        {job.title}
                      </h3>
                      <p className="text-xs text-slate-600 tabular-nums">
                        {formatCurrencyINR(job.stipendMonthly)}/mo · {job.vacancies} seats ·{' '}
                        {job.applicantCount} applicants
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => void handleDeleteJob(job.id)}
                      className="px-3 py-2 text-xs font-semibold text-red-700 bg-red-50 hover:bg-red-100 border border-red-200 rounded-md inline-flex items-center gap-1.5 self-start sm:self-auto"
                    >
                      <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                      <span>Withdraw</span>
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        </div>
      )}

      {tab === 'workshop' && (
        <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-slate-900">
            Workshop / Factory Registration Details
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Verified industrial details are displayed to ITI graduates on your job postings.
          </p>

          <form onSubmit={handleSaveWorkshop} className="mt-6 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="emp-company"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Workshop / Factory Name *
                </label>
                <input
                  id="emp-company"
                  type="text"
                  required
                  value={companyName}
                  onChange={(e) => setCompanyName(e.target.value)}
                  placeholder="e.g., Bharat Precision Gears Pvt. Ltd."
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-industry"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Industry Type *
                </label>
                <input
                  id="emp-industry"
                  type="text"
                  required
                  value={industryType}
                  onChange={(e) => setIndustryType(e.target.value)}
                  placeholder="e.g., Automotive Machining / Electrical Panels"
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-city"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  City *
                </label>
                <input
                  id="emp-city"
                  type="text"
                  required
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-state"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  State *
                </label>
                <input
                  id="emp-state"
                  type="text"
                  required
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="emp-address"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Industrial Estate / Plant Address *
                </label>
                <input
                  id="emp-address"
                  type="text"
                  required
                  value={address}
                  onChange={(e) => setAddress(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-reg"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  NAPS / MSME / Factory Reg Code *
                </label>
                <input
                  id="emp-reg"
                  type="text"
                  required
                  value={registrationCode}
                  onChange={(e) => setRegistrationCode(e.target.value)}
                  placeholder="e.g., NAPS-MH-049182"
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm font-mono"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-person"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  HR / Shop Supervisor Contact Name *
                </label>
                <input
                  id="emp-person"
                  type="text"
                  required
                  value={contactPerson}
                  onChange={(e) => setContactPerson(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-phone"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Contact Phone *
                </label>
                <input
                  id="emp-phone"
                  type="tel"
                  required
                  value={contactPhone}
                  onChange={(e) => setContactPhone(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>

              <div>
                <label
                  htmlFor="emp-email"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Contact Email *
                </label>
                <input
                  id="emp-email"
                  type="email"
                  required
                  value={contactEmail}
                  onChange={(e) => setContactEmail(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="emp-desc"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Manufacturing Capabilities & Apprenticeship Culture *
              </label>
              <textarea
                id="emp-desc"
                rows={3}
                required
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                className="w-full p-3 border border-slate-300 rounded-md text-sm"
              />
            </div>

            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md"
              >
                {saving ? 'Saving Workshop...' : 'Save Workshop Profile'}
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  );
}
