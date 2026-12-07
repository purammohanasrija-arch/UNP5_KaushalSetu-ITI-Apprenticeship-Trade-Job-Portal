import { useEffect, useState } from 'react';
import { ArrowRight, MapPin, Search } from 'lucide-react';
import { apiFetch, formatCurrencyINR } from '../lib/api.js';
import {
  CITIES,
  ELECTRICIAN_IMAGE,
  HERO_IMAGE,
  MACHINIST_IMAGE,
  TRADES,
  WELDER_IMAGE,
} from '../constants.js';
import { TradeImage } from '../components/TradeImage.jsx';

export function HomePage({ onNavigate }) {
  const [stats, setStats] = useState(null);
  const [featuredJobs, setFeaturedJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [searchTrade, setSearchTrade] = useState('All');
  const [searchCity, setSearchCity] = useState('All');

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        const [statsRes, jobsRes] = await Promise.all([
          apiFetch('/api/stats/public'),
          apiFetch('/api/jobs'),
        ]);
        if (!active) return;
        setStats(statsRes);
        setFeaturedJobs(jobsRes.jobs.slice(0, 6));
      } catch (err) {
        console.error('Failed to load home portal data:', err);
      } finally {
        if (active) setLoading(false);
      }
    }
    void load();
    return () => {
      active = false;
    };
  }, []);

  const handleQuickSearch = (e) => {
    e.preventDefault();
    const params = new URLSearchParams();
    if (searchTrade !== 'All') params.set('trade', searchTrade);
    if (searchCity !== 'All') params.set('location', searchCity);
    const qs = params.toString();
    onNavigate(qs ? `/jobs?${qs}` : '/jobs');
  };

  const tradeSpotlights = [
    {
      title: 'Electrical & Automation',
      trades: 'Electrician · Electronics Mechanic',
      tradeParam: 'Electrician',
      image: ELECTRICIAN_IMAGE,
      alt: 'Certified industrial electrician testing switchgear cabinet with digital multimeter',
      summary: 'LT/HT panel wiring, industrial motor starters, PLC sensor racks, and plant maintenance.',
    },
    {
      title: 'Welding & Structural Fabrication',
      trades: 'Welder · Pipe & Boiler Fitter',
      tradeParam: 'Welder',
      image: WELDER_IMAGE,
      alt: 'Industrial TIG welder fabricating structural steel inside heavy engineering plant',
      summary: '3G/4G TIG and MIG welding, pressure vessel fitment, and press-tool die maintenance.',
    },
    {
      title: 'Precision Machining & Automotive',
      trades: 'CNC Machinist · Turner · Motor Mechanic',
      tradeParam: 'CNC Machinist',
      image: MACHINIST_IMAGE,
      alt: 'CNC turning and precision machining workbench with vernier caliper and steel gears',
      summary: 'Fanuc CNC offsets, conventional lathe turning, metrology checks, and diesel diagnostics.',
    },
  ];

  return (
    <main>
      <section className="bg-white border-b border-slate-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 lg:py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-stretch">
            <div className="lg:col-span-7 flex flex-col justify-between py-2">
              <div>
                <p className="text-xs font-medium text-blue-700 tracking-wide">
                  National Apprenticeship & Vocational Placement Portal
                </p>
                <h1 className="mt-3 font-display text-4xl sm:text-5xl font-bold tracking-tight text-slate-900 leading-[1.12] text-balance">
                  Direct apprenticeships and trade careers for ITI graduates.
                </h1>
                <p className="mt-5 text-base sm:text-lg text-slate-600 max-w-2xl leading-relaxed">
                  Connect NCVT and SCVT certified skills directly with verified manufacturing
                  plants, fabrication shops, and industrial workshops across India.
                </p>
              </div>

              <form
                onSubmit={handleQuickSearch}
                className="mt-8 bg-slate-50 border border-slate-200 rounded-lg p-4 grid grid-cols-1 sm:grid-cols-12 gap-3 items-end"
              >
                <div className="sm:col-span-5">
                  <label
                    htmlFor="hero-trade"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    ITI Trade Skill
                  </label>
                  <select
                    id="hero-trade"
                    value={searchTrade}
                    onChange={(e) => setSearchTrade(e.target.value)}
                    className="w-full h-11 px-3 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <option value="All">All Technical Trades</option>
                    <option value="Mechanic">Mechanic (All)</option>
                    {TRADES.map((trade) => (
                      <option key={trade} value={trade}>
                        {trade}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-4">
                  <label
                    htmlFor="hero-city"
                    className="block text-xs font-medium text-slate-700 mb-1.5"
                  >
                    Industrial Hub
                  </label>
                  <select
                    id="hero-city"
                    value={searchCity}
                    onChange={(e) => setSearchCity(e.target.value)}
                    className="w-full h-11 px-3 bg-white border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
                  >
                    <option value="All">All Locations</option>
                    {CITIES.map((city) => (
                      <option key={city} value={city}>
                        {city}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="sm:col-span-3">
                  <button
                    type="submit"
                    className="w-full h-11 px-4 bg-blue-700 hover:bg-blue-800 text-white text-sm font-semibold rounded-md transition-colors flex items-center justify-center gap-2 whitespace-nowrap"
                  >
                    <Search className="w-4 h-4" aria-hidden="true" />
                    <span>Find Jobs</span>
                  </button>
                </div>
              </form>
            </div>

            <div className="lg:col-span-5">
              <div className="relative h-full min-h-[300px] lg:min-h-[380px] rounded-lg overflow-hidden border border-slate-200 bg-slate-900">
                <TradeImage
                  src={HERO_IMAGE}
                  alt="ITI apprentice technician and senior engineer inspecting a CNC machine on the workshop floor"
                  fallbackTitle="Precision Manufacturing & Apprentice Training"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
                <div className="absolute bottom-0 left-0 right-0 p-6 text-white">
                  <p className="text-xs font-mono text-slate-300">NAPS / NSDC ALIGNED</p>
                  <p className="mt-1 font-display text-base font-semibold">
                    Verified Shop-Floor Training & Direct Factory Hiring
                  </p>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-10 pt-8 border-t border-slate-200 grid grid-cols-2 lg:grid-cols-4 gap-6">
            <div>
              <p className="text-xs text-slate-500">Active Openings</p>
              <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                {stats ? stats.activeJobs : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Apprentice & Trade Seats</p>
              <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                {stats ? stats.totalVacancies : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Verified Workshops</p>
              <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-slate-900 tabular-nums">
                {stats ? stats.approvedEmployers : '—'}
              </p>
            </div>
            <div>
              <p className="text-xs text-slate-500">Shortlisted & Placed</p>
              <p className="mt-1 font-mono text-2xl sm:text-3xl font-semibold text-blue-700 tabular-nums">
                {stats ? stats.placementsCount : '—'}
              </p>
            </div>
          </div>
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 py-14">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
              Explore by Core ITI Trade
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Select a technical discipline to browse current NAPS apprenticeships and workshop
              roles.
            </p>
          </div>
          <button
            type="button"
            onClick={() => onNavigate('/jobs')}
            className="text-sm font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <span>Browse all openings</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {tradeSpotlights.map((item) => (
            <button
              key={item.title}
              type="button"
              onClick={() => onNavigate(`/jobs?trade=${encodeURIComponent(item.tradeParam)}`)}
              className="group text-left bg-white border border-slate-200 rounded-lg overflow-hidden hover:border-blue-400 transition-colors flex flex-col"
            >
              <div className="aspect-[4/3] w-full overflow-hidden bg-slate-100 border-b border-slate-200">
                <TradeImage
                  src={item.image}
                  alt={item.alt}
                  fallbackTitle={item.title}
                  className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-200"
                />
              </div>
              <div className="p-5 flex-1 flex flex-col justify-between">
                <div>
                  <p className="text-xs text-slate-500">{item.trades}</p>
                  <h3 className="mt-1.5 font-display text-lg font-semibold text-slate-900 group-hover:text-blue-700 transition-colors">
                    {item.title}
                  </h3>
                  <p className="mt-2 text-sm text-slate-600 leading-relaxed">{item.summary}</p>
                </div>
                <p className="mt-4 text-xs font-semibold text-blue-700 inline-flex items-center gap-1">
                  <span>View openings</span>
                  <ArrowRight className="w-3.5 h-3.5" aria-hidden="true" />
                </p>
              </div>
            </button>
          ))}
        </div>
      </section>

      <section className="bg-white border-y border-slate-200 py-14">
        <div className="max-w-7xl mx-auto px-4 sm:px-6">
          <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
            <div>
              <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
                Recent Verified Openings
              </h2>
              <p className="mt-1.5 text-sm text-slate-600">
                Direct postings from approved manufacturing plants and engineering workshops.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('/employer')}
              className="px-4 py-2 text-xs font-semibold text-slate-900 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md transition-colors whitespace-nowrap shrink-0"
            >
              Post an Apprenticeship
            </button>
          </div>

          {loading ? (
            <div className="space-y-3">
              {[1, 2, 3, 4].map((idx) => (
                <div
                  key={idx}
                  className="h-24 bg-slate-100 border border-slate-200 rounded-lg animate-pulse"
                />
              ))}
            </div>
          ) : (
            <div className="divide-y divide-slate-200 border border-slate-200 rounded-lg bg-white overflow-hidden">
              {featuredJobs.map((job) => (
                <div
                  key={job.id}
                  className="p-5 hover:bg-slate-50 transition-colors flex flex-col md:flex-row md:items-center justify-between gap-4"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                      <span className="font-mono text-slate-700 font-medium">{job.jobCode}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.tradeRequired}</span>
                      <span aria-hidden="true">·</span>
                      <span>{job.opportunityType}</span>
                    </div>
                    <h3 className="mt-1 font-display text-base sm:text-lg font-semibold text-slate-900">
                      <a
                        href={`/jobs/${job.id}`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/jobs/${job.id}`);
                        }}
                        className="hover:text-blue-700 transition-colors"
                      >
                        {job.title}
                      </a>
                    </h3>
                    <div className="mt-1 flex flex-wrap items-center gap-2 text-sm text-slate-600">
                      <span className="font-medium text-slate-800">{job.companyName}</span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                        {job.location}, {job.state}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between md:justify-end gap-6 shrink-0">
                    <div className="text-left md:text-right">
                      <p className="font-mono text-base font-semibold text-slate-900 tabular-nums">
                        {formatCurrencyINR(job.stipendMonthly)}/mo
                      </p>
                      <p className="text-xs text-slate-500 tabular-nums">
                        {job.vacancies} {job.vacancies === 1 ? 'seat' : 'seats'} ·{' '}
                        {job.durationMonths} mo
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/jobs/${job.id}`)}
                      className="px-4 py-2 text-xs font-semibold text-blue-700 bg-blue-50 hover:bg-blue-100 border border-blue-200 rounded-md transition-colors whitespace-nowrap shrink-0"
                    >
                      View Role
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      <section className="max-w-7xl mx-auto px-4 sm:px-6 pt-14">
        <div className="max-w-2xl mb-10">
          <h2 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900">
            Structured Hiring from ITI Classroom to Shop Floor
          </h2>
          <p className="mt-2 text-sm text-slate-600 leading-relaxed">
            Built to replace informal notice boards with verifiable NCVT credentials and transparent
            shortlisting.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <p className="font-mono text-xs font-semibold text-blue-700">01.</p>
            <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
              Build Verified Trade Profile
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Record your ITI institute, NCVT/SCVT certificate number, practical shop skills, and
              enable alerts for matching trade openings.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <p className="font-mono text-xs font-semibold text-blue-700">02.</p>
            <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
              Apply Directly to Plants
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Filter NAPS apprenticeships and full-time trade jobs by city, stipend, and shift
              requirements, and submit your credentials in one step.
            </p>
          </div>

          <div className="bg-white border border-slate-200 rounded-lg p-6">
            <p className="font-mono text-xs font-semibold text-blue-700">03.</p>
            <h3 className="mt-2 font-display text-lg font-semibold text-slate-900">
              Track Shortlisting & Contact
            </h3>
            <p className="mt-2 text-sm text-slate-600 leading-relaxed">
              Employers review applications and shortlist candidates directly; workshop contact
              details unlock as soon as you are shortlisted.
            </p>
          </div>
        </div>
      </section>
    </main>
  );
}
