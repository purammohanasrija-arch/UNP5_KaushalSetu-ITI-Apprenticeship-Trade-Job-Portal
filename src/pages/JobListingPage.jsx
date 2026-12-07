import { useEffect, useState } from 'react';
import { MapPin, RotateCcw, Search, X } from 'lucide-react';
import { apiFetch, formatCurrencyINR, formatShortDate } from '../lib/api.js';
import { CITIES, OPPORTUNITY_TYPES, TRADES } from '../constants.js';

export function JobListingPage({ onNavigate, initialQuery = '' }) {
  const initialParams = new URLSearchParams(initialQuery);
  const [queryText, setQueryText] = useState(initialParams.get('q') || '');
  const [selectedTrade, setSelectedTrade] = useState(initialParams.get('trade') || 'All');
  const [selectedLocation, setSelectedLocation] = useState(
    initialParams.get('location') || 'All'
  );
  const [selectedType, setSelectedType] = useState(
    initialParams.get('opportunityType') || 'All'
  );
  const [selectedExperience, setSelectedExperience] = useState(
    initialParams.get('experience') || 'All'
  );
  const [minStipend, setMinStipend] = useState(initialParams.get('minStipend') || '0');

  const [cityOptions, setCityOptions] = useState(CITIES);
  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    const p = new URLSearchParams(initialQuery);
    if (p.has('q')) setQueryText(p.get('q') || '');
    if (p.has('trade')) setSelectedTrade(p.get('trade') || 'All');
    if (p.has('location')) setSelectedLocation(p.get('location') || 'All');
    if (p.has('opportunityType')) setSelectedType(p.get('opportunityType') || 'All');
    if (p.has('experience')) setSelectedExperience(p.get('experience') || 'All');
    if (p.has('minStipend')) setMinStipend(p.get('minStipend') || '0');
  }, [initialQuery]);

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setLoading(true);
      setError(null);
      try {
        const params = new URLSearchParams();
        if (queryText.trim()) params.set('q', queryText.trim());
        if (selectedTrade !== 'All') params.set('trade', selectedTrade);
        if (selectedLocation !== 'All') params.set('location', selectedLocation);
        if (selectedType !== 'All') params.set('opportunityType', selectedType);
        if (selectedExperience !== 'All') params.set('experience', selectedExperience);
        if (Number(minStipend) > 0) params.set('minStipend', minStipend);

        const data = await apiFetch(`/api/jobs?${params.toString()}`);
        if (!active) return;
        setJobs(data.jobs);
        setCityOptions((prev) => {
          const merged = new Set(prev);
          for (const j of data.jobs) {
            if (j.location) merged.add(j.location);
          }
          return Array.from(merged);
        });
      } catch (err) {
        if (!active) return;
        setError(err instanceof Error ? err.message : 'Unable to fetch job listings.');
      } finally {
        if (active) setLoading(false);
      }
    }, 150);

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [queryText, selectedTrade, selectedLocation, selectedType, selectedExperience, minStipend]);

  const resetFilters = () => {
    setQueryText('');
    setSelectedTrade('All');
    setSelectedLocation('All');
    setSelectedType('All');
    setSelectedExperience('All');
    setMinStipend('0');
  };

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-10">
      <div className="mb-8">
        <h1 className="font-display text-3xl font-bold tracking-tight text-slate-900">
          Apprenticeships & Trade Job Feed
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Search verified NAPS apprenticeship seats and full-time technical roles by trade skill,
          industrial location, experience, and monthly stipend.
        </p>
      </div>

      <section className="bg-white border border-slate-200 rounded-lg p-5 mb-8 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6">
            <label
              htmlFor="job-search-input"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Search Jobs & Skills
            </label>
            <div className="relative">
              <Search
                className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2"
                aria-hidden="true"
              />
              <input
                id="job-search-input"
                type="text"
                value={queryText}
                onChange={(e) => setQueryText(e.target.value)}
                placeholder="Search title, Electrician, Welder, Mechanic, workshop, or code..."
                className="w-full h-11 pl-10 pr-9 bg-slate-50 border border-slate-300 rounded-md text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-700 focus:bg-white"
              />
              {queryText && (
                <button
                  type="button"
                  onClick={() => setQueryText('')}
                  aria-label="Clear search text"
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 p-1"
                >
                  <X className="w-4 h-4" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="filter-trade"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Trade Skill
            </label>
            <select
              id="filter-trade"
              value={selectedTrade}
              onChange={(e) => setSelectedTrade(e.target.value)}
              className="w-full h-11 px-3 bg-slate-50 border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="All">All Trade Skills</option>
              <option value="Mechanic">Mechanic (All)</option>
              {TRADES.map((trade) => (
                <option key={trade} value={trade}>
                  {trade}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <label
              htmlFor="filter-location"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Location
            </label>
            <select
              id="filter-location"
              value={selectedLocation}
              onChange={(e) => setSelectedLocation(e.target.value)}
              className="w-full h-11 px-3 bg-slate-50 border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="All">All Locations</option>
              {cityOptions.map((city) => (
                <option key={city} value={city}>
                  {city}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div>
            <label
              htmlFor="filter-type"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Opportunity Type
            </label>
            <select
              id="filter-type"
              value={selectedType}
              onChange={(e) => setSelectedType(e.target.value)}
              className="w-full h-11 px-3 bg-slate-50 border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="All">All Types</option>
              {OPPORTUNITY_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-experience"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Experience Level
            </label>
            <select
              id="filter-experience"
              value={selectedExperience}
              onChange={(e) => setSelectedExperience(e.target.value)}
              className="w-full h-11 px-3 bg-slate-50 border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="All">All Experience</option>
              <option value="fresher">Freshers Eligible</option>
              <option value="experienced">6+ Months Exp</option>
            </select>
          </div>

          <div>
            <label
              htmlFor="filter-stipend"
              className="block text-xs font-semibold text-slate-700 mb-1.5"
            >
              Minimum Monthly Stipend
            </label>
            <select
              id="filter-stipend"
              value={minStipend}
              onChange={(e) => setMinStipend(e.target.value)}
              className="w-full h-11 px-3 bg-slate-50 border border-slate-300 rounded-md text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-blue-700"
            >
              <option value="0">Any Stipend</option>
              <option value="12000">₹12,000+ / mo</option>
              <option value="14000">₹14,000+ / mo</option>
              <option value="17000">₹17,000+ / mo</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-1.5 pt-2 border-t border-slate-100">
          <button
            type="button"
            onClick={() => setSelectedTrade('All')}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
              selectedTrade === 'All'
                ? 'bg-slate-900 text-white'
                : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
            }`}
          >
            All Trades
          </button>
          {TRADES.map((trade) => (
            <button
              key={trade}
              type="button"
              onClick={() => setSelectedTrade(trade)}
              className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                selectedTrade === trade
                  ? 'bg-blue-700 text-white'
                  : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {trade}
            </button>
          ))}
        </div>
      </section>

      <div className="flex items-center justify-between mb-4">
        <p className="text-sm text-slate-600 tabular-nums">
          {loading ? 'Searching openings...' : `${jobs.length} verified openings found`}
        </p>
        {(queryText ||
          selectedTrade !== 'All' ||
          selectedLocation !== 'All' ||
          selectedType !== 'All' ||
          selectedExperience !== 'All' ||
          minStipend !== '0') && (
          <button
            type="button"
            onClick={resetFilters}
            className="text-xs font-semibold text-blue-700 hover:text-blue-800 inline-flex items-center gap-1"
          >
            <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
            <span>Reset Filters</span>
          </button>
        )}
      </div>

      {error && (
        <div className="p-4 mb-6 bg-red-50 border border-red-200 rounded-lg text-sm text-red-800">
          {error}
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3, 4].map((n) => (
            <div
              key={n}
              className="h-32 bg-white border border-slate-200 rounded-lg animate-pulse"
            />
          ))}
        </div>
      ) : jobs.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-lg p-10 text-center">
          <h2 className="font-display text-lg font-semibold text-slate-900">
            No openings match those filters
          </h2>
          <p className="mt-2 text-sm text-slate-600 max-w-md mx-auto">
            Try clearing the city or minimum stipend filter, or browse all technical trades.
          </p>
          <button
            type="button"
            onClick={resetFilters}
            className="mt-5 px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md"
          >
            Reset Filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {jobs.map((job) => (
            <article
              key={job.id}
              className="bg-white border border-slate-200 rounded-lg p-5 sm:p-6 hover:border-blue-300 transition-colors"
            >
              <div className="flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
                    <span className="font-mono font-semibold text-slate-800">{job.jobCode}</span>
                    <span aria-hidden="true">·</span>
                    <span className="font-medium text-blue-700">{job.tradeRequired}</span>
                    <span aria-hidden="true">·</span>
                    <span>{job.opportunityType}</span>
                    <span aria-hidden="true">·</span>
                    <span>Posted {formatShortDate(job.createdAt)}</span>
                  </div>

                  <h2 className="mt-2 font-display text-xl font-bold text-slate-900">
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
                  </h2>

                  <div className="mt-1.5 flex flex-wrap items-center gap-2 text-sm text-slate-700">
                    <span className="font-medium">{job.companyName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1 text-slate-600">
                      <MapPin className="w-3.5 h-3.5 text-slate-400" aria-hidden="true" />
                      {job.location}, {job.state}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="text-slate-500">{job.industryType}</span>
                  </div>

                  <p className="mt-3 text-sm text-slate-600 line-clamp-2 max-w-3xl leading-relaxed">
                    {job.description}
                  </p>
                </div>

                <div className="lg:text-right shrink-0 flex lg:flex-col items-center lg:items-end justify-between gap-4 border-t lg:border-t-0 pt-4 lg:pt-0 border-slate-100">
                  <div>
                    <p className="font-mono text-lg font-bold text-slate-900 tabular-nums">
                      {formatCurrencyINR(job.stipendMonthly)}/mo
                    </p>
                    <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                      {job.vacancies} vacancies · {job.durationMonths} months ·{' '}
                      {job.minExperienceMonths === 0
                        ? 'Freshers eligible'
                        : `${job.minExperienceMonths}+ mo exp`}
                    </p>
                  </div>

                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => onNavigate(`/jobs/${job.id}`)}
                      className="px-3.5 py-2 text-xs font-semibold text-slate-700 bg-slate-100 hover:bg-slate-200 border border-slate-300 rounded-md whitespace-nowrap shrink-0"
                    >
                      Details
                    </button>
                    <button
                      type="button"
                      onClick={() => onNavigate(`/apply/${job.id}`)}
                      className="px-4 py-2 text-xs font-semibold text-white bg-blue-700 hover:bg-blue-800 rounded-md whitespace-nowrap shrink-0"
                    >
                      Apply Now
                    </button>
                  </div>
                </div>
              </div>
            </article>
          ))}
        </div>
      )}
    </main>
  );
}
