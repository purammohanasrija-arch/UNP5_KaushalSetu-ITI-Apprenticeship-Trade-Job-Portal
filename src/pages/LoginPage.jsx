import { useState } from 'react';
import {
  ArrowRight,
  Building2,
  CheckCircle2,
  GraduationCap,
  LogOut,
  ShieldCheck,
} from 'lucide-react';
import { useAuth } from '../context/AuthContext.jsx';

export function LoginPage({ onNavigate, redirectAfter }) {
  const {
    firebaseUser,
    portalUser,
    studentProfile,
    employerProfile,
    isAdmin,
    loading,
    authError,
    signInWithGoogle,
    signOut,
    switchRole,
  } = useAuth();
  const [preferredRole, setPreferredRole] = useState(
    redirectAfter === '/employer' ? 'employer' : 'student'
  );
  const [busy, setBusy] = useState(false);
  const [actionMsg, setActionMsg] = useState(null);
  const [errorMsg, setErrorMsg] = useState(null);

  const handleGoogleLogin = async () => {
    setBusy(true);
    setErrorMsg(null);
    setActionMsg(null);
    try {
      await signInWithGoogle();
      if (redirectAfter !== '/admin') {
        await switchRole(preferredRole);
      }
      if (redirectAfter) {
        onNavigate(redirectAfter);
      }
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to sign in with Google.');
    } finally {
      setBusy(false);
    }
  };

  const handleSelectRole = async (role) => {
    setBusy(true);
    setErrorMsg(null);
    setActionMsg(null);
    try {
      await switchRole(role);
      setActionMsg(
        role === 'student'
          ? 'Active workspace set to ITI Student / Apprentice.'
          : 'Active workspace set to Workshop / Factory Employer.'
      );
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Unable to update role.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="max-w-5xl mx-auto px-4 sm:px-6 py-12">
      {!firebaseUser ? (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
          <div className="lg:col-span-5 bg-slate-900 text-white rounded-lg p-7 sm:p-8 flex flex-col justify-between">
            <div>
              <p className="text-xs font-medium text-blue-400">Portal Access</p>
              <h1 className="mt-2 font-display text-3xl font-bold tracking-tight">
                Sign in to KaushalSetu
              </h1>
              <p className="mt-3 text-sm text-slate-300 leading-relaxed">
                One verified sign-in connects ITI graduates, diploma holders, and registered
                manufacturing units across India.
              </p>

              <div className="mt-8 space-y-5 border-t border-slate-800 pt-6">
                <div className="flex items-start gap-3">
                  <GraduationCap className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold">ITI Students & Diploma Holders</p>
                    <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                      Build your NCVT/SCVT skill profile, upload resumes, and track shortlisting.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <Building2 className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold">Workshops & Manufacturing Plants</p>
                    <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                      Register your facility, publish NAPS trade openings, and shortlist candidates.
                    </p>
                  </div>
                </div>

                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold">Platform Administrators</p>
                    <p className="mt-0.5 text-xs text-slate-400 leading-relaxed">
                      Verify workshop registrations, moderate postings, and export trade reports.
                    </p>
                  </div>
                </div>
              </div>
            </div>

            <div className="mt-8 pt-6 border-t border-slate-800">
              <button
                type="button"
                onClick={() => onNavigate('/jobs')}
                className="text-xs font-semibold text-blue-300 hover:text-white inline-flex items-center gap-1.5 transition-colors"
              >
                <span>Browse open apprenticeships without signing in</span>
                <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="lg:col-span-7 bg-white border border-slate-200 rounded-lg p-7 sm:p-9 flex flex-col justify-center">
            <h2 className="font-display text-xl font-bold text-slate-900">
              Select Account Type & Continue
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Choose your primary workspace before signing in with Google. You can switch between
              Student and Employer modes anytime.
            </p>

            <div className="mt-6 grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => setPreferredRole('student')}
                className={`p-4 rounded-lg border text-left transition-colors ${
                  preferredRole === 'student'
                    ? 'border-blue-700 bg-blue-50/60 ring-1 ring-blue-700'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <GraduationCap
                    className={`w-5 h-5 ${
                      preferredRole === 'student' ? 'text-blue-700' : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-slate-700">
                    {preferredRole === 'student' ? 'Selected' : 'Candidate'}
                  </span>
                </div>
                <p className="mt-3 font-display text-sm font-bold text-slate-900">
                  ITI Student / Apprentice
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Apply for NAPS seats & track status
                </p>
              </button>

              <button
                type="button"
                onClick={() => setPreferredRole('employer')}
                className={`p-4 rounded-lg border text-left transition-colors ${
                  preferredRole === 'employer'
                    ? 'border-blue-700 bg-blue-50/60 ring-1 ring-blue-700'
                    : 'border-slate-200 bg-white hover:border-slate-300'
                }`}
              >
                <div className="flex items-center justify-between">
                  <Building2
                    className={`w-5 h-5 ${
                      preferredRole === 'employer' ? 'text-blue-700' : 'text-slate-500'
                    }`}
                    aria-hidden="true"
                  />
                  <span className="text-xs font-semibold text-slate-700">
                    {preferredRole === 'employer' ? 'Selected' : 'Employer'}
                  </span>
                </div>
                <p className="mt-3 font-display text-sm font-bold text-slate-900">
                  Workshop / Factory
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  Post openings & shortlist trades
                </p>
              </button>
            </div>

            {(authError || errorMsg) && (
              <div className="mt-5 p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
                {errorMsg || authError}
              </div>
            )}

            <button
              type="button"
              disabled={busy || loading}
              onClick={handleGoogleLogin}
              className="mt-6 w-full h-12 px-6 bg-blue-700 hover:bg-blue-800 disabled:opacity-60 text-white text-sm font-semibold rounded-md transition-colors inline-flex items-center justify-center gap-3"
            >
              <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                <path
                  fill="#FFFFFF"
                  d="M21.35 11.1h-9.17v2.73h6.51c-.33 3.81-3.5 5.44-6.5 5.44C8.36 19.27 5 16.25 5 12c0-4.1 3.2-7.27 7.2-7.27 3.09 0 4.9 1.97 4.9 1.97L19 4.72S16.56 2 12.1 2C6.42 2 2.03 6.8 2.03 12c0 5.05 4.13 10 10.22 10 5.35 0 9.25-3.67 9.25-9.09 0-1.15-.15-1.81-.15-1.81z"
                />
              </svg>
              <span>
                {busy
                  ? 'Signing in...'
                  : `Continue with Google as ${
                      preferredRole === 'employer' ? 'Employer' : 'Student'
                    }`}
              </span>
            </button>

            <p className="mt-4 text-xs text-slate-500 text-center">
              Secured with Firebase Google Authentication. Authorized administrators are recognized
              automatically.
            </p>
          </div>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-lg p-6 sm:p-10">
          <div>
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-slate-200">
              <div>
                <p className="text-xs text-slate-500">Signed in account</p>
                <h1 className="mt-1 font-display text-2xl font-bold text-slate-900">
                  {portalUser?.displayName || firebaseUser.displayName || 'Portal Member'}
                </h1>
                <p className="text-sm text-slate-600 font-mono">
                  {portalUser?.email || firebaseUser.email}
                </p>
              </div>
              <button
                type="button"
                onClick={() => void signOut()}
                className="px-4 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md inline-flex items-center gap-2 self-start sm:self-auto"
              >
                <LogOut className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Sign Out</span>
              </button>
            </div>

            {actionMsg && (
              <div className="mt-6 p-3.5 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{actionMsg}</span>
              </div>
            )}
            {(authError || errorMsg) && (
              <div className="mt-6 p-3.5 bg-red-50 border border-red-200 rounded-md text-xs text-red-800">
                {errorMsg || authError}
              </div>
            )}

            {isAdmin && (
              <div className="mt-6 p-5 bg-slate-900 text-white rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="w-5 h-5 text-blue-400 shrink-0 mt-0.5" aria-hidden="true" />
                  <div>
                    <p className="font-display text-sm font-semibold">
                      Platform Administrator Access Active
                    </p>
                    <p className="mt-1 text-xs text-slate-300">
                      You can review employer registrations, moderate job listings, export
                      analytics, and test student or employer workflows.
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => onNavigate('/admin')}
                  className="px-4 py-2 text-xs font-semibold bg-blue-600 hover:bg-blue-700 text-white rounded-md whitespace-nowrap shrink-0"
                >
                  Open Admin Console
                </button>
              </div>
            )}

            <div className="mt-8">
              <h2 className="font-display text-lg font-semibold text-slate-900">
                Choose Your Portal Workspace
              </h2>
              <p className="mt-1 text-sm text-slate-600">
                Select how you want to use KaushalSetu, or jump directly to your dashboard.
              </p>

              <div className="mt-5 grid grid-cols-1 md:grid-cols-2 gap-5">
                <div
                  className={`p-6 rounded-lg border ${
                    portalUser?.role === 'student'
                      ? 'border-blue-600 bg-blue-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <GraduationCap className="w-6 h-6 text-blue-700" aria-hidden="true" />
                    <span className="text-xs font-medium text-slate-600">
                      {portalUser?.role === 'student' ? 'Active Role' : 'Candidate'}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
                    ITI Student / Apprentice
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {studentProfile
                      ? `${studentProfile.primaryTrade} · ${studentProfile.itiInstitute}`
                      : 'Create your NCVT/SCVT skill profile, attach resume details, and track applications.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    {!isAdmin && portalUser?.role !== 'student' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSelectRole('student')}
                        className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md"
                      >
                        Switch to Student Role
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate('/student')}
                      className="px-4 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-md"
                    >
                      Open Student Desk
                    </button>
                  </div>
                </div>

                <div
                  className={`p-6 rounded-lg border ${
                    portalUser?.role === 'employer'
                      ? 'border-blue-600 bg-blue-50/40'
                      : 'border-slate-200 bg-white'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <Building2 className="w-6 h-6 text-blue-700" aria-hidden="true" />
                    <span className="text-xs font-medium text-slate-600">
                      {portalUser?.role === 'employer' ? 'Active Role' : 'Hiring Unit'}
                    </span>
                  </div>
                  <h3 className="mt-4 font-display text-lg font-semibold text-slate-900">
                    Workshop / Factory Employer
                  </h3>
                  <p className="mt-1.5 text-sm text-slate-600">
                    {employerProfile
                      ? `${employerProfile.companyName} · ${employerProfile.city}`
                      : 'Register your factory or workshop, publish trade openings, and shortlist applicants.'}
                  </p>
                  <div className="mt-5 flex flex-wrap items-center gap-3">
                    {!isAdmin && portalUser?.role !== 'employer' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleSelectRole('employer')}
                        className="px-4 py-2 text-xs font-semibold bg-slate-900 hover:bg-slate-800 text-white rounded-md"
                      >
                        Switch to Employer Role
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => onNavigate('/employer')}
                      className="px-4 py-2 text-xs font-semibold bg-blue-700 hover:bg-blue-800 text-white rounded-md"
                    >
                      Open Employer Panel
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
