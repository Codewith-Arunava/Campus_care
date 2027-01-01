import { Pool } from 'pg';
import bcrypt from 'bcryptjs';

const connectionString =
  process.env.DATABASE_URL || 'postgresql://postgres:postgres@localhost:5432/campuscare';

export const pool = new Pool({
  connectionString,
  ssl: process.env.PGSSL === 'true' ? { rejectUnauthorized: false } : undefined,
});

export function normalizePhone(raw) {
  if (!raw) return '';
  return String(raw).replace(/[\s\-()]/g, '').trim();
}

const makeIllustration = (bg, accent, label, sub) =>
  `data:image/svg+xml;utf8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" width="640" height="380" viewBox="0 0 640 380">
      <rect width="640" height="380" fill="${bg}"/>
      <rect x="28" y="28" width="584" height="324" rx="16" fill="#ffffff" stroke="${accent}" stroke-width="3" stroke-dasharray="8 6"/>
      <circle cx="320" cy="148" r="42" fill="${accent}" fill-opacity="0.14"/>
      <path d="M302 148h36M320 130v36" stroke="${accent}" stroke-width="5" stroke-linecap="round"/>
      <text x="320" y="228" font-family="Inter, Arial, sans-serif" font-size="22" font-weight="700" fill="#0f2942" text-anchor="middle">${label}</text>
      <text x="320" y="258" font-family="Inter, Arial, sans-serif" font-size="14" fill="#475569" text-anchor="middle">${sub}</text>
    </svg>`
  )}`;

export async function initDatabase() {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id TEXT PRIMARY KEY,
      role TEXT NOT NULL CHECK(role IN ('student', 'staff', 'admin')),
      name TEXT NOT NULL,
      email TEXT,
      phone TEXT,
      phone_normalized TEXT,
      password_hash TEXT NOT NULL,
      avatar_initials TEXT NOT NULL,
      roll_no TEXT,
      academic_department TEXT,
      semester TEXT,
      hostel_block TEXT,
      employee_id TEXT,
      department_id TEXT,
      designation TEXT,
      shift TEXT,
      office TEXT,
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );

    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_email_unique
      ON users (lower(email)) WHERE email IS NOT NULL AND email <> '';

    CREATE UNIQUE INDEX IF NOT EXISTS idx_users_phone_unique
      ON users (phone_normalized) WHERE phone_normalized IS NOT NULL AND phone_normalized <> '';

    CREATE TABLE IF NOT EXISTS password_resets (
      id TEXT PRIMARY KEY,
      user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
      code TEXT NOT NULL,
      expires_at TIMESTAMPTZ NOT NULL,
      used BOOLEAN NOT NULL DEFAULT FALSE
    );

    CREATE TABLE IF NOT EXISTS complaints (
      id TEXT PRIMARY KEY,
      title TEXT NOT NULL,
      category TEXT NOT NULL,
      building TEXT NOT NULL,
      floor_room TEXT NOT NULL,
      description TEXT NOT NULL,
      photo_url TEXT,
      after_repair_photo_url TEXT,
      status TEXT NOT NULL,
      priority TEXT NOT NULL,
      student_id TEXT NOT NULL,
      student_name TEXT NOT NULL,
      student_roll_no TEXT NOT NULL,
      student_email TEXT NOT NULL,
      student_phone TEXT NOT NULL,
      assigned_department_id TEXT,
      assigned_date TIMESTAMPTZ,
      expected_resolution_date TEXT,
      submitted_at TIMESTAMPTZ NOT NULL,
      updated_at TIMESTAMPTZ NOT NULL,
      resolved_at TIMESTAMPTZ,
      admin_remarks TEXT,
      work_remarks TEXT,
      resolution_notes TEXT,
      delay_reason TEXT,
      reopen_reason TEXT,
      progress_percent INTEGER NOT NULL DEFAULT 10,
      rating INTEGER,
      rating_feedback TEXT,
      sla_escalated BOOLEAN NOT NULL DEFAULT FALSE
    );

    CREATE TABLE IF NOT EXISTS timeline_events (
      id TEXT PRIMARY KEY,
      complaint_id TEXT NOT NULL REFERENCES complaints(id) ON DELETE CASCADE,
      status TEXT NOT NULL,
      title TEXT NOT NULL,
      description TEXT NOT NULL,
      actor TEXT NOT NULL,
      actor_role TEXT NOT NULL,
      timestamp TIMESTAMPTZ NOT NULL
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id TEXT PRIMARY KEY,
      target_role TEXT NOT NULL,
      target_department_id TEXT,
      complaint_id TEXT NOT NULL,
      title TEXT NOT NULL,
      message TEXT NOT NULL,
      type TEXT NOT NULL,
      read BOOLEAN NOT NULL DEFAULT FALSE,
      created_at TIMESTAMPTZ NOT NULL
    );
  `);

  const { rows: userCountRows } = await pool.query('SELECT COUNT(*)::int AS count FROM users');
  if (userCountRows[0]?.count === 0) {
    const defaultHash = bcrypt.hashSync('password123', 10);
    const now = new Date().toISOString();

    const insertUserSql = `
      INSERT INTO users (
        id, role, name, email, phone, phone_normalized, password_hash, avatar_initials,
        roll_no, academic_department, semester, hostel_block,
        employee_id, department_id, designation, shift, office, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)
    `;

    await pool.query(insertUserSql, [
      'STU-2026-104', 'student', 'Aarav Sharma', 'aarav.sharma@campuscare.edu',
      '+91 98765 43210', normalizePhone('+91 98765 43210'), defaultHash, 'AS',
      '22CS104', 'B.Tech Computer Science & Engineering', '6th Semester', 'Boys Hostel 2, Room 214',
      null, null, null, null, null, now,
    ]);

    await pool.query(insertUserSql, [
      'ADM-001', 'admin', 'Dr. Meera Nair', 'meera.nair@campuscare.edu',
      '+91 98100 55400', normalizePhone('+91 98100 55400'), defaultHash, 'MN',
      null, null, null, null,
      null, null, 'Dean of Campus Operations', null, 'Administration Block, Room 102', now,
    ]);

    await pool.query(insertUserSql, [
      'STF-EL-04', 'staff', 'Rajesh Kumar', 'rajesh.kumar@campuscare.edu',
      '+91 98201 11202', normalizePhone('+91 98201 11202'), defaultHash, 'RK',
      null, null, null, null,
      'EMP-2041', 'electrical', 'Senior Electrical Technician', 'Morning (8:00 AM – 4:00 PM)', null, now,
    ]);
  }

  const { rows: cmpCountRows } = await pool.query('SELECT COUNT(*)::int AS count FROM complaints');
  if (cmpCountRows[0]?.count === 0) {
    await seedInitialComplaints();
  }
}

async function seedInitialComplaints() {
  const complaints = [
    {
      id: 'CMP-2026-1042',
      title: 'Projector flickering and HDMI port loose in Lecture Hall 204',
      category: 'Classroom Equipment',
      building: 'Academic Block A',
      floorRoom: '2nd Floor, Room 204',
      description: 'The ceiling-mounted Epson projector flickers every few minutes during lectures, and the wall HDMI plate has a loose connection causing signal drops.',
      photoUrl: makeIllustration('#f0fdfa', '#0d9488', 'Lecture Hall 204 — Projector Issue', 'Submitted photo: Flickering display & loose HDMI wall plate'),
      status: 'In Progress',
      priority: 'High',
      studentId: 'STU-2026-104',
      studentName: 'Aarav Sharma',
      studentRollNo: '22CS104',
      studentEmail: 'aarav.sharma@campuscare.edu',
      studentPhone: '+91 98765 43210',
      assignedDepartmentId: 'it-support',
      assignedDate: '2026-12-18T10:15:00Z',
      expectedResolutionDate: '2026-12-22',
      submittedAt: '2026-12-18T08:40:00Z',
      updatedAt: '2026-12-20T11:30:00Z',
      adminRemarks: 'Priority raised to High as morning CSE lectures are impacted.',
      workRemarks: 'Inspected HDMI wall faceplate; replacement coupler ordered from central store.',
      progressPercent: 65,
      timeline: [
        { id: 'tl-1', status: 'Submitted', title: 'Complaint Submitted', description: 'Complaint filed by Aarav Sharma (22CS104).', actor: 'Aarav Sharma', actorRole: 'student', timestamp: '2026-12-18T08:40:00Z' },
        { id: 'tl-2', status: 'Under Review', title: 'Reviewed by Administration', description: 'Administration verified room schedule and equipment tag.', actor: 'Dr. Meera Nair', actorRole: 'admin', timestamp: '2026-12-18T09:30:00Z' },
        { id: 'tl-3', status: 'Assigned', title: 'Assigned to IT Support', description: 'Assigned with High priority. Expected resolution: Dec 22, 2026.', actor: 'Dr. Meera Nair', actorRole: 'admin', timestamp: '2026-12-18T10:15:00Z' },
        { id: 'tl-4', status: 'Accepted', title: 'Task Accepted by IT Support', description: 'Ananya Deshmukh accepted the assignment.', actor: 'Ananya Deshmukh', actorRole: 'staff', timestamp: '2026-12-18T11:00:00Z' },
        { id: 'tl-5', status: 'In Progress', title: 'Work Started & Progress Updated (65%)', description: 'Inspected HDMI wall faceplate; replacement coupler ordered from central store.', actor: 'Ananya Deshmukh', actorRole: 'staff', timestamp: '2026-12-20T11:30:00Z' },
      ],
    },
    {
      id: 'CMP-2026-1045',
      title: 'Ceiling fan making loud grinding noise and sparking near switchboard',
      category: 'Electrical Issues',
      building: 'Boys Hostel 2',
      floorRoom: '2nd Floor, Room 214',
      description: 'One of the two ceiling fans in Room 214 makes a metallic grinding sound at medium speed and the regulator switch sparks slightly when turned on.',
      photoUrl: makeIllustration('#fef2f2', '#dc2626', 'Boys Hostel 2 — Electrical Hazard', 'Submitted photo: Switchboard regulator & fan unit'),
      status: 'Assigned',
      priority: 'Urgent',
      studentId: 'STU-2026-104',
      studentName: 'Aarav Sharma',
      studentRollNo: '22CS104',
      studentEmail: 'aarav.sharma@campuscare.edu',
      studentPhone: '+91 98765 43210',
      assignedDepartmentId: 'electrical',
      assignedDate: '2026-12-21T09:10:00Z',
      expectedResolutionDate: '2026-12-21',
      submittedAt: '2026-12-21T07:55:00Z',
      updatedAt: '2026-12-21T09:10:00Z',
      adminRemarks: 'Marked Urgent due to switchboard sparking. Please inspect today.',
      progressPercent: 25,
      timeline: [
        { id: 'tl-201', status: 'Submitted', title: 'Complaint Submitted', description: 'Urgent electrical issue reported in Boys Hostel 2, Room 214.', actor: 'Aarav Sharma', actorRole: 'student', timestamp: '2026-12-21T07:55:00Z' },
        { id: 'tl-202', status: 'Assigned', title: 'Assigned to Electrical Department', description: 'Assigned with Urgent priority. Expected completion: Dec 21, 2026.', actor: 'Dr. Meera Nair', actorRole: 'admin', timestamp: '2026-12-21T09:10:00Z' },
      ],
    },
    {
      id: 'CMP-2026-1039',
      title: 'Water cooler leaking continuously near 1st floor corridor',
      category: 'Water and Plumbing',
      building: 'Science & Engineering Complex',
      floorRoom: '1st Floor, East Corridor',
      description: 'The stainless steel drinking water cooler is leaking from the bottom drain pipe, creating a slippery puddle outside Lab 106.',
      photoUrl: makeIllustration('#eff6ff', '#2563eb', 'Science Complex — Water Leak', 'Submitted photo: Leaking drain valve under cooler'),
      afterRepairPhotoUrl: makeIllustration('#ecfdf5', '#059669', 'After Repair — Leak Sealed', 'Staff photo: New PVC elbow & seal installed, floor dried'),
      status: 'Resolved',
      priority: 'High',
      studentId: 'STU-2026-104',
      studentName: 'Aarav Sharma',
      studentRollNo: '22CS104',
      studentEmail: 'aarav.sharma@campuscare.edu',
      studentPhone: '+91 98765 43210',
      assignedDepartmentId: 'plumbing',
      assignedDate: '2026-12-16T12:00:00Z',
      expectedResolutionDate: '2026-12-17',
      submittedAt: '2026-12-16T10:20:00Z',
      updatedAt: '2026-12-19T16:40:00Z',
      resolvedAt: '2026-12-19T16:40:00Z',
      adminRemarks: 'Coordinate with housekeeping to mop area once fixed.',
      resolutionNotes: 'Replaced cracked drain elbow and tightened inlet valve. Tested for 30 minutes with zero leakage.',
      progressPercent: 100,
      timeline: [
        { id: 'tl-301', status: 'Submitted', title: 'Complaint Submitted', description: 'Water cooler leak reported in Science & Engineering Complex.', actor: 'Aarav Sharma', actorRole: 'student', timestamp: '2026-12-16T10:20:00Z' },
        { id: 'tl-302', status: 'Assigned', title: 'Assigned to Plumbing Department', description: 'Assigned with High priority.', actor: 'Dr. Meera Nair', actorRole: 'admin', timestamp: '2026-12-16T12:00:00Z' },
        { id: 'tl-303', status: 'In Progress', title: 'Repair Work Started', description: 'Technician shut off main valve and inspected drain line.', actor: 'Mohammed Irfan', actorRole: 'staff', timestamp: '2026-12-17T09:15:00Z' },
        { id: 'tl-304', status: 'Resolved', title: 'Marked Resolved by Plumbing Department', description: 'Replaced cracked drain elbow and tightened inlet valve. Tested for 30 minutes with zero leakage.', actor: 'Mohammed Irfan', actorRole: 'staff', timestamp: '2026-12-19T16:40:00Z' },
      ],
    },
    {
      id: 'CMP-2026-1048',
      title: 'Broken study desk hinges in Central Library silent reading zone',
      category: 'Furniture and Infrastructure',
      building: 'Central Library',
      floorRoom: '3rd Floor, Desk Row C-12',
      description: 'Two wooden study carrels in Row C have loose side partitions and broken chair armrests, making them unsafe to lean on.',
      status: 'Submitted',
      priority: 'Medium',
      studentId: 'STU-2026-104',
      studentName: 'Aarav Sharma',
      studentRollNo: '22CS104',
      studentEmail: 'aarav.sharma@campuscare.edu',
      studentPhone: '+91 98765 43210',
      submittedAt: '2026-12-21T13:15:00Z',
      updatedAt: '2026-12-21T13:15:00Z',
      progressPercent: 10,
      timeline: [
        { id: 'tl-401', status: 'Submitted', title: 'Complaint Submitted', description: 'Complaint filed by Aarav Sharma (22CS104). Awaiting administration review.', actor: 'Aarav Sharma', actorRole: 'student', timestamp: '2026-12-21T13:15:00Z' },
      ],
    },
    {
      id: 'CMP-2026-1031',
      title: 'Wi-Fi dead zone in Hostel 2 West Wing study lounge',
      category: 'Internet and Wi-Fi',
      building: 'Boys Hostel 2',
      floorRoom: '3rd Floor, West Study Lounge',
      description: 'Signal drops to 1 bar and disconnects every 5 minutes during evening hours. Access point AP-BH2-3W appears offline.',
      status: 'Closed',
      priority: 'High',
      studentId: 'STU-2026-104',
      studentName: 'Aarav Sharma',
      studentRollNo: '22CS104',
      studentEmail: 'aarav.sharma@campuscare.edu',
      studentPhone: '+91 98765 43210',
      assignedDepartmentId: 'it-support',
      assignedDate: '2026-12-10T10:00:00Z',
      expectedResolutionDate: '2026-12-12',
      submittedAt: '2026-12-10T08:30:00Z',
      updatedAt: '2026-12-12T18:00:00Z',
      resolvedAt: '2026-12-12T14:20:00Z',
      resolutionNotes: 'Replaced faulty PoE injector on switch port 14 and rebooted AP-BH2-3W. Verified 180 Mbps throughput.',
      progressPercent: 100,
      rating: 5,
      ratingFeedback: 'Fast fix, Wi-Fi speed is great now!',
      timeline: [
        { id: 'tl-501', status: 'Submitted', title: 'Complaint Submitted', description: 'Wi-Fi connectivity issue reported.', actor: 'Aarav Sharma', actorRole: 'student', timestamp: '2026-12-10T08:30:00Z' },
        { id: 'tl-502', status: 'Assigned', title: 'Assigned to IT Support', description: 'Assigned to IT Support with High priority.', actor: 'Dr. Meera Nair', actorRole: 'admin', timestamp: '2026-12-10T10:00:00Z' },
        { id: 'tl-503', status: 'Resolved', title: 'Resolved by IT Support', description: 'Replaced faulty PoE injector and verified throughput.', actor: 'Ananya Deshmukh', actorRole: 'staff', timestamp: '2026-12-12T14:20:00Z' },
        { id: 'tl-504', status: 'Closed', title: 'Resolution Confirmed by Student', description: 'Student verified Wi-Fi stability and closed the complaint (Rated 5/5).', actor: 'Aarav Sharma', actorRole: 'student', timestamp: '2026-12-12T18:00:00Z' },
      ],
    },
    {
      id: 'CMP-2026-1036',
      title: 'Washroom exhaust fan not working & odor issue',
      category: 'Cleanliness and Sanitation',
      building: 'Academic Block B',
      floorRoom: 'Ground Floor, Restroom G-04',
      description: 'Exhaust fan is non-functional and floor drain needs deep cleaning and sanitization before morning classes.',
      status: 'Accepted',
      priority: 'High',
      studentId: 'STU-2026-219',
      studentName: 'Priya Menon',
      studentRollNo: '23EC045',
      studentEmail: 'priya.menon@campuscare.edu',
      studentPhone: '+91 98112 33445',
      assignedDepartmentId: 'housekeeping',
      assignedDate: '2026-12-17T09:00:00Z',
      expectedResolutionDate: '2026-12-18',
      submittedAt: '2026-12-17T08:05:00Z',
      updatedAt: '2026-12-17T10:30:00Z',
      adminRemarks: 'Overdue check needed — coordinate with Electrical if fan motor is burnt.',
      progressPercent: 35,
      timeline: [
        { id: 'tl-601', status: 'Submitted', title: 'Complaint Submitted', description: 'Sanitation & exhaust issue reported by Priya Menon (23EC045).', actor: 'Priya Menon', actorRole: 'student', timestamp: '2026-12-17T08:05:00Z' },
        { id: 'tl-602', status: 'Assigned', title: 'Assigned to Housekeeping', description: 'Assigned with High priority. Expected completion: Dec 18, 2026.', actor: 'Dr. Meera Nair', actorRole: 'admin', timestamp: '2026-12-17T09:00:00Z' },
        { id: 'tl-603', status: 'Accepted', title: 'Task Accepted by Housekeeping', description: 'Lakshmi Devi accepted the task and scheduled deep cleaning.', actor: 'Lakshmi Devi', actorRole: 'staff', timestamp: '2026-12-17T10:30:00Z' },
      ],
    },
  ];

  const insertComplaintSql = `
    INSERT INTO complaints (
      id, title, category, building, floor_room, description, photo_url, after_repair_photo_url,
      status, priority, student_id, student_name, student_roll_no, student_email, student_phone,
      assigned_department_id, assigned_date, expected_resolution_date, submitted_at, updated_at,
      resolved_at, admin_remarks, work_remarks, resolution_notes, delay_reason, reopen_reason,
      progress_percent, rating, rating_feedback, sla_escalated
    ) VALUES (
      $1, $2, $3, $4, $5, $6, $7, $8,
      $9, $10, $11, $12, $13, $14, $15,
      $16, $17, $18, $19, $20,
      $21, $22, $23, $24, $25, $26,
      $27, $28, $29, $30
    )
  `;

  const insertTimelineSql = `
    INSERT INTO timeline_events (id, complaint_id, status, title, description, actor, actor_role, timestamp)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
  `;

  for (const c of complaints) {
    await pool.query(insertComplaintSql, [
      c.id, c.title, c.category, c.building, c.floorRoom, c.description,
      c.photoUrl ?? null, c.afterRepairPhotoUrl ?? null, c.status, c.priority,
      c.studentId, c.studentName, c.studentRollNo, c.studentEmail, c.studentPhone,
      c.assignedDepartmentId ?? null, c.assignedDate ?? null, c.expectedResolutionDate ?? null,
      c.submittedAt, c.updatedAt, c.resolvedAt ?? null, c.adminRemarks ?? null,
      c.workRemarks ?? null, c.resolutionNotes ?? null, c.delayReason ?? null,
      c.reopenReason ?? null, c.progressPercent ?? 10, c.rating ?? null, c.ratingFeedback ?? null, false,
    ]);
    for (const ev of c.timeline) {
      await pool.query(insertTimelineSql, [
        ev.id, c.id, ev.status, ev.title, ev.description, ev.actor, ev.actorRole, ev.timestamp,
      ]);
    }
  }

  const notifications = [
    { id: 'notif-1', targetRole: 'student', targetDepartmentId: null, complaintId: 'CMP-2026-1039', title: 'Resolution Ready for Verification', message: 'Plumbing Department marked CMP-2026-1039 (Water cooler leak) as Resolved. Please verify and confirm.', type: 'success', read: false, createdAt: '2026-12-19T16:40:00Z' },
    { id: 'notif-2', targetRole: 'student', targetDepartmentId: null, complaintId: 'CMP-2026-1045', title: 'Urgent Complaint Assigned', message: 'Your complaint CMP-2026-1045 has been assigned to the Electrical Department.', type: 'info', read: false, createdAt: '2026-12-21T09:10:00Z' },
    { id: 'notif-3', targetRole: 'admin', targetDepartmentId: null, complaintId: 'CMP-2026-1048', title: 'New Student Complaint Submitted', message: 'Aarav Sharma submitted CMP-2026-1048: Broken study desk hinges in Central Library.', type: 'info', read: false, createdAt: '2026-12-21T13:15:00Z' },
    { id: 'notif-5', targetRole: 'staff', targetDepartmentId: 'electrical', complaintId: 'CMP-2026-1045', title: 'New Urgent Task Assigned', message: 'CMP-2026-1045 (Boys Hostel 2, Room 214) assigned to Electrical Department with Urgent priority.', type: 'urgent', read: false, createdAt: '2026-12-21T09:10:00Z' },
  ];

  const insertNotifSql = `
    INSERT INTO notifications (id, target_role, target_department_id, complaint_id, title, message, type, read, created_at)
    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
  `;
  for (const n of notifications) {
    await pool.query(insertNotifSql, [
      n.id, n.targetRole, n.targetDepartmentId, n.complaintId, n.title, n.message, n.type, n.read, n.createdAt,
    ]);
  }
}

export function serializeUser(row) {
  if (!row) return null;
  return {
    id: row.id,
    role: row.role,
    name: row.name,
    email: row.email ?? '',
    phone: row.phone ?? '',
    avatarInitials: row.avatar_initials,
    rollNo: row.roll_no ?? undefined,
    academicDepartment: row.academic_department ?? undefined,
    semester: row.semester ?? undefined,
    hostelBlock: row.hostel_block ?? undefined,
    employeeId: row.employee_id ?? undefined,
    departmentId: row.department_id ?? undefined,
    designation: row.designation ?? undefined,
    shift: row.shift ?? undefined,
    office: row.office ?? undefined,
  };
}

function toIso(val) {
  if (!val) return undefined;
  return val instanceof Date ? val.toISOString() : String(val);
}

export async function serializeComplaint(row) {
  if (!row) return null;
  const { rows: timelineRows } = await pool.query(
    'SELECT * FROM timeline_events WHERE complaint_id = $1 ORDER BY timestamp ASC',
    [row.id]
  );

  return {
    id: row.id,
    title: row.title,
    category: row.category,
    building: row.building,
    floorRoom: row.floor_room,
    description: row.description,
    photoUrl: row.photo_url ?? undefined,
    afterRepairPhotoUrl: row.after_repair_photo_url ?? undefined,
    status: row.status,
    priority: row.priority,
    studentId: row.student_id,
    studentName: row.student_name,
    studentRollNo: row.student_roll_no,
    studentEmail: row.student_email,
    studentPhone: row.student_phone,
    assignedDepartmentId: row.assigned_department_id ?? undefined,
    assignedDate: toIso(row.assigned_date),
    expectedResolutionDate: row.expected_resolution_date ?? undefined,
    submittedAt: toIso(row.submitted_at),
    updatedAt: toIso(row.updated_at),
    resolvedAt: toIso(row.resolved_at),
    adminRemarks: row.admin_remarks ?? undefined,
    workRemarks: row.work_remarks ?? undefined,
    resolutionNotes: row.resolution_notes ?? undefined,
    delayReason: row.delay_reason ?? undefined,
    reopenReason: row.reopen_reason ?? undefined,
    progressPercent: row.progress_percent,
    rating: row.rating ?? undefined,
    ratingFeedback: row.rating_feedback ?? undefined,
    timeline: timelineRows.map((ev) => ({
      id: ev.id,
      status: ev.status,
      title: ev.title,
      description: ev.description,
      actor: ev.actor,
      actorRole: ev.actor_role,
      timestamp: toIso(ev.timestamp),
    })),
  };
}

export async function getAllComplaints() {
  const { rows } = await pool.query('SELECT * FROM complaints ORDER BY submitted_at DESC');
  const { rows: allTimeline } = await pool.query(
    'SELECT * FROM timeline_events ORDER BY timestamp ASC'
  );

  const timelineMap = new Map();
  for (const ev of allTimeline) {
    const arr = timelineMap.get(ev.complaint_id) ?? [];
    arr.push({
      id: ev.id,
      status: ev.status,
      title: ev.title,
      description: ev.description,
      actor: ev.actor,
      actorRole: ev.actor_role,
      timestamp: toIso(ev.timestamp),
    });
    timelineMap.set(ev.complaint_id, arr);
  }

  return rows.map((row) => ({
    id: row.id,
    title: row.title,
    category: row.category,
    building: row.building,
    floorRoom: row.floor_room,
    description: row.description,
    photoUrl: row.photo_url ?? undefined,
    afterRepairPhotoUrl: row.after_repair_photo_url ?? undefined,
    status: row.status,
    priority: row.priority,
    studentId: row.student_id,
    studentName: row.student_name,
    studentRollNo: row.student_roll_no,
    studentEmail: row.student_email,
    studentPhone: row.student_phone,
    assignedDepartmentId: row.assigned_department_id ?? undefined,
    assignedDate: toIso(row.assigned_date),
    expectedResolutionDate: row.expected_resolution_date ?? undefined,
    submittedAt: toIso(row.submitted_at),
    updatedAt: toIso(row.updated_at),
    resolvedAt: toIso(row.resolved_at),
    adminRemarks: row.admin_remarks ?? undefined,
    workRemarks: row.work_remarks ?? undefined,
    resolutionNotes: row.resolution_notes ?? undefined,
    delayReason: row.delay_reason ?? undefined,
    reopenReason: row.reopen_reason ?? undefined,
    progressPercent: row.progress_percent,
    rating: row.rating ?? undefined,
    ratingFeedback: row.rating_feedback ?? undefined,
    timeline: timelineMap.get(row.id) ?? [],
  }));
}

export async function getAllNotifications() {
  const { rows } = await pool.query('SELECT * FROM notifications ORDER BY created_at DESC');
  return rows.map((n) => ({
    id: n.id,
    targetRole: n.target_role,
    targetDepartmentId: n.target_department_id ?? undefined,
    complaintId: n.complaint_id,
    title: n.title,
    message: n.message,
    type: n.type,
    read: Boolean(n.read),
    createdAt: toIso(n.created_at),
  }));
}

export async function appendTimeline(complaintId, { status, title, description, actor, actorRole }) {
  const id = `tl-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const ts = new Date().toISOString();
  await pool.query(
    `INSERT INTO timeline_events (id, complaint_id, status, title, description, actor, actor_role, timestamp)
     VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
    [id, complaintId, status, title, description, actor, actorRole, ts]
  );
  return ts;
}

export async function insertNotification({ targetRole, targetDepartmentId, complaintId, title, message, type = 'info' }) {
  const id = `notif-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
  const createdAt = new Date().toISOString();
  await pool.query(
    `INSERT INTO notifications (id, target_role, target_department_id, complaint_id, title, message, type, read, created_at)
     VALUES ($1, $2, $3, $4, $5, $6, $7, FALSE, $8)`,
    [id, targetRole, targetDepartmentId ?? null, complaintId, title, message, type, createdAt]
  );
}
