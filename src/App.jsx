import { useCallback, useEffect, useState } from 'react';
import { AuthProvider } from './context/AuthContext.jsx';
import { Navbar } from './components/Navbar.jsx';
import { Footer } from './components/Footer.jsx';
import { HomePage } from './pages/HomePage.jsx';
import { LoginPage } from './pages/LoginPage.jsx';
import { JobListingPage } from './pages/JobListingPage.jsx';
import { JobDetailPage } from './pages/JobDetailPage.jsx';
import { ApplicationPage } from './pages/ApplicationPage.jsx';
import { StudentDashboardPage } from './pages/StudentDashboardPage.jsx';
import { EmployerPanelPage } from './pages/EmployerPanelPage.jsx';
import { AdminPanelPage } from './pages/AdminPanelPage.jsx';

function getCurrentRoute() {
  return {
    pathname: window.location.pathname || '/',
    search: window.location.search || '',
  };
}

export default function App() {
  const [route, setRoute] = useState(getCurrentRoute);

  useEffect(() => {
    const onPopState = () => {
      setRoute(getCurrentRoute());
      window.scrollTo({ top: 0, behavior: 'auto' });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((target) => {
    window.history.pushState({}, '', target);
    setRoute(getCurrentRoute());
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  const renderPage = () => {
    const path = route.pathname;
    const query = route.search.startsWith('?') ? route.search.slice(1) : route.search;

    if (path === '/' || path === '') {
      return <HomePage onNavigate={navigate} />;
    }
    if (path === '/login') {
      const next = new URLSearchParams(query).get('next') || undefined;
      return <LoginPage onNavigate={navigate} redirectAfter={next} />;
    }
    if (path === '/jobs') {
      return <JobListingPage onNavigate={navigate} initialQuery={query} />;
    }
    if (path.startsWith('/jobs/')) {
      const id = Number(path.slice('/jobs/'.length));
      if (Number.isInteger(id) && id > 0) {
        return <JobDetailPage jobId={id} onNavigate={navigate} />;
      }
    }
    if (path.startsWith('/apply/')) {
      const id = Number(path.slice('/apply/'.length));
      if (Number.isInteger(id) && id > 0) {
        return <ApplicationPage jobId={id} onNavigate={navigate} />;
      }
    }
    if (path === '/student') {
      return <StudentDashboardPage onNavigate={navigate} />;
    }
    if (path === '/employer') {
      return <EmployerPanelPage onNavigate={navigate} />;
    }
    if (path === '/admin') {
      return <AdminPanelPage onNavigate={navigate} />;
    }

    return <HomePage onNavigate={navigate} />;
  };

  return (
    <AuthProvider>
      <div className="min-h-screen flex flex-col bg-slate-50 text-slate-900">
        <Navbar currentPath={route.pathname} onNavigate={navigate} />
        <div className="flex-1">{renderPage()}</div>
        <Footer onNavigate={navigate} />
      </div>
    </AuthProvider>
  );
}
