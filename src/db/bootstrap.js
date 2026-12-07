import { pool } from './index.js';

export async function ensureDatabaseReady() {
  const client = await pool.connect();
  try {
    const existingTablesRes = await client.query(`
      SELECT count(*)::int AS count
      FROM information_schema.tables
      WHERE table_schema = 'public'
        AND table_name IN ('users', 'student_profiles', 'employers', 'jobs', 'applications')
    `);

    if (Number(existingTablesRes.rows[0]?.count) < 5) {
      await client.query(`
        CREATE TABLE IF NOT EXISTS users (
          id SERIAL PRIMARY KEY,
          uid TEXT NOT NULL UNIQUE,
          email TEXT NOT NULL,
          display_name TEXT NOT NULL,
          role TEXT NOT NULL DEFAULT 'student',
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS student_profiles (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          full_name TEXT NOT NULL,
          phone TEXT NOT NULL,
          city TEXT NOT NULL,
          state TEXT NOT NULL,
          iti_institute TEXT NOT NULL,
          primary_trade TEXT NOT NULL,
          skills TEXT[] NOT NULL,
          cert_type TEXT NOT NULL DEFAULT 'NCVT',
          cert_number TEXT NOT NULL,
          graduation_year INTEGER NOT NULL,
          experience_months INTEGER NOT NULL DEFAULT 0,
          resume_url TEXT NOT NULL DEFAULT '',
          resume_summary TEXT NOT NULL DEFAULT '',
          alerts_enabled BOOLEAN NOT NULL DEFAULT TRUE,
          updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS employers (
          id SERIAL PRIMARY KEY,
          user_id INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
          company_name TEXT NOT NULL,
          industry_type TEXT NOT NULL,
          city TEXT NOT NULL,
          state TEXT NOT NULL,
          address TEXT NOT NULL,
          contact_person TEXT NOT NULL,
          contact_phone TEXT NOT NULL,
          contact_email TEXT NOT NULL,
          registration_code TEXT NOT NULL,
          description TEXT NOT NULL,
          approval_status TEXT NOT NULL DEFAULT 'pending',
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS jobs (
          id SERIAL PRIMARY KEY,
          employer_id INTEGER NOT NULL REFERENCES employers(id) ON DELETE CASCADE,
          job_code TEXT NOT NULL UNIQUE,
          title TEXT NOT NULL,
          trade_required TEXT NOT NULL,
          opportunity_type TEXT NOT NULL,
          location TEXT NOT NULL,
          state TEXT NOT NULL,
          stipend_monthly INTEGER NOT NULL,
          duration_months INTEGER NOT NULL DEFAULT 12,
          vacancies INTEGER NOT NULL DEFAULT 1,
          min_experience_months INTEGER NOT NULL DEFAULT 0,
          qualification_required TEXT NOT NULL,
          shift_details TEXT NOT NULL,
          description TEXT NOT NULL,
          responsibilities TEXT NOT NULL,
          safety_gear_provided BOOLEAN NOT NULL DEFAULT TRUE,
          moderation_status TEXT NOT NULL DEFAULT 'approved',
          created_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE TABLE IF NOT EXISTS applications (
          id SERIAL PRIMARY KEY,
          job_id INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
          student_user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
          applicant_name TEXT NOT NULL,
          applicant_phone TEXT NOT NULL,
          applicant_email TEXT NOT NULL,
          iti_institute TEXT NOT NULL,
          trade_skill TEXT NOT NULL,
          cert_number TEXT NOT NULL,
          experience_months INTEGER NOT NULL DEFAULT 0,
          shift_preference TEXT NOT NULL,
          resume_url TEXT NOT NULL DEFAULT '',
          cover_note TEXT NOT NULL,
          status TEXT NOT NULL DEFAULT 'applied',
          employer_note TEXT NOT NULL DEFAULT '',
          applied_at TIMESTAMP NOT NULL DEFAULT NOW(),
          updated_at TIMESTAMP NOT NULL DEFAULT NOW()
        );

        CREATE UNIQUE INDEX IF NOT EXISTS applications_job_student_idx
          ON applications (job_id, student_user_id);
      `);
    }

    const countRes = await client.query('SELECT count(*)::int AS count FROM employers');
    if (countRes.rows[0]?.count > 0) {
      return;
    }

    await client.query('BEGIN');

    const seedUsers = [
      ['seed-emp-1', 'hr@bharatprecision.in', 'Rajesh Deshmukh', 'employer'],
      ['seed-emp-2', 'apprenticeship@tatasuppliers.in', 'Suresh Kulkarni', 'employer'],
      ['seed-emp-3', 'careers@southernfoundry.in', 'Anitha Krishnan', 'employer'],
      ['seed-emp-4', 'training@shreeelectropower.in', 'Prakash Patel', 'employer'],
      ['seed-emp-5', 'plant.hr@kalyaniautotech.in', 'Vikram Chauhan', 'employer'],
      ['seed-emp-6', 'admin@delhimechatronics.in', 'Deepak Verma', 'employer'],
      ['seed-stu-1', 'rohan.shinde@iti.edu.in', 'Rohan Shinde', 'student'],
      ['seed-stu-2', 'aman.kumar@iti.edu.in', 'Aman Kumar', 'student'],
      ['seed-stu-3', 'karthik.r@iti.edu.in', 'Karthik Raj', 'student'],
      ['seed-stu-4', 'pooja.patel@iti.edu.in', 'Pooja Patel', 'student'],
    ];

    const userIdByUid = {};
    for (const [uid, email, displayName, role] of seedUsers) {
      const res = await client.query(
        `INSERT INTO users (uid, email, display_name, role)
         VALUES ($1, $2, $3, $4)
         ON CONFLICT (uid) DO UPDATE SET display_name = EXCLUDED.display_name
         RETURNING id`,
        [uid, email, displayName, role]
      );
      userIdByUid[uid] = res.rows[0].id;
    }

    const seedEmployers = [
      [
        userIdByUid['seed-emp-1'],
        'Bharat Precision Gears Pvt. Ltd.',
        'Automotive Machining & Gearboxes',
        'Pune',
        'Maharashtra',
        'Plot E-42, MIDC Bhosari, Pune',
        'Rajesh Deshmukh',
        '+91 98230 44110',
        'hr@bharatprecision.in',
        'NAPS-MH-049182',
        'Tier-1 transmission gear plant operating 35+ CNC turning centers, hobbing lines, and metrology labs.',
        'approved',
      ],
      [
        userIdByUid['seed-emp-2'],
        'Jamshedpur Heavy Fabrication Works',
        'Structural Steel & Heavy Engineering',
        'Jamshedpur',
        'Jharkhand',
        'Phase 4, Adityapur Industrial Area, Jamshedpur',
        'Suresh Kulkarni',
        '+91 94311 77290',
        'apprenticeship@tatasuppliers.in',
        'NAPS-JH-028419',
        'ISO-certified heavy steel fabrication workshop building industrial trusses, pressure vessels, and crane girders.',
        'approved',
      ],
      [
        userIdByUid['seed-emp-3'],
        'Southern Switchgear & Controls',
        'Industrial Electrical Panels & Automation',
        'Chennai',
        'Tamil Nadu',
        'No. 18, Ambattur Industrial Estate, Chennai',
        'Anitha Krishnan',
        '+91 98402 66104',
        'careers@southernfoundry.in',
        'NAPS-TN-071904',
        'Manufacturer of LT/HT PCC panels, MCC starters, and PLC automation cabinets for factory utilities.',
        'approved',
      ],
      [
        userIdByUid['seed-emp-4'],
        'Shree ElectroPower & HVAC Systems',
        'Industrial Cooling & MEP Maintenance',
        'Ahmedabad',
        'Gujarat',
        'GIDC Vatva Phase II, Ahmedabad',
        'Prakash Patel',
        '+91 98250 31942',
        'training@shreeelectropower.in',
        'NAPS-GJ-055210',
        'Commercial chiller servicing, VRF installation, and industrial electrical maintenance contractor.',
        'approved',
      ],
      [
        userIdByUid['seed-emp-5'],
        'Kalyani AutoTech Service Hub',
        'Commercial Fleet & Diesel Diagnostics',
        'Bengaluru',
        'Karnataka',
        'Peenya Industrial Area Stage II, Bengaluru',
        'Vikram Chauhan',
        '+91 99001 52480',
        'plant.hr@kalyaniautotech.in',
        'NAPS-KA-061334',
        'Authorized commercial vehicle engine overhaul, hydraulic diagnostics, and EV powertrain workshop.',
        'approved',
      ],
      [
        userIdByUid['seed-emp-6'],
        'Northern Mechatronics Unit',
        'Robotics & Electronics Assembly',
        'Faridabad',
        'Haryana',
        'Sector 24 Industrial Belt, Faridabad',
        'Deepak Verma',
        '+91 98112 40921',
        'admin@delhimechatronics.in',
        'NAPS-HR-082915',
        'Precision PCB assembly, sensor calibration, and industrial servo motor testing unit.',
        'pending',
      ],
    ];

    const employerIds = [];
    for (const row of seedEmployers) {
      const res = await client.query(
        `INSERT INTO employers (
          user_id, company_name, industry_type, city, state, address,
          contact_person, contact_phone, contact_email, registration_code,
          description, approval_status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12) RETURNING id`,
        row
      );
      employerIds.push(res.rows[0].id);
    }

    const seedJobs = [
      [
        employerIds[2],
        'NAPS-2026-EL01',
        'Industrial Panel Electrician Apprentice',
        'Electrician',
        'Apprenticeship (NAPS)',
        'Chennai',
        'Tamil Nadu',
        14500,
        12,
        6,
        0,
        'ITI Electrician (NCVT / SCVT)',
        'Day Shift (08:30 AM – 05:00 PM)',
        'Hands-on NAPS apprenticeship assisting senior wiremen in LT/HT switchgear assembly, busbar termination, and continuity testing.',
        'Read electrical wiring schematics, mount MCB/MCCB breakers, dress control wiring harnesses, and perform megger insulation checks.',
        true,
        'approved',
      ],
      [
        employerIds[0],
        'NAPS-2026-EL02',
        'Plant Maintenance Electrician',
        'Electrician',
        'Full-Time Trade Job',
        'Pune',
        'Maharashtra',
        18500,
        24,
        4,
        6,
        'ITI Electrician + Wireman Permit Preferred',
        'Rotational Shifts',
        'Maintain 3-phase CNC power feeders, star-delta motor starters, overhead crane hoists, and shop-floor lighting distribution.',
        'Perform preventive maintenance on LT panels, troubleshoot contactor faults, and log daily power factor readings.',
        true,
        'approved',
      ],
      [
        employerIds[1],
        'NAPS-2026-WL01',
        'TIG & MIG Structural Welder Apprentice',
        'Welder',
        'Apprenticeship (NAPS)',
        'Jamshedpur',
        'Jharkhand',
        15000,
        12,
        5,
        0,
        'ITI Welder (Gas & Electric)',
        'Day Shift (08:00 AM – 04:30 PM)',
        'Apprenticeship focused on 3G/4G structural steel welding, MIG seam fabrication, and dye-penetrant weld inspection.',
        'Prepare bevel joints, set wire feed and shielding gas parameters, execute fillet and butt welds, and follow hot-work PPE rules.',
        true,
        'approved',
      ],
      [
        employerIds[0],
        'NAPS-2026-FT01',
        'Tool Room & Assembly Fitter Apprentice',
        'Fitter',
        'Apprenticeship (NAPS)',
        'Pune',
        'Maharashtra',
        13800,
        12,
        8,
        0,
        'ITI Fitter (NCVT / SCVT)',
        'Day Shift (08:30 AM – 05:00 PM)',
        'Shop-floor training in precision gearbox sub-assembly, bearing press fitting, and dial-gauge runout verification.',
        'Measure tolerances using vernier calipers and micrometers, deburr machined housings, and assemble bevel gear shafts.',
        true,
        'approved',
      ],
      [
        employerIds[1],
        'NAPS-2026-FT02',
        'Heavy Mechanical Pipe & Structure Fitter',
        'Fitter',
        'Full-Time Trade Job',
        'Jamshedpur',
        'Jharkhand',
        19000,
        24,
        8,
        12,
        'ITI Fitter with Fabrication Experience',
        'Day Shift (08:00 AM – 05:00 PM)',
        'Full-time role reading orthographic fabrication drawings and fitting heavy steel gussets, flanges, and industrial pipe spools.',
        'Mark layout templates, align flange bolt holes, tack-fit structural assemblies, and coordinate with certified welders.',
        true,
        'approved',
      ],
      [
        employerIds[0],
        'NAPS-2026-CN01',
        'CNC Turning & VMC Operator Apprentice',
        'CNC Machinist',
        'Apprenticeship (NAPS)',
        'Pune',
        'Maharashtra',
        16000,
        12,
        6,
        0,
        'ITI Machinist / Turner',
        'Rotational Shifts',
        'Operate Fanuc-controlled CNC lathes and VMC milling centers producing automotive shafts with micron-level inspection.',
        'Load steel blanks, verify tool wear offsets, perform first-piece quality checks with bore gauges, and keep coolant logs.',
        true,
        'approved',
      ],
      [
        employerIds[4],
        'NAPS-2026-MM01',
        'Diesel & Commercial Motor Mechanic',
        'Motor Mechanic',
        'Full-Time Trade Job',
        'Bengaluru',
        'Karnataka',
        17500,
        24,
        4,
        6,
        'ITI Mechanic Motor Vehicle (MMV)',
        'Day Shift (09:00 AM – 06:00 PM)',
        'Diagnose and service BS-VI diesel powertrains, air-brake assemblies, and suspension systems for commercial fleets.',
        'Use OBD diagnostic scanners, replace clutch plates and injectors, and complete vehicle roadworthiness checklists.',
        true,
        'approved',
      ],
      [
        employerIds[3],
        'NAPS-2026-HV01',
        'Industrial Chiller & HVAC Technician Apprentice',
        'HVAC Technician',
        'Apprenticeship (NAPS)',
        'Ahmedabad',
        'Gujarat',
        14000,
        12,
        4,
        0,
        'ITI Refrigeration & Air Conditioning',
        'Day Shift (09:00 AM – 05:30 PM)',
        'Learn commercial VRF piping, copper brazing, vacuuming, and refrigerant charging on pharmaceutical plant chillers.',
        'Inspect AHU belts and filters, check manifold pressure readings, braze copper lines, and document preventive logs.',
        true,
        'approved',
      ],
      [
        employerIds[2],
        'NAPS-2026-EM01',
        'PLC Cabinet & Electronics Mechanic',
        'Electronics Mechanic',
        'Full-Time Trade Job',
        'Chennai',
        'Tamil Nadu',
        18000,
        24,
        3,
        6,
        'ITI Electronics Mechanic / Diploma',
        'Day Shift (08:30 AM – 05:00 PM)',
        'Assemble, solder, and bench-test industrial PLC I/O modules, SMPS units, and proximity sensor control racks.',
        'Perform oscilloscope signal verification, wire DIN-rail relays, and troubleshoot fault indicators during factory acceptance tests.',
        true,
        'approved',
      ],
      [
        employerIds[0],
        'NAPS-2026-TR01',
        'Conventional Lathe & Gear Turner Apprentice',
        'Turner',
        'Apprenticeship (NAPS)',
        'Pune',
        'Maharashtra',
        13500,
        12,
        3,
        0,
        'ITI Turner (NCVT / SCVT)',
        'Day Shift (08:30 AM – 05:00 PM)',
        'Master precision step-turning, internal boring, taper turning, and metric thread cutting on heavy center lathes.',
        'Grind HSS cutting tools, dial-true 4-jaw chucks, cut external/internal threads, and inspect surface finish.',
        true,
        'approved',
      ],
    ];

    const jobIds = [];
    for (const row of seedJobs) {
      const res = await client.query(
        `INSERT INTO jobs (
          employer_id, job_code, title, trade_required, opportunity_type,
          location, state, stipend_monthly, duration_months, vacancies,
          min_experience_months, qualification_required, shift_details,
          description, responsibilities, safety_gear_provided, moderation_status
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17) RETURNING id`,
        row
      );
      jobIds.push(res.rows[0].id);
    }

    const seedStudents = [
      [
        userIdByUid['seed-stu-1'],
        'Rohan Shinde',
        '+91 98234 11220',
        'Pune',
        'Maharashtra',
        'Government ITI Aundh, Pune',
        'Electrician',
        ['LT Switchgear Wiring', 'Star-Delta Starters', 'Multimeter Diagnostics'],
        'NCVT',
        'NCVT-2025-MH-88412',
        2025,
        0,
        '',
        'Completed 2-year Electrician trade with practical panel wiring and 3-phase induction motor testing.',
        true,
      ],
      [
        userIdByUid['seed-stu-2'],
        'Aman Kumar',
        '+91 94310 55891',
        'Jamshedpur',
        'Jharkhand',
        'Government ITI Jamshedpur',
        'Welder',
        ['TIG Welding', 'MIG Structural Fabrication', 'Arc Welding 3G'],
        'NCVT',
        'NCVT-2025-JH-34109',
        2025,
        6,
        '',
        '6 months workshop internship in structural steel fabrication and overhead beam assembly.',
        true,
      ],
      [
        userIdByUid['seed-stu-3'],
        'Karthik Raj',
        '+91 98401 77213',
        'Chennai',
        'Tamil Nadu',
        'Government ITI Guindy, Chennai',
        'Fitter',
        ['Vernier & Micrometer Metrology', 'Bearing Assembly', 'Blueprint Reading'],
        'NCVT',
        'NCVT-2024-TN-66120',
        2024,
        12,
        '',
        '1 year shop-floor experience fitting precision mechanical sub-assemblies and hydraulic valves.',
        true,
      ],
      [
        userIdByUid['seed-stu-4'],
        'Pooja Patel',
        '+91 98251 88402',
        'Ahmedabad',
        'Gujarat',
        'ITI Kubernagar, Ahmedabad',
        'Electronics Mechanic',
        ['PLC I/O Wiring', 'PCB Soldering', 'Oscilloscope Testing'],
        'SCVT',
        'SCVT-2025-GJ-19204',
        2025,
        0,
        '',
        'Trained in industrial sensor interfacing, SMPS troubleshooting, and panel wiring.',
        true,
      ],
    ];

    for (const row of seedStudents) {
      await client.query(
        `INSERT INTO student_profiles (
          user_id, full_name, phone, city, state, iti_institute, primary_trade,
          skills, cert_type, cert_number, graduation_year, experience_months,
          resume_url, resume_summary, alerts_enabled
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15)`,
        row
      );
    }

    const seedApps = [
      [
        jobIds[0],
        userIdByUid['seed-stu-1'],
        'Rohan Shinde',
        '+91 98234 11220',
        'rohan.shinde@iti.edu.in',
        'Government ITI Aundh, Pune',
        'Electrician',
        'NCVT-2025-MH-88412',
        0,
        'Day Shift',
        '',
        'Completed practical LT panel wiring and motor starter lab assessments.',
        'shortlisted',
        'Shortlisted for practical wiring test on Friday 10:00 AM.',
      ],
      [
        jobIds[2],
        userIdByUid['seed-stu-2'],
        'Aman Kumar',
        '+91 94310 55891',
        'aman.kumar@iti.edu.in',
        'Government ITI Jamshedpur',
        'Welder',
        'NCVT-2025-JH-34109',
        6,
        'Day Shift',
        '',
        'Certified in 3G MIG and TIG butt welds with 6 months shop experience.',
        'selected',
        'Selected for 12-month NAPS welding apprenticeship batch.',
      ],
      [
        jobIds[3],
        userIdByUid['seed-stu-3'],
        'Karthik Raj',
        '+91 98401 77213',
        'karthik.r@iti.edu.in',
        'Government ITI Guindy, Chennai',
        'Fitter',
        'NCVT-2024-TN-66120',
        12,
        'Day Shift',
        '',
        'Experienced in gearbox assembly and micrometer quality checks.',
        'under_review',
        '',
      ],
      [
        jobIds[8],
        userIdByUid['seed-stu-4'],
        'Pooja Patel',
        '+91 98251 88402',
        'pooja.patel@iti.edu.in',
        'ITI Kubernagar, Ahmedabad',
        'Electronics Mechanic',
        'SCVT-2025-GJ-19204',
        0,
        'Day Shift',
        '',
        'Strong hands-on background in PLC relays and bench multimeter testing.',
        'applied',
        '',
      ],
    ];

    for (const row of seedApps) {
      await client.query(
        `INSERT INTO applications (
          job_id, student_user_id, applicant_name, applicant_phone, applicant_email,
          iti_institute, trade_skill, cert_number, experience_months,
          shift_preference, resume_url, cover_note, status, employer_note
        ) VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14)`,
        row
      );
    }

    await client.query('COMMIT');
    console.log('Initialized PostgreSQL schema and seeded initial KaushalSetu records.');
  } catch (error) {
    await client.query('ROLLBACK').catch(() => {});
    throw error;
  } finally {
    client.release();
  }
}
