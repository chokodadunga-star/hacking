// ★ BACKEND SERVER — Ethical Hacking Course Platform
// =====================================================
// Cyber-themed course platform with Razorpay integration
// - Course catalog (JSON file storage)
// - Student enrollment & progress tracking
// - Razorpay payment integration
// - Admin dashboard (JWT + session auth)
// - Cyber/terminal aesthetic API responses

const express = require('express');
const Razorpay = require('razorpay');
const cors = require('cors');
const session = require('express-session');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { v4: uuidv4 } = require('uuid');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const app = express();
const PORT = process.env.PORT || 4000;

// ★ CONFIG
const JWT_SECRET = process.env.JWT_SECRET || 'cyber-secure-jwt-secret-change-in-production';
const RAZORPAY_KEY_ID = process.env.RAZORPAY_KEY_ID || process.env.NEXT_PUBLIC_RAZORPAY_KEY_ID || '';
const RAZORPAY_KEY_SECRET = process.env.RAZORPAY_KEY_SECRET || '';
const ADMIN_EMAIL = process.env.ADMIN_EMAIL || 'admin@cybersec.local';
const ADMIN_PASSWORD = process.env.ADMIN_PASSWORD || 'admin123';

// The Razorpay SDK throws at construction time when key_id is empty, so build
// the client only when keys are present (see PAYMENTS_NOT_CONFIGURED guard in
// the enroll route).
const razorpay = (RAZORPAY_KEY_ID && RAZORPAY_KEY_SECRET)
  ? new Razorpay({ key_id: RAZORPAY_KEY_ID, key_secret: RAZORPAY_KEY_SECRET })
  : null;

// ★ DATA FILES
const DATA_DIR = process.env.DATA_DIR || path.join(__dirname, '../public/data');
const COURSES_FILE = path.join(DATA_DIR, 'courses.json');
const STUDENTS_FILE = path.join(DATA_DIR, 'students.json');
const ENROLLMENTS_FILE = path.join(DATA_DIR, 'enrollments.json');
const ORDERS_FILE = path.join(DATA_DIR, 'orders.json');
const ADMIN_FILE = path.join(DATA_DIR, 'admin.json');

// Ensure data directory exists
if (!fs.existsSync(DATA_DIR)) {
  fs.mkdirSync(DATA_DIR, { recursive: true });
}

// Initialize data files if not exist
const initFile = (file, defaultData) => {
  if (!fs.existsSync(file)) {
    fs.writeFileSync(file, JSON.stringify(defaultData, null, 2));
  }
};

initFile(COURSES_FILE, []);
initFile(STUDENTS_FILE, []);
initFile(ENROLLMENTS_FILE, []);
initFile(ORDERS_FILE, []);
initFile(ADMIN_FILE, { email: ADMIN_EMAIL, passwordHash: bcrypt.hashSync(ADMIN_PASSWORD, 10) });

// ★ MIDDLEWARE
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(session({
  secret: process.env.SESSION_SECRET || 'cyber-session-secret-change-in-production',
  resave: false,
  saveUninitialized: false,
  cookie: {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    maxAge: 24 * 60 * 60 * 1000 // 24 hours
  }
}));

// Static files
app.use(express.static(path.join(__dirname, '../public')));

// ★ HELPER FUNCTIONS
const readJSON = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));
const writeJSON = (file, data) => fs.writeFileSync(file, JSON.stringify(data, null, 2));

const cyberResponse = (res, status, data, meta = {}) => {
  return res.status(status).json({
    status: status >= 400 ? 'ERROR' : 'OK',
    timestamp: new Date().toISOString(),
    ...meta,
    data
  });
};

// ★ AUTH MIDDLEWARE
const authMiddleware = (req, res, next) => {
  const token = req.headers.authorization?.replace('Bearer ', '') || req.session?.token;
  if (!token) return cyberResponse(res, 401, null, { code: 'UNAUTHORIZED', message: 'Access denied. No token provided.' });

  try {
    const decoded = jwt.verify(token, JWT_SECRET);
    req.user = decoded;
    next();
  } catch (err) {
    return cyberResponse(res, 401, null, { code: 'INVALID_TOKEN', message: 'Invalid or expired token.' });
  }
};

const adminMiddleware = (req, res, next) => {
  if (req.session?.admin || (req.user && req.user.role === 'admin')) {
    next();
  } else {
    return cyberResponse(res, 403, null, { code: 'FORBIDDEN', message: 'Admin access required.' });
  }
};

// ★ ROUTES — HEALTH & INFO
app.get('/api/health', (req, res) => {
  cyberResponse(res, 200, {
    system: 'ETHICAL_HACKING_PLATFORM',
    version: '1.0.0',
    status: 'OPERATIONAL',
    uptime: process.uptime()
  }, { banner: '>>> SYSTEM ONLINE <<<' });
});

app.get('/api/info', (req, res) => {
  cyberResponse(res, 200, {
    platform: 'CyberSec Academy',
    tagline: 'Learn. Hack. Defend.',
    courses_count: readJSON(COURSES_FILE).length,
    students_count: readJSON(STUDENTS_FILE).length
  });
});

// ★ ROUTES — COURSES (Public)
app.get('/api/courses', (req, res) => {
  const courses = readJSON(COURSES_FILE).filter(c => c.published);
  cyberResponse(res, 200, courses, { count: courses.length });
});

app.get('/api/courses/:id', (req, res) => {
  const course = readJSON(COURSES_FILE).find(c => c.id === req.params.id);
  if (!course) return cyberResponse(res, 404, null, { code: 'NOT_FOUND', message: 'Course not found' });
  cyberResponse(res, 200, course);
});

app.get('/api/courses/:id/lessons', (req, res) => {
  const course = readJSON(COURSES_FILE).find(c => c.id === req.params.id);
  if (!course) return cyberResponse(res, 404, null, { code: 'NOT_FOUND', message: 'Course not found' });
  cyberResponse(res, 200, course.lessons || [], { count: (course.lessons || []).length });
});

// ★ ROUTES — AUTH (Student)
app.post('/api/auth/register', async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || !password || !name) {
    return cyberResponse(res, 400, null, { code: 'VALIDATION_ERROR', message: 'Email, password, and name required' });
  }

  const students = readJSON(STUDENTS_FILE);
  if (students.find(s => s.email === email)) {
    return cyberResponse(res, 409, null, { code: 'CONFLICT', message: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 12);
  const student = {
    id: uuidv4(),
    email,
    name,
    passwordHash,
    role: 'student',
    createdAt: new Date().toISOString(),
    lastLogin: null
  };

  students.push(student);
  writeJSON(STUDENTS_FILE, students);

  const token = jwt.sign({ id: student.id, email: student.email, role: student.role }, JWT_SECRET, { expiresIn: '7d' });
  req.session.token = token;

  cyberResponse(res, 201, {
    student: { id: student.id, email: student.email, name: student.name, role: student.role },
    token
  }, { message: 'Registration successful. Welcome to the academy.' });
});

app.post('/api/auth/login', async (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) {
    return cyberResponse(res, 400, null, { code: 'VALIDATION_ERROR', message: 'Email and password required' });
  }

  const students = readJSON(STUDENTS_FILE);
  const student = students.find(s => s.email === email);
  if (!student) {
    return cyberResponse(res, 401, null, { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, student.passwordHash);
  if (!valid) {
    return cyberResponse(res, 401, null, { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' });
  }

  student.lastLogin = new Date().toISOString();
  writeJSON(STUDENTS_FILE, students);

  const token = jwt.sign({ id: student.id, email: student.email, role: student.role }, JWT_SECRET, { expiresIn: '7d' });
  req.session.token = token;

  cyberResponse(res, 200, {
    student: { id: student.id, email: student.email, name: student.name, role: student.role },
    token
  }, { message: 'Login successful. Access granted.' });
});

app.post('/api/auth/logout', (req, res) => {
  req.session.destroy();
  cyberResponse(res, 200, null, { message: 'Logged out. Session terminated.' });
});

app.get('/api/auth/me', authMiddleware, (req, res) => {
  const students = readJSON(STUDENTS_FILE);
  const student = students.find(s => s.id === req.user.id);
  if (!student) return cyberResponse(res, 404, null, { code: 'NOT_FOUND', message: 'Student not found' });

  cyberResponse(res, 200, {
    id: student.id,
    email: student.email,
    name: student.name,
    role: student.role,
    enrolledCourses: readJSON(ENROLLMENTS_FILE).filter(e => e.studentId === student.id).length
  });
});

// ★ ROUTES — ENROLLMENT & PAYMENT
app.post('/api/enroll/:courseId', authMiddleware, async (req, res) => {
  const courseId = req.params.courseId;
  const studentId = req.user.id;

  const courses = readJSON(COURSES_FILE);
  const course = courses.find(c => c.id === courseId);
  if (!course) return cyberResponse(res, 404, null, { code: 'NOT_FOUND', message: 'Course not found' });

  const enrollments = readJSON(ENROLLMENTS_FILE);
  const existing = enrollments.find(e => e.studentId === studentId && e.courseId === courseId);
  if (existing) return cyberResponse(res, 409, null, { code: 'ALREADY_ENROLLED', message: 'Already enrolled in this course' });

  // Guard: fail clearly when the payment gateway is not configured
  if (!RAZORPAY_KEY_ID || !RAZORPAY_KEY_SECRET) {
    return cyberResponse(res, 503, null, {
      code: 'PAYMENTS_NOT_CONFIGURED',
      message: 'Payment gateway is not configured. Set RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET environment variables.'
    });
  }

  // Create Razorpay order
  const amount = course.price * 100; // Razorpay expects paise
  let order;
  try {
    order = await razorpay.orders.create({
      amount,
      currency: 'INR',
      receipt: `enroll_${studentId}_${courseId}_${Date.now()}`,
      notes: { studentId, courseId, courseName: course.title }
    });
  } catch (err) {
    console.error('Razorpay order creation failed:', err.error ? err.error : err);
    return cyberResponse(res, 502, null, { code: 'PAYMENT_GATEWAY_ERROR', message: 'Could not create payment order. Please try again.' });
  }

  // Save pending order
  const orders = readJSON(ORDERS_FILE);
  const newOrder = {
    id: uuidv4(),
    razorpayOrderId: order.id,
    studentId,
    courseId,
    amount: course.price,
    currency: 'INR',
    status: 'PENDING',
    createdAt: new Date().toISOString()
  };
  orders.push(newOrder);
  writeJSON(ORDERS_FILE, orders);

  cyberResponse(res, 200, {
    orderId: newOrder.id,
    razorpayOrderId: order.id,
    amount: order.amount,
    currency: order.currency,
    keyId: RAZORPAY_KEY_ID,
    course: { id: course.id, title: course.title, price: course.price }
  }, { message: 'Order created. Proceed to payment.' });
});

app.post('/api/payment/verify', authMiddleware, async (req, res) => {
  const { razorpay_order_id, razorpay_payment_id, razorpay_signature, orderId } = req.body;

  const crypto = require('crypto');
  const expectedSignature = crypto
    .createHmac('sha256', RAZORPAY_KEY_SECRET)
    .update(`${razorpay_order_id}|${razorpay_payment_id}`)
    .digest('hex');

  if (expectedSignature !== razorpay_signature) {
    return cyberResponse(res, 400, null, { code: 'INVALID_SIGNATURE', message: 'Payment verification failed' });
  }

  // Update order
  const orders = readJSON(ORDERS_FILE);
  const order = orders.find(o => o.id === orderId || o.razorpayOrderId === razorpay_order_id);
  if (!order) return cyberResponse(res, 404, null, { code: 'NOT_FOUND', message: 'Order not found' });

  order.status = 'PAID';
  order.razorpayPaymentId = razorpay_payment_id;
  order.razorpaySignature = razorpay_signature;
  order.paidAt = new Date().toISOString();
  writeJSON(ORDERS_FILE, orders);

  // Create enrollment
  const enrollments = readJSON(ENROLLMENTS_FILE);
  const enrollment = {
    id: uuidv4(),
    studentId: order.studentId,
    courseId: order.courseId,
    orderId: order.id,
    progress: 0,
    completedLessons: [],
    enrolledAt: new Date().toISOString(),
    lastAccessed: new Date().toISOString()
  };
  enrollments.push(enrollment);
  writeJSON(ENROLLMENTS_FILE, enrollments);

  cyberResponse(res, 200, { enrollment }, { message: 'Payment verified. Enrollment confirmed.' });
});

app.get('/api/my-courses', authMiddleware, (req, res) => {
  const enrollments = readJSON(ENROLLMENTS_FILE).filter(e => e.studentId === req.user.id);
  const courses = readJSON(COURSES_FILE);

  const myCourses = enrollments.map(e => {
    const course = courses.find(c => c.id === e.courseId);
    return { ...e, course: course ? { id: course.id, title: course.title, thumbnail: course.thumbnail, price: course.price } : null };
  }).filter(mc => mc.course);

  cyberResponse(res, 200, myCourses, { count: myCourses.length });
});

app.get('/api/my-courses/:courseId/progress', authMiddleware, (req, res) => {
  const enrollments = readJSON(ENROLLMENTS_FILE);
  const enrollment = enrollments.find(e => e.studentId === req.user.id && e.courseId === req.params.courseId);
  if (!enrollment) return cyberResponse(res, 404, null, { code: 'NOT_ENROLLED', message: 'Not enrolled in this course' });

  const course = readJSON(COURSES_FILE).find(c => c.id === req.params.courseId);
  const totalLessons = (course?.lessons || []).length;

  cyberResponse(res, 200, {
    ...enrollment,
    totalLessons,
    completionPercent: totalLessons > 0 ? Math.round((enrollment.completedLessons.length / totalLessons) * 100) : 0
  });
});

app.post('/api/my-courses/:courseId/lesson/:lessonId/complete', authMiddleware, (req, res) => {
  const enrollments = readJSON(ENROLLMENTS_FILE);
  const enrollment = enrollments.find(e => e.studentId === req.user.id && e.courseId === req.params.courseId);
  if (!enrollment) return cyberResponse(res, 404, null, { code: 'NOT_ENROLLED', message: 'Not enrolled in this course' });

  if (!enrollment.completedLessons.includes(req.params.lessonId)) {
    enrollment.completedLessons.push(req.params.lessonId);
    enrollment.progress = enrollment.completedLessons.length;
    enrollment.lastAccessed = new Date().toISOString();
    writeJSON(ENROLLMENTS_FILE, enrollments);
  }

  cyberResponse(res, 200, enrollment, { message: 'Lesson marked complete' });
});

// ★ ROUTES — ADMIN AUTH
app.post('/api/admin/login', async (req, res) => {
  const { email, password } = req.body;
  const admin = readJSON(ADMIN_FILE);

  if (email !== admin.email) {
    return cyberResponse(res, 401, null, { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' });
  }

  const valid = await bcrypt.compare(password, admin.passwordHash);
  if (!valid) {
    return cyberResponse(res, 401, null, { code: 'INVALID_CREDENTIALS', message: 'Invalid credentials' });
  }

  req.session.admin = true;
  req.session.adminEmail = email;

  const token = jwt.sign({ id: 'admin', email, role: 'admin' }, JWT_SECRET, { expiresIn: '24h' });

  cyberResponse(res, 200, { token, admin: { email, role: 'admin' } }, { message: 'Admin access granted. Welcome to the core.' });
});

app.post('/api/admin/logout', (req, res) => {
  req.session.destroy();
  cyberResponse(res, 200, null, { message: 'Admin session terminated.' });
});

app.get('/api/admin/me', (req, res) => {
  if (req.session?.admin) {
    cyberResponse(res, 200, { admin: { email: req.session.adminEmail, role: 'admin' } });
  } else {
    cyberResponse(res, 401, null, { code: 'UNAUTHORIZED', message: 'Admin session not found' });
  }
});

// ★ ROUTES — ADMIN COURSES (CRUD)
app.get('/api/admin/courses', adminMiddleware, (req, res) => {
  const courses = readJSON(COURSES_FILE);
  cyberResponse(res, 200, courses, { count: courses.length });
});

app.post('/api/admin/courses', adminMiddleware, (req, res) => {
  const courses = readJSON(COURSES_FILE);
  const newCourse = {
    id: uuidv4(),
    ...req.body,
    published: req.body.published || false,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  courses.push(newCourse);
  writeJSON(COURSES_FILE, courses);
  cyberResponse(res, 201, newCourse, { message: 'Course created. Injected into database.' });
});

app.put('/api/admin/courses/:id', adminMiddleware, (req, res) => {
  const courses = readJSON(COURSES_FILE);
  const idx = courses.findIndex(c => c.id === req.params.id);
  if (idx === -1) return cyberResponse(res, 404, null, { code: 'NOT_FOUND', message: 'Course not found' });

  courses[idx] = { ...courses[idx], ...req.body, updatedAt: new Date().toISOString() };
  writeJSON(COURSES_FILE, courses);
  cyberResponse(res, 200, courses[idx], { message: 'Course updated. Database synchronized.' });
});

app.delete('/api/admin/courses/:id', adminMiddleware, (req, res) => {
  let courses = readJSON(COURSES_FILE);
  const idx = courses.findIndex(c => c.id === req.params.id);
  if (idx === -1) return cyberResponse(res, 404, null, { code: 'NOT_FOUND', message: 'Course not found' });

  const deleted = courses.splice(idx, 1)[0];
  writeJSON(COURSES_FILE, courses);
  cyberResponse(res, 200, deleted, { message: 'Course purged from database.' });
});

// ★ ROUTES — ADMIN STUDENTS & ENROLLMENTS
app.get('/api/admin/students', adminMiddleware, (req, res) => {
  const students = readJSON(STUDENTS_FILE).map(s => ({
    id: s.id, email: s.email, name: s.name, role: s.role,
    createdAt: s.createdAt, lastLogin: s.lastLogin
  }));
  cyberResponse(res, 200, students, { count: students.length });
});

app.get('/api/admin/enrollments', adminMiddleware, (req, res) => {
  const enrollments = readJSON(ENROLLMENTS_FILE);
  const students = readJSON(STUDENTS_FILE);
  const courses = readJSON(COURSES_FILE);

  const enriched = enrollments.map(e => ({
    ...e,
    student: students.find(s => s.id === e.studentId) || {},
    course: courses.find(c => c.id === e.courseId) || {}
  }));

  cyberResponse(res, 200, enriched, { count: enriched.length });
});

app.get('/api/admin/orders', adminMiddleware, (req, res) => {
  const orders = readJSON(ORDERS_FILE);
  const students = readJSON(STUDENTS_FILE);
  const courses = readJSON(COURSES_FILE);

  const enriched = orders.map(o => ({
    ...o,
    student: students.find(s => s.id === o.studentId) || {},
    course: courses.find(c => c.id === o.courseId) || {}
  }));

  cyberResponse(res, 200, enriched, { count: enriched.length });
});

// ★ ROUTES — ADMIN STATS
app.get('/api/admin/stats', adminMiddleware, (req, res) => {
  const courses = readJSON(COURSES_FILE);
  const students = readJSON(STUDENTS_FILE);
  const enrollments = readJSON(ENROLLMENTS_FILE);
  const orders = readJSON(ORDERS_FILE);

  const paidOrders = orders.filter(o => o.status === 'PAID');
  const revenue = paidOrders.reduce((sum, o) => sum + (o.amount || 0), 0);

  cyberResponse(res, 200, {
    totalCourses: courses.length,
    publishedCourses: courses.filter(c => c.published).length,
    totalStudents: students.length,
    totalEnrollments: enrollments.length,
    totalOrders: orders.length,
    paidOrders: paidOrders.length,
    revenue,
    conversionRate: orders.length > 0 ? ((paidOrders.length / orders.length) * 100).toFixed(1) : 0
  }, { banner: '>>> SYSTEM METRICS <<<' });
});

// ★ FRONTEND ROUTES
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/index.html'));
});

app.get('/courses', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/courses.html'));
});

app.get('/course/:id', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/course-detail.html'));
});

app.get('/login', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/login.html'));
});

app.get('/register', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/register.html'));
});

app.get('/dashboard', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/dashboard.html'));
});

app.get('/course/:id/learn', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/learn.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin.html'));
});

app.get('/admin/*', (req, res) => {
  res.sendFile(path.join(__dirname, '../public/admin.html'));
});

// ★ START SERVER
// Safety net: log unexpected promise rejections instead of crashing the process
process.on('unhandledRejection', (reason) => {
  console.error('Unhandled promise rejection:', reason);
});

app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════════════════════╗
║  ███████╗███████╗██████╗ ██╗   ██╗███████╗███████╗████████╗  ║
║  ██╔════╝██╔════╝██╔══██╗██║   ██║██╔════╝██╔════╝╚══██╔══╝  ║
║  ███████╗█████╗  ██████╔╝██║   ██║███████╗█████╗     ██║     ║
║  ╚════██║██╔══╝  ██╔══██╗██║   ██║╚════██║██╔══╝     ██║     ║
║  ███████║███████╗██║  ██║╚██████╔╝███████║███████╗   ██║     ║
║  ╚══════╝╚══════╝╚═╝  ╚═╝ ╚═════╝ ╚══════╝╚══════╝   ╚═╝     ║
║                                                              ║
║  ETHICAL HACKING COURSE PLATFORM v1.0.0                      ║
║  Learn. Hack. Defend.                                        ║
╠══════════════════════════════════════════════════════════════╣
║  Server running on http://localhost:${PORT}                    ║
║  Admin panel: http://localhost:${PORT}/admin                   ║
║  API Health:  http://localhost:${PORT}/api/health              ║
╚══════════════════════════════════════════════════════════════╝
  `);
});