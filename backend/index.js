import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import multer from 'multer';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  appendTimeline,
  getAllComplaints,
  getAllNotifications,
  initDatabase,
  insertNotification,
  normalizePhone,
  pool,
  serializeComplaint,
  serializeUser,
} from './db.js';
import { sendMail } from './mailer.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const UPLOADS_DIR = path.join(__dirname, 'uploads');
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

const PORT = process.env.PORT || 4000;
const JWT_SECRET = process.env.JWT_SECRET || 'campus-care-dev-secret-change-in-prod';

const app = express();
app.use(cors());
app.use(express.json({ limit: '6mb' }));
app.use('/uploads', express.static(UPLOADS_DIR));

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname) || '.png';
    cb(null, `cmp-${Date.now()}-${Math.random().toString(36).slice(2, 7)}${ext}`);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 },
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) cb(null, true);
    else cb(new Error('Only image files are allowed.'));
  },
});

const sseClients = new Set();

function broadcastEvent(event, payload = {}) {
  const data = `event: ${event}\ndata: ${JSON.stringify(payload)}\n\n`;
  for (const res of sseClients) {
    res.write(data);
  }
}

function signToken(user) {
  return jwt.sign({ sub: user.id, role: user.role }, JWT_SECRET, { expiresIn: '7d' });
}

async function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;
  const queryToken = typeof req.query.token === 'string' ? req.query.token : null;
  const token = authHeader?.startsWith('Bearer ') ? authHeader.slice(7) : queryToken;

  if (!token) {
    return res.status(401).json({ error: 'Authentication required.' });
  }
  try {
    const payload = jwt.verify(token, JWT_SECRET);
    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [payload.sub]);
    if (!rows[0]) return res.status(401).json({ error: 'User not found.' });
    req.user = serializeUser(rows[0]);
    next();
  } catch {
    return res.status(401).json({ error: 'Invalid or expired session token.' });
  }
}

function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user || !roles.includes(req.user.role)) {
      return res.status(403).json({ error: `Access restricted to: ${roles.join(', ')}` });
    }
    next();
  };
}

async function checkOverdueEscalations() {
  try {
    const today = new Date().toISOString().slice(0, 10);
    const { rows: overdueRows } = await pool.query(
      `SELECT * FROM complaints
       WHERE expected_resolution_date IS NOT NULL
         AND expected_resolution_date < $1
         AND status NOT IN ('Resolved', 'Closed')
         AND sla_escalated = FALSE`,
      [today]
    );

    for (const row of overdueRows) {
      await pool.query('UPDATE complaints SET sla_escalated = TRUE WHERE id = $1', [row.id]);
      await insertNotification({
        targetRole: 'admin',
        complaintId: row.id,
        title: 'Overdue SLA Escalation',
        message: `${row.id} (${row.title}) passed its expected date of ${row.expected_resolution_date} and requires attention.`,
        type: 'urgent',
      });
      if (row.assigned_department_id) {
        await insertNotification({
          targetRole: 'staff',
          targetDepartmentId: row.assigned_department_id,
          complaintId: row.id,
          title: 'SLA Deadline Passed',
          message: `${row.id} is overdue (Due ${row.expected_resolution_date}). Please update progress or report delay.`,
          type: 'urgent',
        });
      }
    }
    if (overdueRows.length > 0) {
      broadcastEvent('sync', { escalated: overdueRows.length });
    }
    return overdueRows.length;
  } catch (err) {
    console.error('SLA escalation check error:', err.message);
    return 0;
  }
}

app.get('/api/health', async (_req, res) => {
  try {
    await pool.query('SELECT 1');
    res.json({ ok: true, service: 'campus-care-api', database: 'postgresql' });
  } catch (err) {
    res.status(500).json({ ok: false, database: 'postgresql', error: err.message });
  }
});

app.get('/api/events', requireAuth, (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders?.();
  res.write(`event: connected\ndata: ${JSON.stringify({ userId: req.user.id })}\n\n`);

  sseClients.add(res);
  req.on('close', () => {
    sseClients.delete(res);
  });
});

app.post('/api/upload', requireAuth, upload.single('photo'), (req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: 'No image file provided.' });
  }
  return res.status(201).json({ url: `/uploads/${req.file.filename}` });
});

// Auth endpoints
app.post('/api/auth/signup', async (req, res) => {
  try {
    const {
      role, name, email, phone, password,
      rollNo, academicDepartment, semester, hostelBlock,
      employeeId, departmentId, designation, shift, office,
    } = req.body ?? {};

    if (!role || !['student', 'staff', 'admin'].includes(role)) {
      return res.status(400).json({ error: 'Valid role (student, staff, or admin) is required.' });
    }
    if (!name || !String(name).trim()) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    const cleanEmail = email ? String(email).trim().toLowerCase() : '';
    const cleanPhone = phone ? String(phone).trim() : '';
    const phoneNorm = normalizePhone(cleanPhone);

    if (!cleanEmail && !phoneNorm) {
      return res.status(400).json({ error: 'Please provide at least an email address or a phone number.' });
    }
    if (!password || String(password).length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
    }

    if (cleanEmail) {
      const { rows } = await pool.query('SELECT id FROM users WHERE lower(email) = $1', [cleanEmail]);
      if (rows[0]) {
        return res.status(409).json({ error: 'An account with this email already exists.' });
      }
    }
    if (phoneNorm) {
      const { rows } = await pool.query('SELECT id FROM users WHERE phone_normalized = $1', [phoneNorm]);
      if (rows[0]) {
        return res.status(409).json({ error: 'An account with this phone number already exists.' });
      }
    }

    const cleanName = String(name).trim();
    const initials =
      cleanName.split(/\s+/).slice(0, 2).map((p) => p[0]?.toUpperCase() ?? '').join('') || 'CC';
    const id = `${role.toUpperCase()}-${Date.now()}`;
    const passwordHash = bcrypt.hashSync(String(password), 10);
    const now = new Date().toISOString();

    await pool.query(
      `INSERT INTO users (
        id, role, name, email, phone, phone_normalized, password_hash, avatar_initials,
        roll_no, academic_department, semester, hostel_block,
        employee_id, department_id, designation, shift, office, created_at
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18)`,
      [
        id, role, cleanName, cleanEmail || null, cleanPhone || null, phoneNorm || null,
        passwordHash, initials, rollNo?.trim() || null, academicDepartment?.trim() || null,
        semester?.trim() || null, hostelBlock?.trim() || null, employeeId?.trim() || null,
        departmentId || null, designation?.trim() || null, shift?.trim() || null,
        office?.trim() || null, now,
      ]
    );

    const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [id]);
    const user = serializeUser(rows[0]);
    return res.status(201).json({ token: signToken(user), user });
  } catch (err) {
    console.error('Signup error:', err);
    return res.status(500).json({ error: 'Server error while creating account.' });
  }
});

app.post('/api/auth/signin', async (req, res) => {
  try {
    const { role, identifier, password } = req.body ?? {};
    const cleanId = identifier ? String(identifier).trim() : '';
    if (!cleanId || !password) {
      return res.status(400).json({ error: 'Email/phone number and password are required.' });
    }

    const lowerId = cleanId.toLowerCase();
    const phoneNorm = normalizePhone(cleanId);

    const { rows } = await pool.query(
      `SELECT * FROM users
       WHERE (
         (email IS NOT NULL AND lower(email) = $1)
         OR (phone_normalized IS NOT NULL AND phone_normalized = $2)
         OR (roll_no IS NOT NULL AND lower(roll_no) = $1)
         OR (employee_id IS NOT NULL AND lower(employee_id) = $1)
       )
       LIMIT 1`,
      [lowerId, phoneNorm]
    );

    const row = rows[0];
    if (!row) {
      return res.status(401).json({ error: 'No account found with that email, phone number, or ID.' });
    }
    if (role && row.role !== role) {
      return res.status(403).json({
        error: `This account is registered as "${row.role}". Please switch to the ${row.role} tab to sign in.`,
      });
    }
    if (!bcrypt.compareSync(String(password), row.password_hash)) {
      return res.status(401).json({ error: 'Incorrect password. Please try again.' });
    }

    const user = serializeUser(row);
    return res.json({ token: signToken(user), user });
  } catch (err) {
    console.error('Signin error:', err);
    return res.status(500).json({ error: 'Server error while signing in.' });
  }
});

app.post('/api/auth/demo-switch', requireAuth, async (req, res) => {
  const { role } = req.body ?? {};
  const demoMap = {
    student: 'STU-2026-104',
    admin: 'ADM-001',
    staff: 'STF-EL-04',
  };
  const targetId = demoMap[role];
  if (!targetId) return res.status(400).json({ error: 'Invalid role.' });
  const { rows } = await pool.query('SELECT * FROM users WHERE id = $1', [targetId]);
  if (!rows[0]) return res.status(404).json({ error: 'Demo account not found.' });
  const user = serializeUser(rows[0]);
  return res.json({ token: signToken(user), user });
});

app.post('/api/auth/forgot-password', async (req, res) => {
  const { identifier } = req.body ?? {};
  const cleanId = identifier ? String(identifier).trim() : '';
  if (!cleanId) return res.status(400).json({ error: 'Email or phone number is required.' });

  const lowerId = cleanId.toLowerCase();
  const phoneNorm = normalizePhone(cleanId);
  const { rows } = await pool.query(
    `SELECT * FROM users
     WHERE (email IS NOT NULL AND lower(email) = $1)
        OR (phone_normalized IS NOT NULL AND phone_normalized = $2)
     LIMIT 1`,
    [lowerId, phoneNorm]
  );

  const row = rows[0];
  if (!row) {
    return res.status(404).json({ error: 'No account found with that email or phone number.' });
  }

  const code = String(Math.floor(100000 + Math.random() * 900000));
  const expiresAt = new Date(Date.now() + 15 * 60 * 1000).toISOString();
  await pool.query(
    'INSERT INTO password_resets (id, user_id, code, expires_at, used) VALUES ($1, $2, $3, $4, FALSE)',
    [`rst-${Date.now()}`, row.id, code, expiresAt]
  );

  const mailRes = await sendMail({
    to: row.email,
    subject: 'Campus Care — Password Reset Code',
    text: `Your password reset code is ${code}. It expires in 15 minutes.`,
  });

  return res.json({
    ok: true,
    message: mailRes.sent
      ? 'A 6-digit reset code has been sent to your email.'
      : 'Reset code generated (SMTP not configured — use the demo code shown below).',
    demoCode: mailRes.sent ? undefined : code,
  });
});

app.post('/api/auth/reset-password', async (req, res) => {
  const { identifier, code, newPassword } = req.body ?? {};
  if (!identifier || !code || !newPassword || String(newPassword).length < 6) {
    return res.status(400).json({ error: 'Identifier, 6-digit code, and new password (6+ chars) are required.' });
  }

  const lowerId = String(identifier).trim().toLowerCase();
  const phoneNorm = normalizePhone(identifier);
  const { rows: userRows } = await pool.query(
    `SELECT * FROM users
     WHERE (email IS NOT NULL AND lower(email) = $1)
        OR (phone_normalized IS NOT NULL AND phone_normalized = $2)
     LIMIT 1`,
    [lowerId, phoneNorm]
  );

  const userRow = userRows[0];
  if (!userRow) return res.status(404).json({ error: 'Account not found.' });

  const { rows: resetRows } = await pool.query(
    `SELECT * FROM password_resets
     WHERE user_id = $1 AND code = $2 AND used = FALSE
     ORDER BY expires_at DESC LIMIT 1`,
    [userRow.id, String(code).trim()]
  );

  const resetRow = resetRows[0];
  if (!resetRow || new Date(resetRow.expires_at).getTime() < Date.now()) {
    return res.status(400).json({ error: 'Invalid or expired reset code.' });
  }

  const hash = bcrypt.hashSync(String(newPassword), 10);
  await pool.query('UPDATE users SET password_hash = $1 WHERE id = $2', [hash, userRow.id]);
  await pool.query('UPDATE password_resets SET used = TRUE WHERE id = $1', [resetRow.id]);

  return res.json({ ok: true, message: 'Password has been reset. You can now sign in.' });
});

app.get('/api/auth/me', requireAuth, (req, res) => {
  res.json({ user: req.user });
});

// Complaints & Notifications API
app.get('/api/complaints', requireAuth, async (_req, res) => {
  res.json({ complaints: await getAllComplaints() });
});

app.post('/api/complaints', requireAuth, requireRole('student'), async (req, res) => {
  const { title, category, building, floorRoom, description, photoUrl } = req.body ?? {};
  if (!title?.trim() || !category || !building || !floorRoom?.trim() || !description?.trim()) {
    return res.status(400).json({ error: 'All required complaint fields must be filled.' });
  }

  const { rows } = await pool.query('SELECT id FROM complaints');
  const maxNum = rows.reduce((max, r) => {
    const m = r.id.match(/CMP-\d{4}-(\d+)/);
    return m ? Math.max(max, parseInt(m[1], 10)) : max;
  }, 1048);
  const id = `CMP-2026-${maxNum + 1}`;
  const now = new Date().toISOString();

  await pool.query(
    `INSERT INTO complaints (
      id, title, category, building, floor_room, description, photo_url,
      status, priority, student_id, student_name, student_roll_no, student_email, student_phone,
      submitted_at, updated_at, progress_percent
    ) VALUES ($1, $2, $3, $4, $5, $6, $7, 'Submitted', 'Medium', $8, $9, $10, $11, $12, $13, $14, 10)`,
    [
      id, title.trim(), category, building, floorRoom.trim(), description.trim(), photoUrl ?? null,
      req.user.id, req.user.name, req.user.rollNo ?? 'STU', req.user.email || '', req.user.phone || '',
      now, now,
    ]
  );

  await appendTimeline(id, {
    status: 'Submitted',
    title: 'Complaint Submitted',
    description: `Complaint filed by ${req.user.name} for ${building}, ${floorRoom.trim()}.`,
    actor: req.user.name,
    actorRole: 'student',
  });

  await insertNotification({
    targetRole: 'admin',
    complaintId: id,
    title: 'New Student Complaint Submitted',
    message: `${req.user.name} submitted ${id}: ${title.trim()}`,
    type: 'info',
  });

  const { rows: createdRows } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  const complaint = await serializeComplaint(createdRows[0]);
  broadcastEvent('sync', { complaintId: id });
  return res.status(201).json({ complaint });
});

app.post('/api/complaints/:id/review', requireAuth, requireRole('admin'), async (req, res) => {
  const { id } = req.params;
  const { remarks } = req.body ?? {};
  const { rows } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Complaint not found.' });

  const now = new Date().toISOString();
  await pool.query(
    `UPDATE complaints
     SET status = 'Under Review', updated_at = $1, progress_percent = GREATEST(progress_percent, 15),
         admin_remarks = COALESCE($2, admin_remarks)
     WHERE id = $3`,
    [now, remarks?.trim() || null, id]
  );

  await appendTimeline(id, {
    status: 'Under Review',
    title: 'Reviewed by Administration',
    description: remarks?.trim() || 'Administration is reviewing the complaint details.',
    actor: req.user.name,
    actorRole: 'admin',
  });

  await insertNotification({
    targetRole: 'student',
    complaintId: id,
    title: 'Complaint Under Review',
    message: `${id} (${row.title}) is now under review by Administration.`,
    type: 'info',
  });

  broadcastEvent('sync', { complaintId: id });
  const { rows: updated } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  return res.json({ complaint: await serializeComplaint(updated[0]) });
});

app.post('/api/complaints/:id/assign', requireAuth, requireRole('admin'), async (req, res) => {
  const { id } = req.params;
  const { departmentId, priority, expectedResolutionDate, adminRemarks } = req.body ?? {};
  const { rows } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Complaint not found.' });

  const isReassign = Boolean(row.assigned_department_id && row.assigned_department_id !== departmentId);
  const now = new Date().toISOString();

  await pool.query(
    `UPDATE complaints
     SET status = 'Assigned', assigned_department_id = $1, assigned_date = $2, priority = $3,
         expected_resolution_date = $4, updated_at = $5, progress_percent = 25,
         admin_remarks = COALESCE($6, admin_remarks), sla_escalated = FALSE
     WHERE id = $7`,
    [departmentId, now, priority, expectedResolutionDate, now, adminRemarks?.trim() || null, id]
  );

  await appendTimeline(id, {
    status: 'Assigned',
    title: isReassign ? `Reassigned to ${departmentId}` : `Assigned to ${departmentId}`,
    description: `Priority: ${priority}. Expected resolution: ${expectedResolutionDate}.${adminRemarks?.trim() ? ` Remarks: ${adminRemarks.trim()}` : ''}`,
    actor: req.user.name,
    actorRole: 'admin',
  });

  await insertNotification({
    targetRole: 'student',
    complaintId: id,
    title: isReassign ? 'Complaint Reassigned' : 'Department Assigned',
    message: `${id} has been assigned (${priority} priority).`,
    type: 'info',
  });

  await insertNotification({
    targetRole: 'staff',
    targetDepartmentId: departmentId,
    complaintId: id,
    title: priority === 'Urgent' ? 'New Urgent Task Assigned' : 'New Task Assigned',
    message: `${id}: ${row.title} (${row.building}, ${row.floor_room}) — Due ${expectedResolutionDate}.`,
    type: priority === 'Urgent' ? 'urgent' : 'info',
  });

  if (priority === 'Urgent') {
    await sendMail({
      to: row.student_email,
      subject: `Campus Care: Urgent Assignment for ${id}`,
      text: `Your complaint ${id} has been assigned with Urgent priority. Expected resolution: ${expectedResolutionDate}.`,
    });
  }

  broadcastEvent('sync', { complaintId: id });
  const { rows: updated } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  return res.json({ complaint: await serializeComplaint(updated[0]) });
});

app.post('/api/complaints/:id/remark', requireAuth, requireRole('admin'), async (req, res) => {
  const { id } = req.params;
  const { remark } = req.body ?? {};
  if (!remark?.trim()) return res.status(400).json({ error: 'Remark text is required.' });
  const now = new Date().toISOString();
  await pool.query('UPDATE complaints SET admin_remarks = $1, updated_at = $2 WHERE id = $3', [
    remark.trim(),
    now,
    id,
  ]);
  await appendTimeline(id, {
    status: 'Remark',
    title: 'Administrative Remark Added',
    description: remark.trim(),
    actor: req.user.name,
    actorRole: 'admin',
  });
  broadcastEvent('sync', { complaintId: id });
  const { rows: updated } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  return res.json({ complaint: await serializeComplaint(updated[0]) });
});

app.post('/api/complaints/:id/accept', requireAuth, requireRole('staff'), async (req, res) => {
  const { id } = req.params;
  const { rows } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  if (!rows[0]) return res.status(404).json({ error: 'Complaint not found.' });

  const now = new Date().toISOString();
  await pool.query(
    `UPDATE complaints
     SET status = 'Accepted', updated_at = $1, progress_percent = GREATEST(progress_percent, 35)
     WHERE id = $2`,
    [now, id]
  );

  await appendTimeline(id, {
    status: 'Accepted',
    title: 'Task Accepted by Department',
    description: `${req.user.name} acknowledged and accepted the assignment.`,
    actor: req.user.name,
    actorRole: 'staff',
  });

  await insertNotification({
    targetRole: 'student',
    complaintId: id,
    title: 'Task Accepted by Staff',
    message: `Staff accepted your complaint ${id}.`,
    type: 'info',
  });
  await insertNotification({
    targetRole: 'admin',
    complaintId: id,
    title: 'Department Accepted Task',
    message: `${req.user.name} accepted ${id}.`,
    type: 'info',
  });

  broadcastEvent('sync', { complaintId: id });
  const { rows: updated } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  return res.json({ complaint: await serializeComplaint(updated[0]) });
});

app.post('/api/complaints/:id/start', requireAuth, requireRole('staff'), async (req, res) => {
  const { id } = req.params;
  const { rows } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  if (!rows[0]) return res.status(404).json({ error: 'Complaint not found.' });

  const now = new Date().toISOString();
  await pool.query(
    `UPDATE complaints
     SET status = 'In Progress', updated_at = $1, progress_percent = GREATEST(progress_percent, 50)
     WHERE id = $2`,
    [now, id]
  );

  await appendTimeline(id, {
    status: 'In Progress',
    title: 'Work In Progress',
    description: `${req.user.name} started on-site inspection and repair work.`,
    actor: req.user.name,
    actorRole: 'staff',
  });

  await insertNotification({
    targetRole: 'student',
    complaintId: id,
    title: 'Repair Work Started',
    message: `Department staff has started working on ${id}.`,
    type: 'info',
  });

  broadcastEvent('sync', { complaintId: id });
  const { rows: updated } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  return res.json({ complaint: await serializeComplaint(updated[0]) });
});

app.post('/api/complaints/:id/progress', requireAuth, requireRole('staff'), async (req, res) => {
  const { id } = req.params;
  const { progressPercent, workRemarks } = req.body ?? {};
  const { rows } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Complaint not found.' });

  const nextStatus = row.status === 'Assigned' || row.status === 'Accepted' ? 'In Progress' : row.status;
  const now = new Date().toISOString();
  await pool.query(
    `UPDATE complaints
     SET status = $1, progress_percent = $2, work_remarks = COALESCE($3, work_remarks), updated_at = $4
     WHERE id = $5`,
    [nextStatus, Number(progressPercent) || row.progress_percent, workRemarks?.trim() || null, now, id]
  );

  await appendTimeline(id, {
    status: 'Progress Update',
    title: `Progress Updated (${progressPercent}%)`,
    description: workRemarks?.trim() || `Task progress updated to ${progressPercent}%.`,
    actor: req.user.name,
    actorRole: 'staff',
  });

  await insertNotification({
    targetRole: 'admin',
    complaintId: id,
    title: `Progress Update: ${id}`,
    message: `Updated to ${progressPercent}%${workRemarks?.trim() ? ` — ${workRemarks.trim()}` : ''}`,
    type: 'info',
  });

  broadcastEvent('sync', { complaintId: id });
  const { rows: updated } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  return res.json({ complaint: await serializeComplaint(updated[0]) });
});

app.post('/api/complaints/:id/delay', requireAuth, requireRole('staff'), async (req, res) => {
  const { id } = req.params;
  const { delayReason, newExpectedDate } = req.body ?? {};
  if (!delayReason?.trim()) return res.status(400).json({ error: 'Delay reason is required.' });
  const { rows } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  if (!rows[0]) return res.status(404).json({ error: 'Complaint not found.' });

  const now = new Date().toISOString();
  await pool.query(
    `UPDATE complaints
     SET delay_reason = $1, expected_resolution_date = COALESCE($2, expected_resolution_date), updated_at = $3
     WHERE id = $4`,
    [delayReason.trim(), newExpectedDate || null, now, id]
  );

  await appendTimeline(id, {
    status: 'Delay Reported',
    title: 'Delay Reported by Department',
    description: `${delayReason.trim()}${newExpectedDate ? ` (Revised target: ${newExpectedDate})` : ''}`,
    actor: req.user.name,
    actorRole: 'staff',
  });

  await insertNotification({
    targetRole: 'admin',
    complaintId: id,
    title: `Delay Reported on ${id}`,
    message: delayReason.trim(),
    type: 'warning',
  });
  await insertNotification({
    targetRole: 'student',
    complaintId: id,
    title: `Schedule Update for ${id}`,
    message: `Department reported a delay: ${delayReason.trim()}`,
    type: 'warning',
  });

  broadcastEvent('sync', { complaintId: id });
  const { rows: updated } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  return res.json({ complaint: await serializeComplaint(updated[0]) });
});

app.post('/api/complaints/:id/resolve', requireAuth, requireRole('staff'), async (req, res) => {
  const { id } = req.params;
  const { resolutionNotes, afterRepairPhotoUrl } = req.body ?? {};
  const { rows } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Complaint not found.' });

  const now = new Date().toISOString();
  await pool.query(
    `UPDATE complaints
     SET status = 'Resolved', progress_percent = 100, resolution_notes = $1,
         after_repair_photo_url = COALESCE($2, after_repair_photo_url),
         resolved_at = $3, updated_at = $4
     WHERE id = $5`,
    [resolutionNotes?.trim() || '', afterRepairPhotoUrl || null, now, now, id]
  );

  await appendTimeline(id, {
    status: 'Resolved',
    title: 'Marked Resolved by Department',
    description: resolutionNotes?.trim() || 'Issue has been resolved and is awaiting student verification.',
    actor: req.user.name,
    actorRole: 'staff',
  });

  await insertNotification({
    targetRole: 'student',
    complaintId: id,
    title: 'Complaint Resolved — Verify Resolution',
    message: `${id} has been marked Resolved. Please confirm or reopen if needed.`,
    type: 'success',
  });
  await insertNotification({
    targetRole: 'admin',
    complaintId: id,
    title: 'Task Marked Resolved',
    message: `${id} marked resolved by ${req.user.name}. Awaiting student confirmation.`,
    type: 'success',
  });

  await sendMail({
    to: row.student_email,
    subject: `Campus Care: Complaint ${id} Resolved`,
    text: `Your complaint "${row.title}" has been marked Resolved. Please sign in to verify and rate the repair.`,
  });

  broadcastEvent('sync', { complaintId: id });
  const { rows: updated } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  return res.json({ complaint: await serializeComplaint(updated[0]) });
});

app.post('/api/complaints/:id/confirm', requireAuth, requireRole('student'), async (req, res) => {
  const { id } = req.params;
  const { rating, ratingFeedback } = req.body ?? {};
  const { rows } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Complaint not found.' });

  const now = new Date().toISOString();
  const numericRating = rating ? Math.min(5, Math.max(1, Number(rating))) : null;

  await pool.query(
    `UPDATE complaints
     SET status = 'Closed', rating = $1, rating_feedback = $2, updated_at = $3
     WHERE id = $4`,
    [numericRating, ratingFeedback?.trim() || null, now, id]
  );

  await appendTimeline(id, {
    status: 'Closed',
    title: 'Resolution Confirmed & Closed',
    description: `Student ${req.user.name} verified the repair and closed the complaint${numericRating ? ` (Rated ${numericRating}/5)` : ''}.`,
    actor: req.user.name,
    actorRole: 'student',
  });

  await insertNotification({
    targetRole: 'admin',
    complaintId: id,
    title: 'Complaint Closed by Student',
    message: `${req.user.name} confirmed resolution for ${id}${numericRating ? ` (${numericRating}/5 stars)` : ''}.`,
    type: 'success',
  });
  if (row.assigned_department_id) {
    await insertNotification({
      targetRole: 'staff',
      targetDepartmentId: row.assigned_department_id,
      complaintId: id,
      title: 'Resolution Confirmed',
      message: `Student confirmed resolution and closed ${id}.`,
      type: 'success',
    });
  }

  broadcastEvent('sync', { complaintId: id });
  const { rows: updated } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  return res.json({ complaint: await serializeComplaint(updated[0]) });
});

app.post('/api/complaints/:id/reopen', requireAuth, requireRole('student'), async (req, res) => {
  const { id } = req.params;
  const { reason } = req.body ?? {};
  if (!reason?.trim()) return res.status(400).json({ error: 'Reopen reason is required.' });
  const { rows } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  const row = rows[0];
  if (!row) return res.status(404).json({ error: 'Complaint not found.' });

  const now = new Date().toISOString();
  await pool.query(
    `UPDATE complaints
     SET status = 'Reopened', reopen_reason = $1, progress_percent = 40, updated_at = $2
     WHERE id = $3`,
    [reason.trim(), now, id]
  );

  await appendTimeline(id, {
    status: 'Reopened',
    title: 'Complaint Reopened by Student',
    description: `Reason: ${reason.trim()}`,
    actor: req.user.name,
    actorRole: 'student',
  });

  await insertNotification({
    targetRole: 'admin',
    complaintId: id,
    title: 'Complaint Reopened by Student',
    message: `${req.user.name} reopened ${id}: ${reason.trim()}`,
    type: 'urgent',
  });
  if (row.assigned_department_id) {
    await insertNotification({
      targetRole: 'staff',
      targetDepartmentId: row.assigned_department_id,
      complaintId: id,
      title: 'Task Reopened by Student',
      message: `${id} was reopened: ${reason.trim()}`,
      type: 'urgent',
    });
  }

  broadcastEvent('sync', { complaintId: id });
  const { rows: updated } = await pool.query('SELECT * FROM complaints WHERE id = $1', [id]);
  return res.json({ complaint: await serializeComplaint(updated[0]) });
});

// Notifications API
app.get('/api/notifications', requireAuth, async (_req, res) => {
  res.json({ notifications: await getAllNotifications() });
});

app.patch('/api/notifications/:id/read', requireAuth, async (req, res) => {
  await pool.query('UPDATE notifications SET read = TRUE WHERE id = $1', [req.params.id]);
  broadcastEvent('sync', {});
  res.json({ ok: true });
});

app.post('/api/notifications/read-all', requireAuth, async (req, res) => {
  const { role, departmentId } = req.body ?? {};
  if (role === 'staff' && departmentId) {
    await pool.query(
      `UPDATE notifications SET read = TRUE
       WHERE target_role = 'staff' AND (target_department_id IS NULL OR target_department_id = $1)`,
      [departmentId]
    );
  } else if (role) {
    await pool.query('UPDATE notifications SET read = TRUE WHERE target_role = $1', [role]);
  }
  broadcastEvent('sync', {});
  res.json({ ok: true });
});

app.post('/api/admin/check-overdue', requireAuth, requireRole('admin'), async (_req, res) => {
  const escalated = await checkOverdueEscalations();
  res.json({ ok: true, escalated });
});

initDatabase()
  .then(async () => {
    await checkOverdueEscalations();
    setInterval(checkOverdueEscalations, 5 * 60 * 1000);
    app.listen(PORT, () => {
      console.log(`Campus Care API (PostgreSQL) running on http://localhost:${PORT}`);
    });
  })
  .catch((err) => {
    console.error('Failed to connect/initialize PostgreSQL database:', err.message);
    process.exit(1);
  });
