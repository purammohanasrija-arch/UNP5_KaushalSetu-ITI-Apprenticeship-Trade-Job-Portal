import { useEffect, useState } from 'react';
import { ArrowLeft, Building2, CheckCircle2, MapPin, Shield } from 'lucide-react';
import { apiFetch, formatCurrencyINR, formatShortDate } from '../lib/api.js';

export function JobDetailPage({ jobId, onNavigate }) {
  const [job, setJob] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      setLoading(true);
      setError(null);
      try {
        const data = await apiFetch(`/api/jobs/${jobId}`);
        if (!active) return;
        setJob(data.job);
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to load job details.');
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, [jobId]);

  if (loading) {
    return (
      <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
        <div className="h-64 bg-white border border-slate-200 rounded-lg animate-pulse" />
      </main>
    );
  }

  if (error || !job) {
    return (
      <main className="max-w-4xl mx-auto px-4 sm:px-6 py-14">
        <div className="bg-white border border-slate-200 rounded-lg p-8 text-center">
          <h1 className="font-display text-xl font-bold text-slate-900">
            Position Unavailable
          </h1>
          <p className="mt-2 text-sm text-slate-600">{error || 'Job posting not found.'}</p>
          <button
            type="button"
            onClick={() => onNavigate('/jobs')}
            className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
          >
            Back to Job Directory
          </button>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-10">
      <button
        type="button"
        onClick={() => onNavigate('/jobs')}
        className="text-xs font-semibold text-slate-600 hover:text-slate-900 inline-flex items-center gap-1.5 mb-6"
      >
        <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
        <span>Back to Apprenticeships & Jobs</span>
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-8 space-y-6">
          <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-mono font-semibold text-slate-800">{job.jobCode}</span>
              <span aria-hidden="true">·</span>
              <span className="font-medium text-blue-700">{job.tradeRequired}</span>
              <span aria-hidden="true">·</span>
              <span>{job.opportunityType}</span>
              <span aria-hidden="true">·</span>
              <span>Posted {formatShortDate(job.createdAt)}</span>
            </div>

            <h1 className="mt-3 font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 text-balance">
              {job.title}
            </h1>

            <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-700">
              <span className="font-semibold text-slate-900">{job.companyName}</span>
              <span aria-hidden="true">·</span>
              <span className="inline-flex items-center gap-1 text-slate-600">
                <MapPin className="w-4 h-4 text-slate-400" aria-hidden="true" />
                {job.location}, {job.state}
              </span>
            </div>

            <div className="mt-6 pt-6 border-t border-slate-200 grid grid-cols-2 sm:grid-cols-4 gap-4">
              <div>
                <p className="text-xs text-slate-500">Monthly Stipend</p>
                <p className="mt-1 font-mono text-lg font-bold text-slate-900 tabular-nums">
                  {formatCurrencyINR(job.stipendMonthly)}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Duration</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {job.durationMonths} mo
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Open Vacancies</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {job.vacancies}
                </p>
              </div>
              <div>
                <p className="text-xs text-slate-500">Experience</p>
                <p className="mt-1 font-mono text-lg font-semibold text-slate-900 tabular-nums">
                  {job.minExperienceMonths === 0 ? 'Fresher' : `${job.minExperienceMonths}+ mo`}
                </p>
              </div>
            </div>
          </section>

          <section className="bg-white border border-slate-200 rounded-lg p-6 sm:p-8 space-y-6">
            <div>
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Role Overview
              </h2>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">{job.description}</p>
            </div>

            <div className="pt-5 border-t border-slate-100">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Shop-Floor Responsibilities
              </h2>
              <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                {job.responsibilities}
              </p>
            </div>

            <div className="pt-5 border-t border-slate-100 grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <p className="text-xs font-medium text-slate-500">Required Qualification</p>
                <p className="mt-1 text-sm font-medium text-slate-900">
                  {job.qualificationRequired}
                </p>
              </div>
              <div>
                <p className="text-xs font-medium text-slate-500">Shift Schedule</p>
                <p className="mt-1 text-sm font-medium text-slate-900">{job.shiftDetails}</p>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-100 flex items-center gap-2 text-sm text-slate-700">
              <Shield className="w-4 h-4 text-emerald-700 shrink-0" aria-hidden="true" />
              <span>
                {job.safetyGearProvided
                  ? 'Personal Protective Equipment (safety shoes, helmet, gloves, goggles) provided by workshop.'
                  : 'Standard workshop safety compliance required.'}
              </span>
            </div>
          </section>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <h2 className="font-display text-lg font-semibold text-slate-900">
              Apply for This Opening
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Submit your NCVT/SCVT certification and workshop experience directly to{' '}
              {job.companyName}.
            </p>
            <p className="mt-3 text-xs font-mono text-slate-500 tabular-nums">
              {job.applicantCount} candidate{job.applicantCount === 1 ? '' : 's'} applied so far
            </p>
            <button
              type="button"
              onClick={() => onNavigate(`/apply/${job.id}`)}
              className="mt-5 w-full h-11 px-4 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-md transition-colors"
            >
              Apply for This Role
            </button>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <div className="flex items-center gap-2 text-emerald-700 text-xs font-semibold">
              <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
              <span>Verified Industrial Employer</span>
            </div>
            <h3 className="mt-3 font-display text-base font-bold text-slate-900 flex items-start gap-2">
              <Building2 className="w-4 h-4 text-slate-400 shrink-0 mt-1" aria-hidden="true" />
              <span>{job.companyName}</span>
            </h3>
            <p className="mt-1 text-xs text-slate-500">{job.industryType}</p>
            <p className="mt-3 text-xs font-mono text-slate-700">
              Reg Code: {job.registrationCode}
            </p>
            {job.employerDescription && (
              <p className="mt-3 text-sm text-slate-600 leading-relaxed">
                {job.employerDescription}
              </p>
            )}
            {job.employerAddress && (
              <p className="mt-3 pt-3 border-t border-slate-100 text-xs text-slate-500">
                Plant Address: {job.employerAddress}
              </p>
            )}
          </div>
        </aside>
      </div>
    </main>
  );
}
