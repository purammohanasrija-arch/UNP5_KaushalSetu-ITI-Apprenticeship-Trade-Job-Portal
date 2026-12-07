import { useAuth } from '../context/AuthContext.jsx';

export function Navbar({ currentPath, onNavigate }) {
  const { portalUser } = useAuth();

  const navItems = [
    { label: 'Home', path: '/' },
    { label: 'Apprenticeships', path: '/jobs' },
    { label: 'Student Desk', path: '/student' },
    { label: 'Employer Panel', path: '/employer' },
    { label: 'Admin Console', path: '/admin' },
  ];

  const isActive = (path) => {
    if (path === '/') return currentPath === '/';
    return currentPath === path || currentPath.startsWith(`${path}/`);
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
        <a
          href="/"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/');
          }}
          className="font-display text-xl font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0"
        >
          KaushalSetu
        </a>

        <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
          {navItems.map((item) => (
            <a
              key={item.path}
              href={item.path}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(item.path);
              }}
              className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                isActive(item.path)
                  ? 'text-blue-700 border-blue-700 font-semibold'
                  : 'text-slate-600 border-transparent hover:text-slate-900 hover:border-slate-300'
              }`}
            >
              {item.label}
            </a>
          ))}
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={() => onNavigate('/login')}
            className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-700"
          >
            {portalUser ? 'Account' : 'Sign In'}
          </button>
        </div>
      </div>

      <nav className="md:hidden border-t border-slate-100 px-4 py-2 flex items-center gap-4 overflow-x-auto text-xs font-medium text-slate-600">
        {navItems.map((item) => (
          <a
            key={item.path}
            href={item.path}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(item.path);
            }}
            className={`whitespace-nowrap shrink-0 py-1 ${
              isActive(item.path) ? 'text-blue-700 font-semibold' : 'text-slate-600'
            }`}
          >
            {item.label}
          </a>
        ))}
      </nav>
    </header>
  );
}
