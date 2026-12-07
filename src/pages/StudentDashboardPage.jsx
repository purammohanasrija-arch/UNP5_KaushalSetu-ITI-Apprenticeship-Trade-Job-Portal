import { useCallback, useEffect, useState } from 'react';
import { Bell, CheckCircle2, ExternalLink, Mail, Phone, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import {
  apiFetch,
  formatCurrencyINR,
  formatShortDate,
  formatStatusLabel,
  resolveApiUrl,
  uploadResumeFile,
} from '../lib/api.js';
import { TRADES } from '../constants.js';

export function StudentDashboardPage({ onNavigate }) {
  const {
    firebaseUser,
    portalUser,
    studentProfile,
    isAdmin,
    loading: authLoading,
    refreshAccount,
    switchRole,
  } = useAuth();

  const [tab, setTab] = useState('applications');
  const [applications, setApplications] = useState([]);
  const [matchingJobs, setMatchingJobs] = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [saving, setSaving] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [error, setError] = useState(null);
  const [saveSuccess, setSaveSuccess] = useState(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [city, setCity] = useState('');
  const [stateName, setStateName] = useState('');
  const [itiInstitute, setItiInstitute] = useState('');
  const [primaryTrade, setPrimaryTrade] = useState(TRADES[0]);
  const [skillsText, setSkillsText] = useState('');
  const [certType, setCertType] = useState('NCVT');
  const [certNumber, setCertNumber] = useState('');
  const [graduationYear, setGraduationYear] = useState('2025');
  const [experienceMonths, setExperienceMonths] = useState('0');
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeSummary, setResumeSummary] = useState('');
  const [alertsEnabled, setAlertsEnabled] = useState(true);

  const loadDashboard = useCallback(async () => {
    if (!firebaseUser || (portalUser?.role !== 'student' && !isAdmin)) {
      setLoadingData(false);
      return;
    }
    setLoadingData(true);
    setError(null);
    try {
      const [profileRes, appsRes] = await Promise.all([
        apiFetch('/api/student/profile', {}, true),
        apiFetch('/api/student/applications', {}, true),
      ]);
      setApplications(appsRes.applications);
      setMatchingJobs(profileRes.matchingJobs);
      if (!profileRes.profile) {
        setTab('profile');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load student workspace.');
    } finally {
      setLoadingData(false);
    }
  }, [firebaseUser, portalUser?.role, isAdmin]);

  useEffect(() => {
    void loadDashboard();
  }, [loadDashboard]);

  useEffect(() => {
    if (studentProfile) {
      setFullName(studentProfile.fullName);
      setPhone(studentProfile.phone);
      setCity(studentProfile.city);
      setStateName(studentProfile.state);
      setItiInstitute(studentProfile.itiInstitute);
      setPrimaryTrade(studentProfile.primaryTrade);
      setSkillsText(studentProfile.skills.join(', '));
      setCertType(studentProfile.certType);
      setCertNumber(studentProfile.certNumber);
      setGraduationYear(String(studentProfile.graduationYear));
      setExperienceMonths(String(studentProfile.experienceMonths));
      setResumeUrl(studentProfile.resumeUrl);
      setResumeSummary(studentProfile.resumeSummary);
      setAlertsEnabled(studentProfile.alertsEnabled);
    } else if (portalUser) {
      setFullName((prev) => prev || portalUser.displayName);
    }
  }, [studentProfile, portalUser]);

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSaveSuccess(null);

    const skills = skillsText
      .split(',')
      .map((s) => s.trim())
      .filter((s) => s.length > 0);

    try {
      const res = await apiFetch(
        '/api/student/profile',
        {
          method: 'PUT',
          body: JSON.stringify({
            fullName,
            phone,
            city,
            state: stateName,
            itiInstitute,
            primaryTrade,
            skills,
            certType,
            certNumber,
            graduationYear: Number(graduationYear),
            experienceMonths: Number(experienceMonths) || 0,
            resumeUrl,
            resumeSummary,
            alertsEnabled,
          }),
        },
        true
      );
      setMatchingJobs(res.matchingJobs);
      await refreshAccount();
      setSaveSuccess('Your ITI trade profile and alert preferences have been saved.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to save profile.');
    } finally {
      setSaving(false);
    }
  };

  const handleResumeFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingResume(true);
    setError(null);
    setSaveSuccess(null);
    try {
      const result = await uploadResumeFile(file);
      setResumeUrl(result.url);
      setSaveSuccess('Resume / certificate uploaded. Save your profile to keep this document attached.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploadingResume(false);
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
            Student & Apprentice Desk
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in to build your NCVT/SCVT skill profile, receive trade-specific job alerts,
            and track application shortlisting.
          </p>
          <button
            type="button"
            onClick={() => onNavigate('/login?next=/student')}
            className="mt-6 px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
          >
            Sign In with Google
          </button>
        </div>
      </main>
    );
  }

  if (portalUser?.role === 'employer' && !isAdmin) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-2xl font-bold text-slate-900">
            Currently in Employer Workspace
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your account is active as a Workshop Employer. Switch to the ITI Student workspace to
            submit and track applications.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => void switchRole('student')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              Switch to Student Desk
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/employer')}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 rounded-md"
            >
              Go to Employer Panel
            </button>
          </div>
        </div>
      </main>
    );
  }

  const shortlistedCount = applications.filter(
    (a) => a.status === 'shortlisted' || a.status === 'selected' || a.status === 'completed'
  ).length;

  const statusTone = (status) => {
    switch (status) {
      case 'shortlisted':
      case 'selected':
      case 'completed':
        return 'text-emerald-700';
      case 'under_review':
        return 'text-blue-700';
      case 'rejected':
        return 'text-red-700';
      default:
        return 'text-slate-700';
    }
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
        <div>
          <p className="text-xs font-medium text-blue-700">Student & Apprentice Workspace</p>
          <h1 className="mt-1 font-display text-3xl font-bold tracking-tight text-slate-900">
            {studentProfile ? studentProfile.fullName : portalUser?.displayName || 'Student Desk'}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {studentProfile
              ? `${studentProfile.primaryTrade} · ${studentProfile.itiInstitute} · ${studentProfile.certType} ${studentProfile.certNumber}`
              : 'Complete your ITI trade profile to apply faster and unlock trade alerts.'}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('/jobs')}
          className="px-4 py-2.5 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0 self-start sm:self-auto"
        >
          Browse Open Roles
        </button>
      </div>

      <div className="bg-white border border-slate-200 rounded-lg p-5 mb-8 grid grid-cols-2 lg:grid-cols-4 gap-6">
        <div>
          <p className="text-xs text-slate-500">Applications Submitted</p>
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
        <div>
          <p className="text-xs text-slate-500">Matching Trade Alerts</p>
          <p className="mt-1 font-mono text-2xl font-bold text-blue-700 tabular-nums">
            {matchingJobs.length}
          </p>
        </div>
        <div>
          <p className="text-xs text-slate-500">Profile Status</p>
          <p className="mt-1 text-base font-semibold text-slate-900">
            {studentProfile ? 'Verified Ready' : 'Needs Setup'}
          </p>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-1 p-1 bg-slate-200/70 rounded-lg w-fit mb-6">
        <button
          type="button"
          onClick={() => setTab('applications')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            tab === 'applications'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Application Tracker ({applications.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('alerts')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            tab === 'alerts'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Trade Job Alerts ({matchingJobs.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('profile')}
          className={`px-4 py-2 text-xs font-semibold rounded-md transition-colors whitespace-nowrap shrink-0 ${
            tab === 'profile'
              ? 'bg-white text-slate-900 shadow-xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          Skill Profile & Resume
        </button>
      </div>

      {error && (
        <div className="mb-6 p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-800">
          {error}
        </div>
      )}

      {tab === 'applications' && (
        <section className="bg-white border border-slate-200 rounded-lg overflow-hidden">
          {loadingData ? (
            <div className="p-8 text-sm text-slate-500">Loading your applications...</div>
          ) : applications.length === 0 ? (
            <div className="p-10 text-center">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                No Applications Submitted Yet
              </h2>
              <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
                Explore NAPS apprenticeships and trade positions from verified workshops to submit
                your first application.
              </p>
              <button
                type="button"
                onClick={() => onNavigate('/jobs')}
                className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
              >
                Explore Open Positions
              </button>
            </div>
          ) : (
            <div className="divide-y divide-slate-200">
              {applications.map((app) => (
                <div key={app.id} className="p-6 flex flex-col lg:flex-row justify-between gap-4">
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-700">{app.jobCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{app.tradeRequired}</span>
                      <span aria-hidden="true">·</span>
                      <span>Applied {formatShortDate(app.appliedAt)}</span>
                    </div>
                    <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900">
                      <a
                        href={`/jobs/${app.jobId}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/jobs/${app.jobId}`);
                        }}
                        className="hover:text-blue-700"
                      >
                        {app.jobTitle}
                      </a>
                    </h3>
                    <p className="mt-1 text-sm text-slate-600">
                      {app.companyName} · {app.location} ·{' '}
                      <span className="font-mono font-medium text-slate-800 tabular-nums">
                        {formatCurrencyINR(app.stipendMonthly)}/mo
                      </span>
                    </p>

                    {app.employerNote && (
                      <p className="mt-3 text-xs text-slate-700 bg-slate-50 border border-slate-200 rounded-md p-3">
                        Employer Note: {app.employerNote}
                      </p>
                    )}

                    {(app.status === 'shortlisted' ||
                      app.status === 'selected' ||
                      app.status === 'completed') &&
                      app.contactPerson && (
                        <div className="mt-3 p-3.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-950 flex flex-wrap items-center gap-4">
                          <span className="font-semibold">
                            Workshop Contact: {app.contactPerson}
                          </span>
                          {app.contactPhone && (
                            <a
                              href={`tel:${app.contactPhone}`}
                              className="inline-flex items-center gap-1 font-mono underline"
                            >
                              <Phone className="w-3.5 h-3.5" aria-hidden="true" />
                              {app.contactPhone}
                            </a>
                          )}
                          {app.contactEmail && (
                            <a
                              href={`mailto:${app.contactEmail}`}
                              className="inline-flex items-center gap-1 underline"
                            >
                              <Mail className="w-3.5 h-3.5" aria-hidden="true" />
                              {app.contactEmail}
                            </a>
                          )}
                        </div>
                      )}
                  </div>

                  <div className="lg:text-right shrink-0 flex lg:flex-col items-center lg:items-end justify-between gap-2">
                    <span className={`text-sm font-semibold ${statusTone(app.status)}`}>
                      Status: {formatStatusLabel(app.status)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/jobs/${app.jobId}`)}
                      className="text-xs font-semibold text-blue-700 hover:text-blue-800"
                    >
                      View Job Details
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'alerts' && (
        <section className="bg-white border border-slate-200 rounded-lg p-6">
          <div className="flex items-center justify-between pb-4 border-b border-slate-200 mb-5">
            <div className="flex items-center gap-2.5">
              <Bell className="w-4 h-4 text-blue-700" aria-hidden="true" />
              <h2 className="font-display text-lg font-semibold text-slate-900">
                {studentProfile
                  ? `Openings Matching ${studentProfile.primaryTrade}`
                  : 'Trade-Matched Alerts'}
              </h2>
            </div>
            <button
              type="button"
              onClick={() => setTab('profile')}
              className="text-xs font-semibold text-blue-700 hover:text-blue-800"
            >
              Configure Trade Preferences
            </button>
          </div>

          {!studentProfile ? (
            <p className="text-sm text-slate-600">
              Save your primary ITI trade in the Skill Profile tab to activate automated job
              alerts.
            </p>
          ) : !studentProfile.alertsEnabled ? (
            <p className="text-sm text-slate-600">
              Trade alerts are currently paused. Enable them in your Skill Profile tab.
            </p>
          ) : matchingJobs.length === 0 ? (
            <p className="text-sm text-slate-600">
              No active openings right now for {studentProfile.primaryTrade}. Check all openings
              in the directory.
            </p>
          ) : (
            <div className="divide-y divide-slate-200">
              {matchingJobs.map((job) => (
                <div
                  key={job.id}
                  className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div>
                    <p className="text-xs font-mono text-slate-500">
                      {job.jobCode} · {job.opportunityType}
                    </p>
                    <h3 className="mt-1 font-display text-base font-semibold text-slate-900">
                      {job.title}
                    </h3>
                    <p className="text-sm text-slate-600">
                      {job.companyName} · {job.location} ·{' '}
                      <span className="font-mono tabular-nums">
                        {formatCurrencyINR(job.stipendMonthly)}/mo
                      </span>
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => onNavigate(`/apply/${job.id}`)}
                    className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0 self-start sm:self-auto"
                  >
                    Apply Now
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {tab === 'profile' && (
        <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold text-slate-900">
            ITI Skill Profile & Resume Credentials
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Keep your NCVT/SCVT details current so applications pre-fill automatically.
          </p>

          {saveSuccess && (
            <div className="mt-5 p-3.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{saveSuccess}</span>
            </div>
          )}

          <form onSubmit={handleSaveProfile} className="mt-6 space-y-5">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="stu-name"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Full Name *
                </label>
                <input
                  id="stu-name"
                  type="text"
                  required
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="stu-phone"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Mobile Number *
                </label>
                <input
                  id="stu-phone"
                  type="tel"
                  required
                  placeholder="+91 98234 00000"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="stu-city"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  City / District *
                </label>
                <input
                  id="stu-city"
                  type="text"
                  required
                  placeholder="Pune"
                  value={city}
                  onChange={(e) => setCity(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="stu-state"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  State *
                </label>
                <input
                  id="stu-state"
                  type="text"
                  required
                  placeholder="Maharashtra"
                  value={stateName}
                  onChange={(e) => setStateName(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="stu-iti"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  ITI / Polytechnic Institute Name *
                </label>
                <input
                  id="stu-iti"
                  type="text"
                  required
                  placeholder="Government ITI Aundh, Pune"
                  value={itiInstitute}
                  onChange={(e) => setItiInstitute(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div>
                <label
                  htmlFor="stu-trade"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Primary Certified Trade *
                </label>
                <select
                  id="stu-trade"
                  value={primaryTrade}
                  onChange={(e) => setPrimaryTrade(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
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
                  htmlFor="stu-cert-type"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Certification Body
                </label>
                <select
                  id="stu-cert-type"
                  value={certType}
                  onChange={(e) => setCertType(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
                >
                  <option value="NCVT">NCVT</option>
                  <option value="SCVT">SCVT</option>
                  <option value="Diploma">Technical Diploma</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="stu-cert-num"
                  className="block text-xs font-semibold text-slate-700 mb-1.5"
                >
                  Certificate / Roll Number *
                </label>
                <input
                  id="stu-cert-num"
                  type="text"
                  required
                  placeholder="NCVT-2025-MH-88412"
                  value={certNumber}
                  onChange={(e) => setCertNumber(e.target.value)}
                  className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="stu-grad"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Passout Year *
                  </label>
                  <input
                    id="stu-grad"
                    type="number"
                    min={1995}
                    max={2030}
                    required
                    value={graduationYear}
                    onChange={(e) => setGraduationYear(e.target.value)}
                    className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
                <div>
                  <label
                    htmlFor="stu-exp"
                    className="block text-xs font-semibold text-slate-700 mb-1.5"
                  >
                    Exp (Months)
                  </label>
                  <input
                    id="stu-exp"
                    type="number"
                    min={0}
                    max={240}
                    value={experienceMonths}
                    onChange={(e) => setExperienceMonths(e.target.value)}
                    className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-700"
                  />
                </div>
              </div>
            </div>

            <div>
              <label
                htmlFor="stu-skills"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Specific Workshop Skills (comma-separated)
              </label>
              <input
                id="stu-skills"
                type="text"
                placeholder="LT Switchgear Wiring, Multimeter Diagnostics, Star-Delta Starters"
                value={skillsText}
                onChange={(e) => setSkillsText(e.target.value)}
                className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="stu-resume-url"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Resume / Certificate Document (Upload PDF/PNG/JPG up to 2 MB, or paste Cloud URL)
              </label>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id="stu-resume-url"
                  type="text"
                  placeholder="https://res.cloudinary.com/... or upload a PDF/image"
                  value={resumeUrl}
                  onChange={(e) => setResumeUrl(e.target.value)}
                  className="flex-1 min-w-56 h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
                />
                <label className="h-11 px-3.5 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-800 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md cursor-pointer whitespace-nowrap shrink-0">
                  <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>{uploadingResume ? 'Uploading...' : 'Upload File'}</span>
                  <input
                    type="file"
                    accept=".pdf,.png,.jpg,.jpeg"
                    disabled={uploadingResume}
                    onChange={(e) => void handleResumeFileChange(e)}
                    className="hidden"
                  />
                </label>
                {resumeUrl && (
                  <a
                    href={resolveApiUrl(resumeUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="h-11 px-3 inline-flex items-center gap-1 text-xs font-semibold text-blue-700 bg-blue-50 border border-blue-200 rounded-md whitespace-nowrap shrink-0"
                  >
                    <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>Open</span>
                  </a>
                )}
              </div>
            </div>

            <div>
              <label
                htmlFor="stu-summary"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Practical Training & Machinery Summary
              </label>
              <textarea
                id="stu-summary"
                rows={3}
                value={resumeSummary}
                onChange={(e) => setResumeSummary(e.target.value)}
                placeholder="Summarize machines operated, industrial visits, or apprenticeship internships."
                className="w-full p-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <label className="flex items-center gap-2.5 text-sm text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={alertsEnabled}
                onChange={(e) => setAlertsEnabled(e.target.checked)}
                className="w-4 h-4 rounded border-slate-300 text-blue-700 focus:ring-blue-700"
              />
              <span>Enable trade-matched apprenticeship & job alerts for {primaryTrade}</span>
            </label>

            <div className="pt-2 flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md"
              >
                {saving ? 'Saving Profile...' : 'Save Student Profile'}
              </button>
            </div>
          </form>
        </section>
      )}
    </main>
  );
}
