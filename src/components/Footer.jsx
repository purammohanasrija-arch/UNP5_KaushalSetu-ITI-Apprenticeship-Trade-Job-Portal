export function Footer({ onNavigate }) {
  return (
    <footer className="bg-slate-900 text-slate-300 border-t border-slate-800 mt-20">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 md:grid-cols-3 gap-8">
        <div>
          <p className="font-display text-lg font-bold text-white tracking-tight">
            KaushalSetu
          </p>
          <p className="mt-2 text-sm text-slate-400 max-w-sm leading-relaxed">
            National vocational hiring and apprenticeship portal connecting NCVT/SCVT ITI
            graduates with verified manufacturing plants and workshops.
          </p>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">Portal Navigation</h3>
          <ul className="mt-3 space-y-2 text-sm text-slate-400">
            <li>
              <a
                href="/jobs"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/jobs');
                }}
                className="hover:text-white transition-colors"
              >
                Browse Apprenticeships & Trade Jobs
              </a>
            </li>
            <li>
              <a
                href="/student"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/student');
                }}
                className="hover:text-white transition-colors"
              >
                Student Profile & Application Tracker
              </a>
            </li>
            <li>
              <a
                href="/employer"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/employer');
                }}
                className="hover:text-white transition-colors"
              >
                Employer & Workshop Hiring Panel
              </a>
            </li>
          </ul>
        </div>

        <div>
          <h3 className="text-sm font-semibold text-white">Institutional Alignment</h3>
          <p className="mt-3 text-sm text-slate-400 leading-relaxed">
            Aligned with National Apprenticeship Promotion Scheme (NAPS) & National Skill
            Development Corporation (NSDC) trade standards · Unified Mentor Initiative.
          </p>
        </div>
      </div>

      <div className="border-t border-slate-800 py-5 px-4 sm:px-6">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-slate-500">
          <span>© 2026 KaushalSetu Vocational Placement Portal</span>
          <span>NCVT / SCVT Trade Standards · Verified Employer Registry</span>
        </div>
      </div>
    </footer>
  );
}
