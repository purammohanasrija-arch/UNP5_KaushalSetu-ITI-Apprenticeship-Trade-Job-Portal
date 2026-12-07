import express from 'express';
import fs from 'fs';
import crypto from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';
import { ensureDatabaseReady } from './src/db/bootstrap.js';
import {
  adminDeleteJob,
  adminUpdateEmployerStatus,
  adminUpdateJobModeration,
  createApplication,
  createEmployerJob,
  deleteEmployerJob,
  getAdminOverview,
  getEmployerApplications,
  getEmployerByUserId,
  getEmployerJobs,
  getJobDetailById,
  getPublicStats,
  getStudentApplications,
  getStudentProfileByUserId,
  listApprovedJobs,
  updateEmployerApplicationStatus,
  updateUserRole,
  upsertEmployerProfile,
  upsertStudentProfile,
} from './src/db/queries.js';
import { requireAdmin, requireAuth } from './src/middleware/auth.js';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_TRADES = new Set([
  'Electrician',
  'Welder',
  'Fitter',
  'CNC Machinist',
  'Motor Mechanic',
  'HVAC Technician',
  'Electronics Mechanic',
  'Turner',
]);
const ALLOWED_APP_STATUSES = new Set([
  'applied',
  'under_review',
  'shortlisted',
  'selected',
  'completed',
  'rejected',
]);

const UPLOADS_DIR = path.resolve(__dirname, 'uploads');

function parsePositiveInt(raw) {
  const num = Number(raw);
  if (!Number.isInteger(num) || num <= 0) return null;
  return num;
}

function sanitizeSafeUrl(raw) {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed) return '';
  if (/^\/uploads\/[a-f0-9-]+\.(pdf|png|jpg)$/i.test(trimmed)) {
    return trimmed;
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.toString().slice(0, 400);
    }
    return '';
  } catch {
    return '';
  }
}

function cleanText(raw, maxLen) {
  if (typeof raw !== 'string') return '';
  return raw.trim().slice(0, maxLen);
}

async function startServer() {
  await ensureDatabaseReady();

  const app = express();

  const allowedOrigins = (process.env.FRONTEND_URL || '')
    .split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);

  app.use((req, res, next) => {
    const requestOrigin = req.headers.origin;
    if (requestOrigin) {
      const normalizedOrigin = requestOrigin.replace(/\/+$/, '');
      const isLocalOrigin =
        normalizedOrigin.startsWith('http://localhost:') ||
        normalizedOrigin.startsWith('http://127.0.0.1:');
      const matchesConfigured = allowedOrigins.some((allowed) => {
        if (allowed === '*') return true;
        if (allowed === normalizedOrigin) return true;
        if (allowed.startsWith('https://*.')) {
          const suffix = allowed.slice('https://*'.length);
          return normalizedOrigin.startsWith('https://') && normalizedOrigin.endsWith(suffix);
        }
        return false;
      });
      const isAllowed =
        matchesConfigured ||
        (allowedOrigins.length === 0 && (process.env.NODE_ENV !== 'production' || isLocalOrigin));

      if (isAllowed) {
        res.setHeader('Access-Control-Allow-Origin', requestOrigin);
        res.setHeader('Vary', 'Origin');
        res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS');
        res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
      }
    }
    if (req.method === 'OPTIONS') {
      return res.sendStatus(204);
    }
    return next();
  });

  app.use(express.json({ limit: '4mb' }));

  app.get('/api/health', (_req, res) => {
    res.json({ status: 'ok' });
  });

  app.get('/uploads/:filename', (req, res) => {
    const rawName = String(req.params.filename || '');
    if (!/^[a-f0-9-]+\.(pdf|png|jpg)$/i.test(rawName)) {
      return res.status(404).json({ error: 'Document not found.' });
    }
    const resolvedPath = path.resolve(UPLOADS_DIR, rawName);
    if (!resolvedPath.startsWith(UPLOADS_DIR + path.sep) || !fs.existsSync(resolvedPath)) {
      return res.status(404).json({ error: 'Document not found.' });
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Content-Disposition', `inline; filename="${rawName}"`);
    return res.sendFile(resolvedPath);
  });

  app.post('/api/uploads/resume', requireAuth, (req, res) => {
    const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : '';
    const base64Data = typeof req.body?.base64Data === 'string' ? req.body.base64Data.trim() : '';

    const extMap = {
      'application/pdf': 'pdf',
      'image/png': 'png',
      'image/jpeg': 'jpg',
    };
    const ext = extMap[mimeType];
    if (!ext) {
      return res.status(400).json({ error: 'Only PDF, PNG, or JPG resume/certificate files are allowed.' });
    }
    if (!base64Data || base64Data.length > 3_000_000) {
      return res.status(400).json({ error: 'File size must be under 2 MB.' });
    }

    const buffer = Buffer.from(base64Data, 'base64');
    if (buffer.length === 0 || buffer.length > 2 * 1024 * 1024) {
      return res.status(400).json({ error: 'File size must be between 1 byte and 2 MB.' });
    }

    // Verify magic bytes for PDF/PNG/JPG
    const isPdf = ext === 'pdf' && buffer.subarray(0, 4).toString('ascii') === '%PDF';
    const isPng =
      ext === 'png' &&
      buffer[0] === 0x89 &&
      buffer[1] === 0x50 &&
      buffer[2] === 0x4e &&
      buffer[3] === 0x47;
    const isJpg = ext === 'jpg' && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff;
    if (!isPdf && !isPng && !isJpg) {
      return res.status(400).json({ error: 'File contents do not match the selected document type.' });
    }

    fs.mkdirSync(UPLOADS_DIR, { recursive: true });
    const safeFileName = `${crypto.randomUUID()}.${ext}`;
    const destPath = path.resolve(UPLOADS_DIR, safeFileName);
    if (!destPath.startsWith(UPLOADS_DIR + path.sep)) {
      return res.status(400).json({ error: 'Invalid upload path.' });
    }

    fs.writeFileSync(destPath, buffer);
    return res.status(201).json({ url: `/uploads/${safeFileName}` });
  });

  app.get('/api/stats/public', async (_req, res) => {
    try {
      const stats = await getPublicStats();
      res.json(stats);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load portal statistics';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/jobs', async (req, res) => {
    try {
      const q = typeof req.query.q === 'string' ? req.query.q : undefined;
      const trade = typeof req.query.trade === 'string' ? req.query.trade : undefined;
      const location = typeof req.query.location === 'string' ? req.query.location : undefined;
      const opportunityType =
        typeof req.query.opportunityType === 'string' ? req.query.opportunityType : undefined;
      const experience = typeof req.query.experience === 'string' ? req.query.experience : undefined;
      const minStipendRaw =
        typeof req.query.minStipend === 'string' ? Number(req.query.minStipend) : 0;
      const minStipend = Number.isFinite(minStipendRaw) && minStipendRaw > 0 ? minStipendRaw : 0;

      const list = await listApprovedJobs({
        q,
        trade,
        location,
        opportunityType,
        experience,
        minStipend,
      });
      res.json({ jobs: list });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load jobs';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/jobs/:id', async (req, res) => {
    const jobId = parsePositiveInt(req.params.id);
    if (!jobId) {
      return res.status(400).json({ error: 'Invalid job identifier.' });
    }

    try {
      const job = await getJobDetailById(jobId);
      if (
        !job ||
        job.moderationStatus !== 'approved' ||
        job.employerApprovalStatus !== 'approved'
      ) {
        return res.status(404).json({ error: 'Apprenticeship or job posting not found.' });
      }
      res.json({ job });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load job details';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/auth/me', requireAuth, async (req, res) => {
    try {
      const user = req.dbUser;
      const [studentProfile, employerProfile] = await Promise.all([
        getStudentProfileByUserId(user.id),
        getEmployerByUserId(user.id),
      ]);
      res.json({
        user,
        studentProfile,
        employerProfile,
        isAdmin: user.role === 'admin',
      });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load account';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/auth/role', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role === 'admin') {
      return res.json({ user });
    }
    const requestedRole = req.body?.role;
    if (requestedRole !== 'student' && requestedRole !== 'employer') {
      return res.status(400).json({ error: 'Role must be student or employer.' });
    }

    try {
      const updated = await updateUserRole(user.id, requestedRole);
      res.json({ user: updated });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update role';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/student/profile', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'student' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Student account required.' });
    }
    try {
      const profile = await getStudentProfileByUserId(user.id);
      let matchingJobs = [];
      if (profile && profile.alertsEnabled) {
        matchingJobs = await listApprovedJobs({ trade: profile.primaryTrade });
      }
      res.json({ profile, matchingJobs });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load student profile';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/student/profile', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'student' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Student account required.' });
    }

    const fullName = cleanText(req.body?.fullName, 120);
    const phone = cleanText(req.body?.phone, 24);
    const city = cleanText(req.body?.city, 80);
    const state = cleanText(req.body?.state, 80);
    const itiInstitute = cleanText(req.body?.itiInstitute, 160);
    const primaryTrade = cleanText(req.body?.primaryTrade, 60);
    const certType = cleanText(req.body?.certType, 20) || 'NCVT';
    const certNumber = cleanText(req.body?.certNumber, 60);
    const graduationYear = Number(req.body?.graduationYear);
    const experienceMonths = Number(req.body?.experienceMonths ?? 0);
    const resumeUrl = sanitizeSafeUrl(req.body?.resumeUrl);
    const resumeSummary = cleanText(req.body?.resumeSummary, 600);
    const alertsEnabled = Boolean(req.body?.alertsEnabled ?? true);

    const rawSkills = Array.isArray(req.body?.skills) ? req.body.skills : [];
    const skills = rawSkills
      .filter((s) => typeof s === 'string')
      .map((s) => s.trim().slice(0, 60))
      .filter((s) => s.length > 0)
      .slice(0, 12);

    if (!fullName || !phone || !city || !state || !itiInstitute || !certNumber) {
      return res.status(400).json({
        error: 'Please complete your name, phone, city, state, ITI institute, and certificate number.',
      });
    }
    if (!ALLOWED_TRADES.has(primaryTrade)) {
      return res.status(400).json({ error: 'Please select a valid ITI trade.' });
    }
    if (!Number.isInteger(graduationYear) || graduationYear < 1995 || graduationYear > 2030) {
      return res.status(400).json({ error: 'Please enter a valid graduation year.' });
    }
    if (!Number.isInteger(experienceMonths) || experienceMonths < 0 || experienceMonths > 240) {
      return res.status(400).json({ error: 'Experience months must be between 0 and 240.' });
    }

    try {
      const profile = await upsertStudentProfile(user.id, {
        fullName,
        phone,
        city,
        state,
        itiInstitute,
        primaryTrade,
        skills: skills.length > 0 ? skills : [primaryTrade],
        certType,
        certNumber,
        graduationYear,
        experienceMonths,
        resumeUrl,
        resumeSummary,
        alertsEnabled,
      });
      const matchingJobs = profile.alertsEnabled
        ? await listApprovedJobs({ trade: profile.primaryTrade })
        : [];
      res.json({ profile, matchingJobs });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save student profile';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/student/applications', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'student' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Student account required.' });
    }
    try {
      const list = await getStudentApplications(user.id);
      res.json({ applications: list });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load applications';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/applications', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'student' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Only student accounts can submit job applications.' });
    }

    const jobId = parsePositiveInt(String(req.body?.jobId ?? ''));
    if (!jobId) {
      return res.status(400).json({ error: 'Valid job ID is required.' });
    }

    const applicantName = cleanText(req.body?.applicantName, 120);
    const applicantPhone = cleanText(req.body?.applicantPhone, 24);
    const applicantEmail = cleanText(req.body?.applicantEmail, 120) || user.email;
    const itiInstitute = cleanText(req.body?.itiInstitute, 160);
    const tradeSkill = cleanText(req.body?.tradeSkill, 60);
    const certNumber = cleanText(req.body?.certNumber, 60);
    const experienceMonths = Number(req.body?.experienceMonths ?? 0);
    const shiftPreference = cleanText(req.body?.shiftPreference, 60) || 'Day Shift';
    const resumeUrl = sanitizeSafeUrl(req.body?.resumeUrl);
    const coverNote = cleanText(req.body?.coverNote, 1000);

    if (!applicantName || !applicantPhone || !itiInstitute || !certNumber || !coverNote) {
      return res.status(400).json({
        error: 'Name, phone, ITI institute, certificate number, and statement of skills are required.',
      });
    }
    if (!ALLOWED_TRADES.has(tradeSkill)) {
      return res.status(400).json({ error: 'Please choose a valid trade skill.' });
    }
    if (!Number.isInteger(experienceMonths) || experienceMonths < 0 || experienceMonths > 240) {
      return res.status(400).json({ error: 'Experience months must be a valid non-negative integer.' });
    }

    try {
      const job = await getJobDetailById(jobId);
      if (
        !job ||
        job.moderationStatus !== 'approved' ||
        job.employerApprovalStatus !== 'approved'
      ) {
        return res.status(404).json({ error: 'This job posting is no longer accepting applications.' });
      }

      const result = await createApplication({
        jobId,
        studentUserId: user.id,
        applicantName,
        applicantPhone,
        applicantEmail,
        itiInstitute,
        tradeSkill,
        certNumber,
        experienceMonths,
        shiftPreference,
        resumeUrl,
        coverNote,
      });

      if (result.duplicate) {
        return res.status(409).json({ error: 'You have already applied to this position.' });
      }

      res.status(201).json({ application: result.application });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to submit application';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/employer/profile', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'employer' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Employer account required.' });
    }
    try {
      const employer = await getEmployerByUserId(user.id);
      res.json({ employer });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load workshop profile';
      res.status(500).json({ error: message });
    }
  });

  app.put('/api/employer/profile', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'employer' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Employer account required.' });
    }

    const companyName = cleanText(req.body?.companyName, 160);
    const industryType = cleanText(req.body?.industryType, 120);
    const city = cleanText(req.body?.city, 80);
    const state = cleanText(req.body?.state, 80);
    const address = cleanText(req.body?.address, 240);
    const contactPerson = cleanText(req.body?.contactPerson, 120);
    const contactPhone = cleanText(req.body?.contactPhone, 24);
    const contactEmail = cleanText(req.body?.contactEmail, 120) || user.email;
    const registrationCode = cleanText(req.body?.registrationCode, 60);
    const description = cleanText(req.body?.description, 800);

    if (
      !companyName ||
      !industryType ||
      !city ||
      !state ||
      !address ||
      !contactPerson ||
      !contactPhone ||
      !registrationCode ||
      !description
    ) {
      return res.status(400).json({ error: 'All workshop registration fields are required.' });
    }

    try {
      const employer = await upsertEmployerProfile(user.id, user.role === 'admin', {
        companyName,
        industryType,
        city,
        state,
        address,
        contactPerson,
        contactPhone,
        contactEmail,
        registrationCode,
        description,
      });
      res.json({ employer });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to save workshop profile';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/employer/jobs', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'employer' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Employer account required.' });
    }
    try {
      const employer = await getEmployerByUserId(user.id);
      if (!employer) {
        return res.json({ employer: null, jobs: [] });
      }
      const list = await getEmployerJobs(employer.id);
      res.json({ employer, jobs: list });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load employer jobs';
      res.status(500).json({ error: message });
    }
  });

  app.post('/api/employer/jobs', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'employer' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Employer account required.' });
    }

    try {
      const employer = await getEmployerByUserId(user.id);
      if (!employer) {
        return res.status(400).json({
          error: 'Please register your workshop or factory profile before posting openings.',
        });
      }
      if (employer.approvalStatus === 'rejected') {
        return res.status(403).json({
          error: 'Your workshop registration was declined. Contact platform administration.',
        });
      }

      const title = cleanText(req.body?.title, 140);
      const tradeRequired = cleanText(req.body?.tradeRequired, 60);
      const opportunityType = cleanText(req.body?.opportunityType, 60);
      const location = cleanText(req.body?.location, 80) || employer.city;
      const state = cleanText(req.body?.state, 80) || employer.state;
      const stipendMonthly = Number(req.body?.stipendMonthly);
      const durationMonths = Number(req.body?.durationMonths ?? 12);
      const vacancies = Number(req.body?.vacancies ?? 1);
      const minExperienceMonths = Number(req.body?.minExperienceMonths ?? 0);
      const qualificationRequired = cleanText(req.body?.qualificationRequired, 160);
      const shiftDetails = cleanText(req.body?.shiftDetails, 100);
      const description = cleanText(req.body?.description, 1200);
      const responsibilities = cleanText(req.body?.responsibilities, 1200);
      const safetyGearProvided = Boolean(req.body?.safetyGearProvided ?? true);

      if (
        !title ||
        !ALLOWED_TRADES.has(tradeRequired) ||
        !opportunityType ||
        !qualificationRequired ||
        !shiftDetails ||
        !description ||
        !responsibilities
      ) {
        return res.status(400).json({ error: 'Please complete all required job fields.' });
      }
      if (!Number.isInteger(stipendMonthly) || stipendMonthly < 5000 || stipendMonthly > 200000) {
        return res.status(400).json({
          error: 'Monthly stipend/salary must be between ₹5,000 and ₹200,000.',
        });
      }
      if (!Number.isInteger(vacancies) || vacancies < 1 || vacancies > 500) {
        return res.status(400).json({ error: 'Vacancies must be between 1 and 500.' });
      }
      if (!Number.isInteger(durationMonths) || durationMonths < 1 || durationMonths > 60) {
        return res.status(400).json({ error: 'Duration must be between 1 and 60 months.' });
      }
      if (!Number.isInteger(minExperienceMonths) || minExperienceMonths < 0 || minExperienceMonths > 120) {
        return res.status(400).json({ error: 'Minimum experience must be 0–120 months.' });
      }

      const created = await createEmployerJob(
        employer.id,
        employer.approvalStatus === 'approved',
        {
          title,
          tradeRequired,
          opportunityType,
          location,
          state,
          stipendMonthly,
          durationMonths,
          vacancies,
          minExperienceMonths,
          qualificationRequired,
          shiftDetails,
          description,
          responsibilities,
          safetyGearProvided,
        }
      );

      res.status(201).json({ job: created });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to create job posting';
      res.status(500).json({ error: message });
    }
  });

  app.delete('/api/employer/jobs/:id', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'employer' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Employer account required.' });
    }
    const jobId = parsePositiveInt(req.params.id);
    if (!jobId) {
      return res.status(400).json({ error: 'Invalid job ID.' });
    }

    try {
      const employer = await getEmployerByUserId(user.id);
      if (!employer) {
        return res.status(403).json({ error: 'Employer profile not found.' });
      }
      const deleted = await deleteEmployerJob(jobId, employer.id);
      if (!deleted) {
        return res.status(404).json({ error: 'Job posting not found for your workshop.' });
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete job posting';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/employer/applications', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'employer' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Employer account required.' });
    }
    try {
      const employer = await getEmployerByUserId(user.id);
      if (!employer) {
        return res.json({ applications: [] });
      }
      const list = await getEmployerApplications(employer.id);
      res.json({ applications: list });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load applicants';
      res.status(500).json({ error: message });
    }
  });

  app.patch('/api/employer/applications/:id', requireAuth, async (req, res) => {
    const user = req.dbUser;
    if (user.role !== 'employer' && user.role !== 'admin') {
      return res.status(403).json({ error: 'Employer account required.' });
    }
    const appId = parsePositiveInt(req.params.id);
    if (!appId) {
      return res.status(400).json({ error: 'Invalid application ID.' });
    }

    const status = cleanText(req.body?.status, 40);
    const employerNote = cleanText(req.body?.employerNote, 400);
    if (!ALLOWED_APP_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Invalid application status value.' });
    }

    try {
      const employer = await getEmployerByUserId(user.id);
      if (!employer) {
        return res.status(403).json({ error: 'Employer profile not found.' });
      }
      const result = await updateEmployerApplicationStatus(
        appId,
        employer.id,
        status,
        employerNote
      );
      if (result.notFound) {
        return res.status(404).json({ error: 'Application not found.' });
      }
      if (result.forbidden) {
        return res.status(403).json({ error: 'You cannot modify applications for another workshop.' });
      }
      res.json({ application: result.application });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to update applicant status';
      res.status(500).json({ error: message });
    }
  });

  app.get('/api/admin/overview', requireAuth, requireAdmin, async (_req, res) => {
    try {
      const overview = await getAdminOverview();
      res.json(overview);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to load admin overview';
      res.status(500).json({ error: message });
    }
  });

  app.patch(
    '/api/admin/employers/:id/status',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const employerId = parsePositiveInt(req.params.id);
      if (!employerId) {
        return res.status(400).json({ error: 'Invalid employer ID.' });
      }
      const status = req.body?.status;
      if (status !== 'approved' && status !== 'rejected' && status !== 'pending') {
        return res.status(400).json({ error: 'Invalid approval status.' });
      }
      try {
        const updated = await adminUpdateEmployerStatus(employerId, status);
        if (!updated) {
          return res.status(404).json({ error: 'Employer not found.' });
        }
        res.json({ employer: updated });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to update employer';
        res.status(500).json({ error: message });
      }
    }
  );

  app.patch(
    '/api/admin/jobs/:id/moderation',
    requireAuth,
    requireAdmin,
    async (req, res) => {
      const jobId = parsePositiveInt(req.params.id);
      if (!jobId) {
        return res.status(400).json({ error: 'Invalid job ID.' });
      }
      const status = req.body?.moderationStatus;
      if (status !== 'approved' && status !== 'removed' && status !== 'pending') {
        return res.status(400).json({ error: 'Invalid moderation status.' });
      }
      try {
        const updated = await adminUpdateJobModeration(jobId, status);
        if (!updated) {
          return res.status(404).json({ error: 'Job posting not found.' });
        }
        res.json({ job: updated });
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Failed to moderate job';
        res.status(500).json({ error: message });
      }
    }
  );

  app.delete('/api/admin/jobs/:id', requireAuth, requireAdmin, async (req, res) => {
    const jobId = parsePositiveInt(req.params.id);
    if (!jobId) {
      return res.status(400).json({ error: 'Invalid job ID.' });
    }
    try {
      const deleted = await adminDeleteJob(jobId);
      if (!deleted) {
        return res.status(404).json({ error: 'Job posting not found.' });
      }
      res.json({ deletedId: deleted.id });
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Failed to delete job';
      res.status(500).json({ error: message });
    }
  });

  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(__dirname, 'dist');
    if (fs.existsSync(path.join(distDir, 'index.html'))) {
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        res.sendFile(path.join(distDir, 'index.html'));
      });
    } else {
      app.get('/', (_req, res) => {
        res.json({ status: 'ok', service: 'KaushalSetu API' });
      });
    }
  } else {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`KaushalSetu portal listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
