import { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, ExternalLink, Upload } from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';
import { apiFetch, formatCurrencyINR, resolveApiUrl, uploadResumeFile } from '../lib/api.js';
import { TRADES } from '../constants.js';

export function ApplicationPage({ jobId, onNavigate }) {
  const { firebaseUser, portalUser, studentProfile, loading: authLoading } = useAuth();
  const [job, setJob] = useState(null);
  const [loadingJob, setLoadingJob] = useState(true);
  const [error, setError] = useState(null);
  const [submitted, setSubmitted] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [uploadingResume, setUploadingResume] = useState(false);
  const [uploadNotice, setUploadNotice] = useState(null);

  const [applicantName, setApplicantName] = useState('');
  const [applicantPhone, setApplicantPhone] = useState('');
  const [applicantEmail, setApplicantEmail] = useState('');
  const [itiInstitute, setItiInstitute] = useState('');
  const [tradeSkill, setTradeSkill] = useState(TRADES[0]);
  const [certNumber, setCertNumber] = useState('');
  const [experienceMonths, setExperienceMonths] = useState('0');
  const [shiftPreference, setShiftPreference] = useState('Day Shift');
  const [resumeUrl, setResumeUrl] = useState('');
  const [coverNote, setCoverNote] = useState('');

  useEffect(() => {
    let active = true;
    async function loadJob() {
      setLoadingJob(true);
      try {
        const data = await apiFetch(`/api/jobs/${jobId}`);
        if (!active) return;
        setJob(data.job);
        setTradeSkill(data.job.tradeRequired);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load job details.');
      } finally {
        if (active) setLoadingJob(false);
      }
    }
    void loadJob();
    return () => {
      active = false;
    };
  }, [jobId]);

  useEffect(() => {
    if (studentProfile) {
      setApplicantName((prev) => prev || studentProfile.fullName);
      setApplicantPhone((prev) => prev || studentProfile.phone);
      setItiInstitute((prev) => prev || studentProfile.itiInstitute);
      setTradeSkill(studentProfile.primaryTrade);
      setCertNumber((prev) => prev || studentProfile.certNumber);
      setExperienceMonths(String(studentProfile.experienceMonths));
      setResumeUrl((prev) => prev || studentProfile.resumeUrl);
      setCoverNote((prev) => prev || studentProfile.resumeSummary);
    }
    if (portalUser) {
      setApplicantEmail((prev) => prev || portalUser.email);
      setApplicantName((prev) => prev || portalUser.displayName);
    }
  }, [studentProfile, portalUser]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);

    try {
      await apiFetch(
        '/api/applications',
        {
          method: 'POST',
          body: JSON.stringify({
            jobId,
            applicantName,
            applicantPhone,
            applicantEmail,
            itiInstitute,
            tradeSkill,
            certNumber,
            experienceMonths: Number(experienceMonths) || 0,
            shiftPreference,
            resumeUrl,
            coverNote,
          }),
        },
        true
      );
      setSubmitted(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit application.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResumeFileChange = async (e) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    setUploadingResume(true);
    setError(null);
    setUploadNotice(null);
    try {
      const result = await uploadResumeFile(file);
      setResumeUrl(result.url);
      setUploadNotice('Resume / certificate uploaded and attached.');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to upload file.');
    } finally {
      setUploadingResume(false);
    }
  };

  if (loadingJob || authLoading) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </main>
    );
  }

  if (!job) {
    return (
      <main className="max-w-3xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">Opening Not Found</h1>
          <button
            type="button"
            onClick={() => onNavigate('/jobs')}
            className="mt-4 px-4 py-2 text-xs font-semibold text-white bg-blue-700 rounded-md"
          >
            Browse Open Roles
          </button>
        </div>
      </main>
    );
  }

  if (!firebaseUser) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <p className="text-xs font-mono text-slate-500">{job.jobCode}</p>
          <h1 className="mt-2 font-display text-2xl font-bold text-slate-900">
            Sign in to apply for {job.title}
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Sign in with your Google account so employers can verify your ITI trade credentials
            and track your shortlisting status.
          </p>
          <div className="mt-6 flex items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate(`/login?next=/apply/${jobId}`)}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              Sign In to Continue
            </button>
            <button
              type="button"
              onClick={() => onNavigate(`/jobs/${jobId}`)}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            >
              Back to Role
            </button>
          </div>
        </div>
      </main>
    );
  }

  if (submitted) {
    return (
      <main className="max-w-2xl mx-auto px-4 sm:px-6 py-12">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" aria-hidden="true" />
          <h1 className="mt-4 font-display text-2xl font-bold text-slate-900">
            Application Submitted
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Your application for <span className="font-semibold">{job.title}</span> at{' '}
            <span className="font-semibold">{job.companyName}</span> has been recorded.
          </p>
          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => onNavigate('/student')}
              className="px-5 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
            >
              Track Application Status
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/jobs')}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            >
              Browse More Jobs
            </button>
          </div>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-3xl mx-auto px-4 sm:px-6 py-10">
      <button
        type="button"
        onClick={() => onNavigate(`/jobs/${jobId}`)}
        className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back to Role Specification</span>
      </button>

      <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
        <div className="pb-6 border-b border-slate-200">
          <p className="text-xs font-mono text-slate-500">
            {job.jobCode} · {job.tradeRequired} · {formatCurrencyINR(job.stipendMonthly)}/mo
          </p>
          <h1 className="mt-1.5 font-display text-2xl font-bold text-slate-900">
            Apply: {job.title}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            {job.companyName} · {job.location}, {job.state}
          </p>
        </div>

        {portalUser?.role === 'employer' && (
          <div className="mt-6 p-4 bg-amber-50 border border-amber-200 rounded-md text-xs text-amber-900">
            Your account is currently set to Employer mode. Switch to Student mode in{' '}
            <button
              type="button"
              onClick={() => onNavigate('/login')}
              className="underline font-semibold"
            >
              Account Settings
            </button>{' '}
            to submit candidate applications.
          </div>
        )}

        {error && (
          <div className="mt-6 p-4 bg-red-50 border border-red-200 rounded-md text-sm text-red-800">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="app-name"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Full Name *
              </label>
              <input
                id="app-name"
                type="text"
                required
                value={applicantName}
                onChange={(e) => setApplicantName(e.target.value)}
                className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="app-phone"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Mobile Phone *
              </label>
              <input
                id="app-phone"
                type="tel"
                required
                placeholder="+91 98220 00000"
                value={applicantPhone}
                onChange={(e) => setApplicantPhone(e.target.value)}
                className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="app-email"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Email Address *
              </label>
              <input
                id="app-email"
                type="email"
                required
                value={applicantEmail}
                onChange={(e) => setApplicantEmail(e.target.value)}
                className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="app-iti"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                ITI / Polytechnic Institute *
              </label>
              <input
                id="app-iti"
                type="text"
                required
                placeholder="e.g., Government ITI Aundh, Pune"
                value={itiInstitute}
                onChange={(e) => setItiInstitute(e.target.value)}
                className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="app-trade"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Certified Trade *
              </label>
              <select
                id="app-trade"
                value={tradeSkill}
                onChange={(e) => setTradeSkill(e.target.value)}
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
                htmlFor="app-cert"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                NCVT / SCVT Certificate Number *
              </label>
              <input
                id="app-cert"
                type="text"
                required
                placeholder="e.g., NCVT-2025-MH-88412"
                value={certNumber}
                onChange={(e) => setCertNumber(e.target.value)}
                className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="app-exp"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Workshop Experience (Months)
              </label>
              <input
                id="app-exp"
                type="number"
                min={0}
                max={240}
                value={experienceMonths}
                onChange={(e) => setExperienceMonths(e.target.value)}
                className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm font-mono focus:outline-none focus:ring-2 focus:ring-blue-700"
              />
            </div>

            <div>
              <label
                htmlFor="app-shift"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Shift Availability
              </label>
              <select
                id="app-shift"
                value={shiftPreference}
                onChange={(e) => setShiftPreference(e.target.value)}
                className="w-full h-11 px-3 border border-slate-300 rounded-md text-sm bg-white focus:outline-none focus:ring-2 focus:ring-blue-700"
              >
                <option value="Day Shift">Day Shift</option>
                <option value="Rotational Shifts">Rotational Shifts</option>
                <option value="Any Shift">Any Shift</option>
              </select>
            </div>
          </div>

          <div>
            <label
              htmlFor="app-resume"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Resume / Certificate Document (Upload PDF/PNG/JPG up to 2 MB, or paste Cloud URL)
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <input
                id="app-resume"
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
            {uploadNotice && (
              <p className="mt-1.5 text-xs text-emerald-700">{uploadNotice}</p>
            )}
          </div>

          <div>
            <label
              htmlFor="app-note"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Practical Skills & Machinery Experience *
            </label>
            <textarea
              id="app-note"
              rows={4}
              required
              placeholder="Describe the tools, machines, wiring panels, or safety standards you have worked with during ITI training or internships."
              value={coverNote}
              onChange={(e) => setCoverNote(e.target.value)}
              className="w-full p-3 border border-slate-300 rounded-md text-sm focus:outline-none focus:ring-2 focus:ring-blue-700"
            />
          </div>

          <div className="pt-2 flex items-center justify-end gap-3">
            <button
              type="button"
              onClick={() => onNavigate(`/jobs/${jobId}`)}
              className="px-4 py-2.5 text-sm font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 rounded-md"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting || portalUser?.role === 'employer'}
              className="px-6 py-2.5 text-sm font-semibold text-white bg-blue-700 hover:bg-blue-800 disabled:opacity-50 rounded-md"
            >
              {submitting ? 'Submitting...' : 'Submit Application'}
            </button>
          </div>
        </form>
      </div>
    </main>
  );
}
