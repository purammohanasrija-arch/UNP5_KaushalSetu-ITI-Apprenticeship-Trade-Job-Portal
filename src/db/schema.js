import { relations } from 'drizzle-orm';
import {
  boolean,
  integer,
  pgTable,
  serial,
  text,
  timestamp,
  uniqueIndex,
} from 'drizzle-orm/pg-core';

export const users = pgTable('users', {
  id: serial('id').primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull().default('student'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const studentProfiles = pgTable('student_profiles', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  fullName: text('full_name').notNull(),
  phone: text('phone').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  itiInstitute: text('iti_institute').notNull(),
  primaryTrade: text('primary_trade').notNull(),
  skills: text('skills').array().notNull(),
  certType: text('cert_type').notNull().default('NCVT'),
  certNumber: text('cert_number').notNull(),
  graduationYear: integer('graduation_year').notNull(),
  experienceMonths: integer('experience_months').notNull().default(0),
  resumeUrl: text('resume_url').notNull().default(''),
  resumeSummary: text('resume_summary').notNull().default(''),
  alertsEnabled: boolean('alerts_enabled').notNull().default(true),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const employers = pgTable('employers', {
  id: serial('id').primaryKey(),
  userId: integer('user_id')
    .references(() => users.id, { onDelete: 'cascade' })
    .notNull()
    .unique(),
  companyName: text('company_name').notNull(),
  industryType: text('industry_type').notNull(),
  city: text('city').notNull(),
  state: text('state').notNull(),
  address: text('address').notNull(),
  contactPerson: text('contact_person').notNull(),
  contactPhone: text('contact_phone').notNull(),
  contactEmail: text('contact_email').notNull(),
  registrationCode: text('registration_code').notNull(),
  description: text('description').notNull(),
  approvalStatus: text('approval_status').notNull().default('pending'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const jobs = pgTable('jobs', {
  id: serial('id').primaryKey(),
  employerId: integer('employer_id')
    .references(() => employers.id, { onDelete: 'cascade' })
    .notNull(),
  jobCode: text('job_code').notNull().unique(),
  title: text('title').notNull(),
  tradeRequired: text('trade_required').notNull(),
  opportunityType: text('opportunity_type').notNull(),
  location: text('location').notNull(),
  state: text('state').notNull(),
  stipendMonthly: integer('stipend_monthly').notNull(),
  durationMonths: integer('duration_months').notNull().default(12),
  vacancies: integer('vacancies').notNull().default(1),
  minExperienceMonths: integer('min_experience_months').notNull().default(0),
  qualificationRequired: text('qualification_required').notNull(),
  shiftDetails: text('shift_details').notNull(),
  description: text('description').notNull(),
  responsibilities: text('responsibilities').notNull(),
  safetyGearProvided: boolean('safety_gear_provided').notNull().default(true),
  moderationStatus: text('moderation_status').notNull().default('approved'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const applications = pgTable(
  'applications',
  {
    id: serial('id').primaryKey(),
    jobId: integer('job_id')
      .references(() => jobs.id, { onDelete: 'cascade' })
      .notNull(),
    studentUserId: integer('student_user_id')
      .references(() => users.id, { onDelete: 'cascade' })
      .notNull(),
    applicantName: text('applicant_name').notNull(),
    applicantPhone: text('applicant_phone').notNull(),
    applicantEmail: text('applicant_email').notNull(),
    itiInstitute: text('iti_institute').notNull(),
    tradeSkill: text('trade_skill').notNull(),
    certNumber: text('cert_number').notNull(),
    experienceMonths: integer('experience_months').notNull().default(0),
    shiftPreference: text('shift_preference').notNull(),
    resumeUrl: text('resume_url').notNull().default(''),
    coverNote: text('cover_note').notNull(),
    status: text('status').notNull().default('applied'),
    employerNote: text('employer_note').notNull().default(''),
    appliedAt: timestamp('applied_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [uniqueIndex('applications_job_student_idx').on(table.jobId, table.studentUserId)]
);

export const usersRelations = relations(users, ({ one, many }) => ({
  studentProfile: one(studentProfiles, {
    fields: [users.id],
    references: [studentProfiles.userId],
  }),
  employerProfile: one(employers, {
    fields: [users.id],
    references: [employers.userId],
  }),
  applications: many(applications),
}));

export const studentProfilesRelations = relations(studentProfiles, ({ one }) => ({
  user: one(users, {
    fields: [studentProfiles.userId],
    references: [users.id],
  }),
}));

export const employersRelations = relations(employers, ({ one, many }) => ({
  owner: one(users, {
    fields: [employers.userId],
    references: [users.id],
  }),
  jobs: many(jobs),
}));

export const jobsRelations = relations(jobs, ({ one, many }) => ({
  employer: one(employers, {
    fields: [jobs.employerId],
    references: [employers.id],
  }),
  applications: many(applications),
}));

export const applicationsRelations = relations(applications, ({ one }) => ({
  job: one(jobs, {
    fields: [applications.jobId],
    references: [jobs.id],
  }),
  student: one(users, {
    fields: [applications.studentUserId],
    references: [users.id],
  }),
}));
