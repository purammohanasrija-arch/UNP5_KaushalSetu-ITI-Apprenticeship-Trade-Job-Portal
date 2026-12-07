import { and, desc, eq, gte, ilike, lte, or, sql } from 'drizzle-orm';
import { db } from './index.js';
import {
  applications,
  employers,
  jobs,
  studentProfiles,
  users,
} from './schema.js';

export async function getOrCreateUser(uid, email, displayName, isPrimaryAdmin) {
  try {
    const existing = await db
      .select()
      .from(users)
      .where(eq(users.uid, uid))
      .limit(1);

    if (existing.length > 0) {
      const current = existing[0];
      if (isPrimaryAdmin && current.role !== 'admin') {
        const updated = await db
          .update(users)
          .set({ role: 'admin', email, displayName })
          .where(eq(users.id, current.id))
          .returning();
        return updated[0];
      }
      return current;
    }

    const inserted = await db
      .insert(users)
      .values({
        uid,
        email,
        displayName,
        role: isPrimaryAdmin ? 'admin' : 'student',
      })
      .onConflictDoUpdate({
        target: users.uid,
        set: { email, displayName },
      })
      .returning();

    return inserted[0];
  } catch (error) {
    console.error('Database query failed in getOrCreateUser:', error);
    throw new Error('Unable to load user account.', { cause: error });
  }
}

export async function updateUserRole(userId, role) {
  try {
    const updated = await db
      .update(users)
      .set({ role })
      .where(eq(users.id, userId))
      .returning();
    return updated[0];
  } catch (error) {
    console.error('Database query failed in updateUserRole:', error);
    throw new Error('Unable to update account role.', { cause: error });
  }
}

export async function getPublicStats() {
  try {
    const [jobStats] = await db
      .select({
        activeJobs: sql`count(*)::int`,
        totalVacancies: sql`coalesce(sum(${jobs.vacancies}), 0)::int`,
      })
      .from(jobs)
      .innerJoin(employers, eq(jobs.employerId, employers.id))
      .where(
        and(
          eq(jobs.moderationStatus, 'approved'),
          eq(employers.approvalStatus, 'approved')
        )
      );

    const [empStats] = await db
      .select({
        approvedEmployers: sql`count(*)::int`,
      })
      .from(employers)
      .where(eq(employers.approvalStatus, 'approved'));

    const [stuStats] = await db
      .select({
        registeredStudents: sql`count(*)::int`,
      })
      .from(studentProfiles);

    const [appStats] = await db
      .select({
        totalApplications: sql`count(*)::int`,
        placementsCount: sql`count(*) filter (where ${applications.status} in ('shortlisted', 'selected', 'completed'))::int`,
      })
      .from(applications);

    const tradeRows = await db
      .select({
        trade: jobs.tradeRequired,
        count: sql`count(*)::int`,
        vacancies: sql`coalesce(sum(${jobs.vacancies}), 0)::int`,
      })
      .from(jobs)
      .innerJoin(employers, eq(jobs.employerId, employers.id))
      .where(
        and(
          eq(jobs.moderationStatus, 'approved'),
          eq(employers.approvalStatus, 'approved')
        )
      )
      .groupBy(jobs.tradeRequired)
      .orderBy(desc(sql`count(*)`));

    return {
      activeJobs: jobStats?.activeJobs ?? 0,
      totalVacancies: jobStats?.totalVacancies ?? 0,
      approvedEmployers: empStats?.approvedEmployers ?? 0,
      registeredStudents: stuStats?.registeredStudents ?? 0,
      totalApplications: appStats?.totalApplications ?? 0,
      placementsCount: appStats?.placementsCount ?? 0,
      trades: tradeRows,
    };
  } catch (error) {
    console.error('Database query failed in getPublicStats:', error);
    throw new Error('Unable to load portal statistics.', { cause: error });
  }
}

export async function listApprovedJobs(filters) {
  try {
    const conditions = [
      eq(jobs.moderationStatus, 'approved'),
      eq(employers.approvalStatus, 'approved'),
    ];

    if (filters.trade && filters.trade !== 'All') {
      if (filters.trade.trim().toLowerCase() === 'mechanic') {
        conditions.push(ilike(jobs.tradeRequired, '%Mechanic%'));
      } else {
        conditions.push(eq(jobs.tradeRequired, filters.trade));
      }
    }
    if (filters.location && filters.location !== 'All') {
      conditions.push(ilike(jobs.location, filters.location.trim()));
    }
    if (filters.opportunityType && filters.opportunityType !== 'All') {
      conditions.push(eq(jobs.opportunityType, filters.opportunityType));
    }
    if (typeof filters.minStipend === 'number' && filters.minStipend > 0) {
      conditions.push(gte(jobs.stipendMonthly, filters.minStipend));
    }
    if (filters.experience === 'fresher') {
      conditions.push(lte(jobs.minExperienceMonths, 0));
    } else if (filters.experience === 'experienced') {
      conditions.push(gte(jobs.minExperienceMonths, 6));
    }
    if (filters.q && filters.q.trim().length > 0) {
      const pattern = `%${filters.q.trim()}%`;
      const searchCond = or(
        ilike(jobs.title, pattern),
        ilike(jobs.tradeRequired, pattern),
        ilike(jobs.location, pattern),
        ilike(jobs.state, pattern),
        ilike(jobs.jobCode, pattern),
        ilike(jobs.qualificationRequired, pattern),
        ilike(employers.companyName, pattern),
        ilike(employers.industryType, pattern),
        ilike(jobs.description, pattern)
      );
      if (searchCond) {
        conditions.push(searchCond);
      }
    }

    const rows = await db
      .select({
        id: jobs.id,
        jobCode: jobs.jobCode,
        title: jobs.title,
        tradeRequired: jobs.tradeRequired,
        opportunityType: jobs.opportunityType,
        location: jobs.location,
        state: jobs.state,
        stipendMonthly: jobs.stipendMonthly,
        durationMonths: jobs.durationMonths,
        vacancies: jobs.vacancies,
        minExperienceMonths: jobs.minExperienceMonths,
        qualificationRequired: jobs.qualificationRequired,
        shiftDetails: jobs.shiftDetails,
        description: jobs.description,
        responsibilities: jobs.responsibilities,
        safetyGearProvided: jobs.safetyGearProvided,
        createdAt: jobs.createdAt,
        employerId: employers.id,
        companyName: employers.companyName,
        industryType: employers.industryType,
        registrationCode: employers.registrationCode,
        employerCity: employers.city,
        employerState: employers.state,
        applicantCount: sql`(select count(*)::int from applications where applications.job_id = ${jobs.id})`,
      })
      .from(jobs)
      .innerJoin(employers, eq(jobs.employerId, employers.id))
      .where(and(...conditions))
      .orderBy(desc(jobs.createdAt), desc(jobs.id));

    return rows;
  } catch (error) {
    console.error('Database query failed in listApprovedJobs:', error);
    throw new Error('Unable to load job listings.', { cause: error });
  }
}

export async function getJobDetailById(jobId) {
  try {
    const rows = await db
      .select({
        id: jobs.id,
        jobCode: jobs.jobCode,
        title: jobs.title,
        tradeRequired: jobs.tradeRequired,
        opportunityType: jobs.opportunityType,
        location: jobs.location,
        state: jobs.state,
        stipendMonthly: jobs.stipendMonthly,
        durationMonths: jobs.durationMonths,
        vacancies: jobs.vacancies,
        minExperienceMonths: jobs.minExperienceMonths,
        qualificationRequired: jobs.qualificationRequired,
        shiftDetails: jobs.shiftDetails,
        description: jobs.description,
        responsibilities: jobs.responsibilities,
        safetyGearProvided: jobs.safetyGearProvided,
        moderationStatus: jobs.moderationStatus,
        createdAt: jobs.createdAt,
        employerId: employers.id,
        companyName: employers.companyName,
        industryType: employers.industryType,
        registrationCode: employers.registrationCode,
        employerAddress: employers.address,
        employerCity: employers.city,
        employerState: employers.state,
        employerDescription: employers.description,
        employerApprovalStatus: employers.approvalStatus,
        applicantCount: sql`(select count(*)::int from applications where applications.job_id = ${jobs.id})`,
      })
      .from(jobs)
      .innerJoin(employers, eq(jobs.employerId, employers.id))
      .where(eq(jobs.id, jobId))
      .limit(1);

    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in getJobDetailById:', error);
    throw new Error('Unable to load job details.', { cause: error });
  }
}

export async function getStudentProfileByUserId(userId) {
  try {
    const rows = await db
      .select()
      .from(studentProfiles)
      .where(eq(studentProfiles.userId, userId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in getStudentProfileByUserId:', error);
    throw new Error('Unable to load student profile.', { cause: error });
  }
}

export async function upsertStudentProfile(userId, input) {
  try {
    const rows = await db
      .insert(studentProfiles)
      .values({
        userId,
        ...input,
        updatedAt: new Date(),
      })
      .onConflictDoUpdate({
        target: studentProfiles.userId,
        set: {
          ...input,
          updatedAt: new Date(),
        },
      })
      .returning();
    return rows[0];
  } catch (error) {
    console.error('Database query failed in upsertStudentProfile:', error);
    throw new Error('Unable to save student profile.', { cause: error });
  }
}

export async function getStudentApplications(studentUserId) {
  try {
    return await db
      .select({
        id: applications.id,
        jobId: applications.jobId,
        status: applications.status,
        employerNote: applications.employerNote,
        shiftPreference: applications.shiftPreference,
        coverNote: applications.coverNote,
        resumeUrl: applications.resumeUrl,
        appliedAt: applications.appliedAt,
        updatedAt: applications.updatedAt,
        jobTitle: jobs.title,
        jobCode: jobs.jobCode,
        tradeRequired: jobs.tradeRequired,
        opportunityType: jobs.opportunityType,
        location: jobs.location,
        stipendMonthly: jobs.stipendMonthly,
        companyName: employers.companyName,
        contactPerson: sql`case when ${applications.status} in ('shortlisted', 'selected') then ${employers.contactPerson} else '' end`,
        contactPhone: sql`case when ${applications.status} in ('shortlisted', 'selected') then ${employers.contactPhone} else '' end`,
        contactEmail: sql`case when ${applications.status} in ('shortlisted', 'selected') then ${employers.contactEmail} else '' end`,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .innerJoin(employers, eq(jobs.employerId, employers.id))
      .where(eq(applications.studentUserId, studentUserId))
      .orderBy(desc(applications.appliedAt));
  } catch (error) {
    console.error('Database query failed in getStudentApplications:', error);
    throw new Error('Unable to load your applications.', { cause: error });
  }
}

export async function createApplication(input) {
  try {
    const existing = await db
      .select({ id: applications.id })
      .from(applications)
      .where(
        and(
          eq(applications.jobId, input.jobId),
          eq(applications.studentUserId, input.studentUserId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      return { duplicate: true, application: null };
    }

    const inserted = await db
      .insert(applications)
      .values({
        ...input,
        status: 'applied',
        employerNote: '',
      })
      .returning();

    return { duplicate: false, application: inserted[0] };
  } catch (error) {
    console.error('Database query failed in createApplication:', error);
    throw new Error('Unable to submit application.', { cause: error });
  }
}

export async function getEmployerByUserId(userId) {
  try {
    const rows = await db
      .select()
      .from(employers)
      .where(eq(employers.userId, userId))
      .limit(1);
    return rows[0] ?? null;
  } catch (error) {
    console.error('Database query failed in getEmployerByUserId:', error);
    throw new Error('Unable to load employer profile.', { cause: error });
  }
}

export async function upsertEmployerProfile(userId, isAdminUser, input) {
  try {
    const existing = await getEmployerByUserId(userId);
    if (existing) {
      const updated = await db
        .update(employers)
        .set(input)
        .where(eq(employers.id, existing.id))
        .returning();
      return updated[0];
    }

    const inserted = await db
      .insert(employers)
      .values({
        userId,
        ...input,
        approvalStatus: isAdminUser ? 'approved' : 'pending',
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in upsertEmployerProfile:', error);
    throw new Error('Unable to save workshop profile.', { cause: error });
  }
}

export async function getEmployerJobs(employerId) {
  try {
    return await db
      .select({
        id: jobs.id,
        jobCode: jobs.jobCode,
        title: jobs.title,
        tradeRequired: jobs.tradeRequired,
        opportunityType: jobs.opportunityType,
        location: jobs.location,
        state: jobs.state,
        stipendMonthly: jobs.stipendMonthly,
        durationMonths: jobs.durationMonths,
        vacancies: jobs.vacancies,
        minExperienceMonths: jobs.minExperienceMonths,
        qualificationRequired: jobs.qualificationRequired,
        shiftDetails: jobs.shiftDetails,
        moderationStatus: jobs.moderationStatus,
        createdAt: jobs.createdAt,
        applicantCount: sql`(select count(*)::int from applications where applications.job_id = ${jobs.id})`,
      })
      .from(jobs)
      .where(eq(jobs.employerId, employerId))
      .orderBy(desc(jobs.createdAt));
  } catch (error) {
    console.error('Database query failed in getEmployerJobs:', error);
    throw new Error('Unable to load employer job postings.', { cause: error });
  }
}

export async function createEmployerJob(employerId, employerApproved, input) {
  try {
    const codeSuffix = `${Date.now().toString().slice(-4)}${Math.floor(10 + Math.random() * 89)}`;
    const jobCode = `NAPS-2026-${codeSuffix}`;
    const inserted = await db
      .insert(jobs)
      .values({
        employerId,
        jobCode,
        ...input,
        moderationStatus: employerApproved ? 'approved' : 'pending',
      })
      .returning();
    return inserted[0];
  } catch (error) {
    console.error('Database query failed in createEmployerJob:', error);
    throw new Error('Unable to publish job opening.', { cause: error });
  }
}

export async function deleteEmployerJob(jobId, employerId) {
  try {
    const deleted = await db
      .delete(jobs)
      .where(and(eq(jobs.id, jobId), eq(jobs.employerId, employerId)))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('Database query failed in deleteEmployerJob:', error);
    throw new Error('Unable to delete job posting.', { cause: error });
  }
}

export async function getEmployerApplications(employerId) {
  try {
    return await db
      .select({
        id: applications.id,
        jobId: applications.jobId,
        jobCode: jobs.jobCode,
        jobTitle: jobs.title,
        tradeRequired: jobs.tradeRequired,
        applicantName: applications.applicantName,
        applicantPhone: applications.applicantPhone,
        applicantEmail: applications.applicantEmail,
        itiInstitute: applications.itiInstitute,
        tradeSkill: applications.tradeSkill,
        certNumber: applications.certNumber,
        experienceMonths: applications.experienceMonths,
        shiftPreference: applications.shiftPreference,
        resumeUrl: applications.resumeUrl,
        coverNote: applications.coverNote,
        status: applications.status,
        employerNote: applications.employerNote,
        appliedAt: applications.appliedAt,
        updatedAt: applications.updatedAt,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .where(eq(jobs.employerId, employerId))
      .orderBy(desc(applications.appliedAt));
  } catch (error) {
    console.error('Database query failed in getEmployerApplications:', error);
    throw new Error('Unable to load job applicants.', { cause: error });
  }
}

export async function updateEmployerApplicationStatus(
  applicationId,
  employerId,
  status,
  employerNote
) {
  try {
    const target = await db
      .select({
        id: applications.id,
        jobEmployerId: jobs.employerId,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .where(eq(applications.id, applicationId))
      .limit(1);

    if (target.length === 0) {
      return { notFound: true, forbidden: false, application: null };
    }
    if (target[0].jobEmployerId !== employerId) {
      return { notFound: false, forbidden: true, application: null };
    }

    const updated = await db
      .update(applications)
      .set({
        status,
        employerNote,
        updatedAt: new Date(),
      })
      .where(eq(applications.id, applicationId))
      .returning();

    return { notFound: false, forbidden: false, application: updated[0] };
  } catch (error) {
    console.error('Database query failed in updateEmployerApplicationStatus:', error);
    throw new Error('Unable to update application status.', { cause: error });
  }
}

export async function getAdminOverview() {
  try {
    const allEmployers = await db
      .select({
        id: employers.id,
        companyName: employers.companyName,
        industryType: employers.industryType,
        city: employers.city,
        state: employers.state,
        contactPerson: employers.contactPerson,
        contactPhone: employers.contactPhone,
        contactEmail: employers.contactEmail,
        registrationCode: employers.registrationCode,
        approvalStatus: employers.approvalStatus,
        createdAt: employers.createdAt,
        jobCount: sql`(select count(*)::int from jobs where jobs.employer_id = ${employers.id})`,
      })
      .from(employers)
      .orderBy(desc(employers.createdAt));

    const allJobs = await db
      .select({
        id: jobs.id,
        jobCode: jobs.jobCode,
        title: jobs.title,
        tradeRequired: jobs.tradeRequired,
        opportunityType: jobs.opportunityType,
        location: jobs.location,
        stipendMonthly: jobs.stipendMonthly,
        vacancies: jobs.vacancies,
        moderationStatus: jobs.moderationStatus,
        createdAt: jobs.createdAt,
        companyName: employers.companyName,
        employerApprovalStatus: employers.approvalStatus,
        applicantCount: sql`(select count(*)::int from applications where applications.job_id = ${jobs.id})`,
      })
      .from(jobs)
      .innerJoin(employers, eq(jobs.employerId, employers.id))
      .orderBy(desc(jobs.createdAt));

    const allUsers = await db
      .select({
        id: users.id,
        email: users.email,
        displayName: users.displayName,
        role: users.role,
        createdAt: users.createdAt,
      })
      .from(users)
      .orderBy(desc(users.createdAt));

    const allApplications = await db
      .select({
        id: applications.id,
        applicantName: applications.applicantName,
        itiInstitute: applications.itiInstitute,
        tradeSkill: applications.tradeSkill,
        status: applications.status,
        appliedAt: applications.appliedAt,
        jobTitle: jobs.title,
        jobCode: jobs.jobCode,
        companyName: employers.companyName,
      })
      .from(applications)
      .innerJoin(jobs, eq(applications.jobId, jobs.id))
      .innerJoin(employers, eq(jobs.employerId, employers.id))
      .orderBy(desc(applications.appliedAt));

    const tradeAnalytics = await db
      .select({
        trade: jobs.tradeRequired,
        jobCount: sql`count(distinct ${jobs.id})::int`,
        vacancies: sql`coalesce(sum(distinct ${jobs.vacancies}), 0)::int`,
        applicationCount: sql`count(${applications.id})::int`,
        shortlistedCount: sql`count(${applications.id}) filter (where ${applications.status} in ('shortlisted', 'selected', 'completed'))::int`,
      })
      .from(jobs)
      .leftJoin(applications, eq(applications.jobId, jobs.id))
      .groupBy(jobs.tradeRequired)
      .orderBy(desc(sql`count(distinct ${jobs.id})`));

    const [studentCountRow] = await db
      .select({ count: sql`count(*)::int` })
      .from(studentProfiles);

    const activeJobsCount = allJobs.filter((j) => j.moderationStatus === 'approved').length;
    const approvedEmployersList = allEmployers.filter((e) => e.approvalStatus === 'approved');
    const engagedEmployersCount = approvedEmployersList.filter((e) => Number(e.jobCount) > 0).length;
    const employerEngagementRate =
      approvedEmployersList.length > 0
        ? Math.round((engagedEmployersCount / approvedEmployersList.length) * 100)
        : 0;
    const jobsWithApplicationsCount = allJobs.filter(
      (j) => j.moderationStatus === 'approved' && Number(j.applicantCount) > 0
    ).length;
    const applicationRate =
      activeJobsCount > 0 ? Math.round((jobsWithApplicationsCount / activeJobsCount) * 100) : 0;

    return {
      kpis: {
        registeredStudents: studentCountRow?.count ?? 0,
        totalUsers: allUsers.length,
        totalEmployers: allEmployers.length,
        pendingEmployers: allEmployers.filter((e) => e.approvalStatus === 'pending').length,
        approvedEmployers: approvedEmployersList.length,
        totalJobs: allJobs.length,
        activeJobs: activeJobsCount,
        totalApplications: allApplications.length,
        applicationRate,
        employerEngagementRate,
        completedCount: allApplications.filter((a) => a.status === 'completed').length,
        shortlistedOrSelected: allApplications.filter(
          (a) =>
            a.status === 'shortlisted' || a.status === 'selected' || a.status === 'completed'
        ).length,
      },
      employers: allEmployers,
      jobs: allJobs,
      users: allUsers,
      applications: allApplications,
      tradeAnalytics,
    };
  } catch (error) {
    console.error('Database query failed in getAdminOverview:', error);
    throw new Error('Unable to load admin analytics.', { cause: error });
  }
}

export async function adminUpdateEmployerStatus(employerId, status) {
  try {
    const updated = await db
      .update(employers)
      .set({ approvalStatus: status })
      .where(eq(employers.id, employerId))
      .returning();

    if (updated[0] && status === 'approved') {
      await db
        .update(jobs)
        .set({ moderationStatus: 'approved' })
        .where(and(eq(jobs.employerId, employerId), eq(jobs.moderationStatus, 'pending')));
    }

    return updated[0] ?? null;
  } catch (error) {
    console.error('Database query failed in adminUpdateEmployerStatus:', error);
    throw new Error('Unable to update employer approval status.', { cause: error });
  }
}

export async function adminUpdateJobModeration(jobId, moderationStatus) {
  try {
    const updated = await db
      .update(jobs)
      .set({ moderationStatus })
      .where(eq(jobs.id, jobId))
      .returning();
    return updated[0] ?? null;
  } catch (error) {
    console.error('Database query failed in adminUpdateJobModeration:', error);
    throw new Error('Unable to update job moderation status.', { cause: error });
  }
}

export async function adminDeleteJob(jobId) {
  try {
    const deleted = await db
      .delete(jobs)
      .where(eq(jobs.id, jobId))
      .returning();
    return deleted[0] ?? null;
  } catch (error) {
    console.error('Database query failed in adminDeleteJob:', error);
    throw new Error('Unable to remove job posting.', { cause: error });
  }
}
