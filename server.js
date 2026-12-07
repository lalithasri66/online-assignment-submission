const express = require('express');
const session = require('express-session');
const cors = require('cors');
const multer = require('multer');
const bcrypt = require('bcryptjs');
const path = require('path');
const fs = require('fs');
const { v4: uuidv4 } = require('uuid');
const { initializeDatabase } = require('./db');

const app = express();
const PORT = 3000;
const sessionSecret = process.env.SESSION_SECRET;

if (!sessionSecret && process.env.NODE_ENV === 'production') {
    throw new Error('SESSION_SECRET must be set when NODE_ENV is production');
}

// Initialize database
const db = initializeDatabase();

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

// Middleware
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
app.use('/uploads', express.static(uploadsDir));
app.use(session({
    secret: sessionSecret || 'development-only-assignment-portal-secret',
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 24 * 60 * 60 * 1000 }
}));

// Multer config for PDF uploads
const storage = multer.diskStorage({
    destination: (req, file, cb) => cb(null, uploadsDir),
    filename: (req, file, cb) => {
        const unique = uuidv4();
        cb(null, `${unique}-${file.originalname}`);
    }
});
const upload = multer({
    storage,
    fileFilter: (req, file, cb) => {
        if (file.mimetype === 'application/pdf') cb(null, true);
        else cb(new Error('Only PDF files are allowed'), false);
    },
    limits: { fileSize: 10 * 1024 * 1024 } // 10MB
});

// Auth middleware
function requireAuth(role) {
    return (req, res, next) => {
        if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });
        if (role && req.session.user.role !== role) return res.status(403).json({ error: 'Access denied' });
        next();
    };
}

// ===================== AUTH ROUTES =====================

// Student login
app.post('/api/auth/student/login', (req, res) => {
    const { student_id, password } = req.body;
    if (!student_id || !password) return res.status(400).json({ error: 'Student ID and password are required' });

    const student = db.prepare('SELECT * FROM students WHERE student_id = ?').get(student_id);
    if (!student) return res.status(401).json({ error: 'Invalid Student ID' });
    if (student.status !== 'active') return res.status(401).json({ error: 'Account is not active' });

    if (!bcrypt.compareSync(password, student.password)) return res.status(401).json({ error: 'Invalid password' });

    req.session.user = { id: student.id, role: 'student', student_id: student.student_id, name: student.name };
    res.json({ success: true, user: req.session.user });
});

// Teacher OTP request
app.post('/api/auth/teacher/request-otp', (req, res) => {
    const { teacher_id } = req.body;
    if (!teacher_id) return res.status(400).json({ error: 'Teacher ID is required' });

    const teacher = db.prepare('SELECT * FROM teachers WHERE teacher_id = ?').get(teacher_id);
    if (!teacher) return res.status(401).json({ error: 'Invalid Teacher ID' });

    // Generate 6-digit OTP
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000).toISOString(); // 5 min

    // Clean old OTPs for this teacher
    db.prepare('DELETE FROM otp_store WHERE teacher_id = ?').run(teacher_id);
    db.prepare('INSERT INTO otp_store (teacher_id, otp, expires_at) VALUES (?, ?, ?)').run(teacher_id, otp, expiresAt);

    // In production, send OTP via SMS. For demo, we return it.
    console.log(`📱 OTP for ${teacher_id}: ${otp}`);
    res.json({ success: true, message: `OTP sent to ${teacher.phone.replace(/\d(?=\d{4})/g, '*')}`, otp_demo: otp });
});

// Teacher OTP verify
app.post('/api/auth/teacher/verify-otp', (req, res) => {
    const { teacher_id, otp } = req.body;
    if (!teacher_id || !otp) return res.status(400).json({ error: 'Teacher ID and OTP are required' });

    const record = db.prepare('SELECT * FROM otp_store WHERE teacher_id = ? AND otp = ? AND used = 0 AND datetime(expires_at) > datetime(\'now\') ORDER BY created_at DESC LIMIT 1').get(teacher_id, otp);
    if (!record) return res.status(401).json({ error: 'Invalid or expired OTP' });

    db.prepare('UPDATE otp_store SET used = 1 WHERE id = ?').run(record.id);

    const teacher = db.prepare('SELECT * FROM teachers WHERE teacher_id = ?').get(teacher_id);
    req.session.user = { id: teacher.id, role: 'teacher', teacher_id: teacher.teacher_id, name: teacher.name };
    res.json({ success: true, user: req.session.user });
});

// Admin login
app.post('/api/auth/admin/login', (req, res) => {
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password are required' });

    const admin = db.prepare('SELECT * FROM admins WHERE username = ?').get(username);
    if (!admin) return res.status(401).json({ error: 'Invalid credentials' });
    if (!bcrypt.compareSync(password, admin.password)) return res.status(401).json({ error: 'Invalid credentials' });

    req.session.user = { id: admin.id, role: 'admin', username: admin.username, name: 'Administrator' };
    res.json({ success: true, user: req.session.user });
});

// Check session
app.get('/api/auth/me', (req, res) => {
    if (!req.session.user) return res.status(401).json({ error: 'Not authenticated' });
    res.json({ user: req.session.user });
});

// Logout
app.post('/api/auth/logout', (req, res) => {
    req.session.destroy();
    res.json({ success: true });
});

// ===================== STUDENT ROUTES =====================

app.get('/api/student/profile', requireAuth('student'), (req, res) => {
    const student = db.prepare(`
    SELECT s.*, b.name as branch_name, b.code as branch_code
    FROM students s JOIN branches b ON s.branch_id = b.id
    WHERE s.id = ?
  `).get(req.session.user.id);
    if (!student) return res.status(404).json({ error: 'Student not found' });
    delete student.password;
    res.json(student);
});

app.get('/api/student/subjects', requireAuth('student'), (req, res) => {
    const student = db.prepare('SELECT * FROM students WHERE id = ?').get(req.session.user.id);
    const subjects = db.prepare('SELECT * FROM subjects WHERE branch_id = ? AND semester = ?').all(student.branch_id, student.semester);
    res.json(subjects);
});

app.get('/api/student/assignments', requireAuth('student'), (req, res) => {
    const assignments = db.prepare(`
    SELECT a.*, sub.name as subject_name, sub.code as subject_code
    FROM assignments a JOIN subjects sub ON a.subject_id = sub.id
    WHERE a.student_id = ? ORDER BY a.submitted_at DESC
  `).all(req.session.user.id);
    res.json(assignments);
});

// Submit assignment with validation
app.post('/api/student/submit-assignment', requireAuth('student'), upload.single('assignment'), async (req, res) => {
    try {
        const { subject_id } = req.body;
        if (!subject_id) return res.status(400).json({ error: 'Subject is required' });
        if (!req.file) return res.status(400).json({ error: 'PDF file is required' });

        const student = db.prepare('SELECT * FROM students WHERE id = ?').get(req.session.user.id);

        // --- Validation 1: Duplicate/ownership check ---
        const existing = db.prepare('SELECT * FROM assignments WHERE student_id = ? AND subject_id = ?').get(student.id, subject_id);
        if (existing) {
            fs.unlinkSync(req.file.path);
            return res.status(400).json({ error: 'You have already submitted an assignment for this subject. Duplicate submission rejected.', validation: 'duplicate' });
        }

        // --- Validation 2: OCR-based Roll Number Check ---
        let validationNotes = [];
        let ocrPageImages = []; // keep page-0 image buffer for similarity check below
        let rollNumberVerified = false;
        let ocrSkipped = false;

        try {
            console.log(`🔍 OCR: Converting PDF to images for ${student.roll_number}...`);
            ocrPageImages = await extractPdfImages(req.file.path);

            if (ocrPageImages.length === 0) {
                fs.unlinkSync(req.file.path);
                return res.status(400).json({ error: 'Could not render PDF pages. Please upload a valid PDF document.' });
            } else {
                // Run OCR on each page and collect all text
                let allOcrText = '';
                let totalConfidence = 0;
                let pageCount = 0;
                
                for (const imgBuf of ocrPageImages) {
                    const { text, confidence } = await ocrBuffer(imgBuf);
                    allOcrText += ' ' + text;
                    totalConfidence += confidence;
                    pageCount++;
                }

                const avgConfidence = pageCount > 0 ? totalConfidence / pageCount : 0;
                console.log(`🔍 OCR: avg confidence=${avgConfidence.toFixed(1)}%, text length=${allOcrText.trim().length}`);

                const normalizeForOCR = (str) => {
                    return str.toLowerCase()
                        .replace(/[\s\-\.]/g, '')
                        .replace(/o/g, '0')
                        .replace(/s/g, '5')
                        .replace(/[il\|]/g, '1')
                        .replace(/z/g, '2')
                        .replace(/b/g, '8')
                        .replace(/q/g, '9')
                        .replace(/g/g, '6')
                        .replace(/t/g, '7');
                };

                const normalizedText = normalizeForOCR(allOcrText);
                const normalizedRoll = normalizeForOCR(student.roll_number);

                if (normalizedText.includes(normalizedRoll)) {
                    rollNumberVerified = true;
                    validationNotes.push(`Roll number "${student.roll_number}" verified via OCR (confidence: ${avgConfidence.toFixed(0)}%).`);
                } else {
                    // Check if a DIFFERENT student's roll number appears in this document
                    const allStudents = db.prepare(
                        'SELECT roll_number, name FROM students WHERE id != ? AND status = ?'
                    ).all(student.id, 'active');

                    let foundOtherRoll = null;
                    for (const other of allStudents) {
                        const otherNorm = normalizeForOCR(other.roll_number);
                        if (otherNorm.length >= 8 && normalizedText.includes(otherNorm)) {
                            foundOtherRoll = other.roll_number;
                            break;
                        }
                    }

                    if (foundOtherRoll) {
                        // Hard reject — belongs to another student
                        fs.unlinkSync(req.file.path);
                        return res.status(400).json({
                            error: `This assignment appears to belong to another student (roll number "${foundOtherRoll}" detected on the document). Submission rejected.`,
                            validation: 'roll_number_mismatch'
                        });
                    } else if (avgConfidence < 85) {
                        // Handwriting or poor scan. We couldn't find their exact roll number, but we didn't find anyone else's either.
                        validationNotes.push(`Could not perfectly verify roll number via OCR (confidence: ${avgConfidence.toFixed(0)}%). Flagged for manual teacher review.`);
                        rollNumberVerified = true; // allow it to submit
                    } else {
                        // High confidence digital/printed text, but roll number not found
                        fs.unlinkSync(req.file.path);
                        return res.status(400).json({
                            error: `Your roll number "${student.roll_number}" was not found on the document. Please ensure your roll number is clearly written on at least one page and resubmit.`,
                            validation: 'roll_number'
                        });
                    }
                }
            }
        } catch (ocrErr) {
            console.error('OCR error (non-fatal):', ocrErr.message);
            // If the system itself fails, we reject it to be safe instead of allowing bypass
            fs.unlinkSync(req.file.path);
            return res.status(500).json({ error: 'Internal system error during document verification. Please try again or contact administrator.' });
        }

        // --- Validation 3: Image-based Similarity Check ---
        let similarityScore = 0;
        if (!ocrSkipped && ocrPageImages.length > 0) {
            try {
                const otherAssignments = db.prepare(`
                    SELECT a.file_path FROM assignments a
                    WHERE a.subject_id = ? AND a.student_id != ? AND a.status = 'submitted'
                `).all(subject_id, student.id);

                const newPageImg = ocrPageImages[0]; // compare first page only for performance

                for (const other of otherAssignments) {
                    try {
                        const otherFullPath = path.join(__dirname, other.file_path);
                        if (!fs.existsSync(otherFullPath)) continue;
                        const otherImages = await extractPdfImages(otherFullPath);
                        if (otherImages.length === 0) continue;

                        const sim = await compareImages(newPageImg, otherImages[0]);
                        similarityScore = Math.max(similarityScore, sim);

                        if (similarityScore > 0.85) break; // no need to check further
                    } catch (e) { /* skip individual comparison errors */ }
                }

                if (similarityScore > 0.85) {
                    fs.unlinkSync(req.file.path);
                    return res.status(400).json({
                        error: `Assignment rejected: the document is visually identical (${(similarityScore * 100).toFixed(1)}% pixel match) to another submission. Possible copied or duplicate physical document.`,
                        validation: 'image_similarity'
                    });
                }
                if (similarityScore > 0.5) {
                    validationNotes.push(`Moderate visual similarity detected (${(similarityScore * 100).toFixed(1)}%). Flagged for manual review.`);
                }
            } catch (simErr) {
                console.error('Image similarity error (non-fatal):', simErr.message);
                // Don't block submission if similarity check fails
            }
        }

        // --- Save assignment ---
        const filePath = req.file.path.replace(__dirname, '').replace(/\\/g, '/');
        db.prepare(`
            INSERT INTO assignments (student_id, subject_id, file_path, original_name, status, similarity_score, validation_notes)
            VALUES (?, ?, ?, ?, 'submitted', ?, ?)
        `).run(student.id, subject_id, filePath, req.file.originalname, similarityScore, validationNotes.join(' | '));

        res.json({ success: true, message: 'Assignment submitted successfully!', validation_notes: validationNotes });
    } catch (err) {
        console.error('Submission error:', err);
        if (req.file && fs.existsSync(req.file.path)) fs.unlinkSync(req.file.path);
        res.status(500).json({ error: 'Submission failed. Please try again.' });
    }
});

// ===================== OCR & IMAGE HELPERS =====================

/**
 * Convert a PDF file into an array of PNG Buffer objects (one per page).
 * Uses mupdf (official WebAssembly port — no native compilation needed).
 */
async function extractPdfImages(filePath) {
    const mupdf = await import('mupdf');
    const data = fs.readFileSync(filePath);
    const doc = mupdf.Document.openDocument(data, 'application/pdf');
    const images = [];
    const pageCount = doc.countPages();
    for (let i = 0; i < pageCount; i++) {
        const page = doc.loadPage(i);
        // scale=2 → ~150 dpi, good quality for OCR
        const matrix = mupdf.Matrix.scale(2.0, 2.0);
        const pixmap = page.toPixmap(matrix, mupdf.ColorSpace.DeviceRGB, false, true);
        images.push(Buffer.from(pixmap.asPNG()));
    }
    return images;
}

/**
 * Run Tesseract OCR on a PNG Buffer and return { text, confidence }.
 * Uses tesseract.js v5 with English language.
 */
async function ocrBuffer(imageBuffer) {
    const Tesseract = require('tesseract.js');
    const result = await Tesseract.recognize(imageBuffer, 'eng', {
        logger: () => {} // suppress progress logs
    });
    const text = result.data.text || '';
    const confidence = result.data.confidence || 0;
    return { text, confidence };
}

/**
 * Compare two PNG Buffers pixel-by-pixel using pixelmatch.
 * Resizes both to 400×600 greyscale before comparison to normalise scan quality.
 * Returns a similarity score from 0.0 (completely different) to 1.0 (identical).
 */
async function compareImages(buf1, buf2) {
    const { PNG } = require('pngjs');
    const pixelmatch = require('pixelmatch');

    const parse = (buf) => new Promise((resolve, reject) => {
        const png = new PNG();
        png.parse(buf, (err, data) => err ? reject(err) : resolve(data));
    });

    const [img1, img2] = await Promise.all([parse(buf1), parse(buf2)]);

    // Resize both to the same target dimensions for a fair comparison
    const W = 400, H = 600;
    const resized1 = resizePng(img1, W, H);
    const resized2 = resizePng(img2, W, H);

    const diff = new Uint8Array(W * H * 4);
    const diffPixels = pixelmatch(resized1, resized2, diff, W, H, {
        threshold: 0.15,  // tolerance for scan quality differences
        includeAA: false  // ignore anti-aliasing differences
    });

    const totalPixels = W * H;
    const similarity = 1 - (diffPixels / totalPixels);
    return Math.max(0, similarity);
}

/**
 * Nearest-neighbour resize of a pngjs PNG image data to target width/height.
 * Returns a Uint8Array of RGBA pixels.
 */
function resizePng(png, targetW, targetH) {
    const src = png.data;
    const srcW = png.width;
    const srcH = png.height;
    const out = new Uint8Array(targetW * targetH * 4);

    for (let y = 0; y < targetH; y++) {
        for (let x = 0; x < targetW; x++) {
            const srcX = Math.floor((x / targetW) * srcW);
            const srcY = Math.floor((y / targetH) * srcH);
            const srcIdx = (srcY * srcW + srcX) * 4;
            const dstIdx = (y * targetW + x) * 4;
            out[dstIdx]     = src[srcIdx];     // R
            out[dstIdx + 1] = src[srcIdx + 1]; // G
            out[dstIdx + 2] = src[srcIdx + 2]; // B
            out[dstIdx + 3] = src[srcIdx + 3]; // A
        }
    }
    return out;
}

// Text similarity (Jaccard on word n-grams) — kept for digital/text-based PDFs
function calculateSimilarity(text1, text2) {
    const getNGrams = (text, n = 3) => {
        const words = text.toLowerCase().replace(/[^a-z0-9\s]/g, '').split(/\s+/).filter(w => w.length > 2);
        const grams = new Set();
        for (let i = 0; i <= words.length - n; i++) {
            grams.add(words.slice(i, i + n).join(' '));
        }
        return grams;
    };
    const set1 = getNGrams(text1);
    const set2 = getNGrams(text2);
    if (set1.size === 0 || set2.size === 0) return 0;
    let intersection = 0;
    for (const g of set1) { if (set2.has(g)) intersection++; }
    return intersection / (set1.size + set2.size - intersection);
}

// ===================== TEACHER ROUTES =====================

app.get('/api/teacher/branches', requireAuth('teacher'), (req, res) => {
    const branches = db.prepare(`
    SELECT b.* FROM branches b
    JOIN teacher_branches tb ON b.id = tb.branch_id
    WHERE tb.teacher_id = ?
  `).all(req.session.user.id);
    res.json(branches);
});

app.get('/api/teacher/branches/:branchId/years', requireAuth('teacher'), (req, res) => {
    const years = db.prepare('SELECT DISTINCT year FROM students WHERE branch_id = ? AND status = ? ORDER BY year').all(req.params.branchId, 'active');
    res.json(years.map(y => y.year));
});

app.get('/api/teacher/branches/:branchId/year/:year/sections', requireAuth('teacher'), (req, res) => {
    const sections = db.prepare('SELECT DISTINCT section FROM students WHERE branch_id = ? AND year = ? AND status = ? ORDER BY section').all(req.params.branchId, req.params.year, 'active');
    res.json(sections.map(s => s.section));
});

app.get('/api/teacher/branches/:branchId/year/:year/section/:section/students', requireAuth('teacher'), (req, res) => {
    const students = db.prepare(`
    SELECT s.id, s.student_id, s.name, s.roll_number, s.semester, s.section,
    (SELECT COUNT(*) FROM assignments a WHERE a.student_id = s.id) as total_submissions
    FROM students s
    WHERE s.branch_id = ? AND s.year = ? AND s.section = ? AND s.status = 'active'
    ORDER BY s.roll_number
  `).all(req.params.branchId, req.params.year, req.params.section);
    res.json(students);
});

app.get('/api/teacher/students/:studentId/assignments', requireAuth('teacher'), (req, res) => {
    const assignments = db.prepare(`
    SELECT a.*, sub.name as subject_name, sub.code as subject_code,
    s.name as student_name, s.roll_number
    FROM assignments a
    JOIN subjects sub ON a.subject_id = sub.id
    JOIN students s ON a.student_id = s.id
    WHERE a.student_id = ?
    ORDER BY a.submitted_at DESC
  `).all(req.params.studentId);
    res.json(assignments);
});

app.get('/api/teacher/assignments/:id/view', requireAuth('teacher'), (req, res) => {
    const assignment = db.prepare('SELECT * FROM assignments WHERE id = ?').get(req.params.id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });
    const filePath = path.join(__dirname, assignment.file_path);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
    res.sendFile(filePath); // Send inline instead of forcing download
});

app.put('/api/teacher/assignments/:id/status', requireAuth('teacher'), (req, res) => {
    const { status } = req.body;
    if (!['approved', 'rejected'].includes(status)) return res.status(400).json({ error: 'Invalid status' });
    db.prepare('UPDATE assignments SET status = ? WHERE id = ?').run(status, req.params.id);
    res.json({ success: true, message: `Assignment marked as ${status}` });
});

// ===================== ADMIN ROUTES =====================

// Analytics
app.get('/api/admin/analytics', requireAuth('admin'), (req, res) => {
    const totalStudents = db.prepare('SELECT COUNT(*) as count FROM students WHERE status = ?').get('active').count;
    const totalTeachers = db.prepare('SELECT COUNT(*) as count FROM teachers').get().count;
    const totalBranches = db.prepare('SELECT COUNT(*) as count FROM branches').get().count;
    const totalSubjects = db.prepare('SELECT COUNT(*) as count FROM subjects').get().count;
    const totalAssignments = db.prepare('SELECT COUNT(*) as count FROM assignments').get().count;
    const totalArchived = db.prepare("SELECT COUNT(*) as count FROM students WHERE status = 'archived'").get().count;

    const branchStats = db.prepare(`
    SELECT b.name, b.code,
    (SELECT COUNT(*) FROM students s WHERE s.branch_id = b.id AND s.status = 'active') as students,
    (SELECT COUNT(*) FROM subjects sub WHERE sub.branch_id = b.id) as subjects,
    (SELECT COUNT(*) FROM assignments a JOIN students s ON a.student_id = s.id WHERE s.branch_id = b.id) as submissions
    FROM branches b ORDER BY b.name
  `).all();

    res.json({ totalStudents, totalTeachers, totalBranches, totalSubjects, totalAssignments, totalArchived, branchStats });
});

// Student CRUD
app.get('/api/admin/students', requireAuth('admin'), (req, res) => {
    const students = db.prepare(`
    SELECT s.*, b.name as branch_name, b.code as branch_code
    FROM students s JOIN branches b ON s.branch_id = b.id
    ORDER BY s.status, s.branch_id, s.year, s.section, s.roll_number
  `).all();
    students.forEach(s => delete s.password);
    res.json(students);
});

app.post('/api/admin/students', requireAuth('admin'), (req, res) => {
    const { student_id, name, password, roll_number, branch_id, semester, year, section, email } = req.body;
    if (!student_id || !name || !password || !roll_number || !branch_id) {
        return res.status(400).json({ error: 'Required fields: student_id, name, password, roll_number, branch_id' });
    }
    try {
        const hashed = bcrypt.hashSync(password, 10);
        db.prepare('INSERT INTO students (student_id, name, password, roll_number, branch_id, semester, year, section, email) VALUES (?,?,?,?,?,?,?,?,?)')
            .run(student_id, name, hashed, roll_number, branch_id, semester || 1, year || 1, section || 'A', email || null);
        res.json({ success: true, message: 'Student added successfully' });
    } catch (e) {
        res.status(400).json({ error: e.message.includes('UNIQUE') ? 'Student ID already exists' : e.message });
    }
});

app.put('/api/admin/students/:id', requireAuth('admin'), (req, res) => {
    const { name, roll_number, branch_id, semester, year, section, email, password } = req.body;
    try {
        if (password) {
            const hashed = bcrypt.hashSync(password, 10);
            db.prepare('UPDATE students SET name=?, roll_number=?, branch_id=?, semester=?, year=?, section=?, email=?, password=? WHERE id=?')
                .run(name, roll_number, branch_id, semester, year, section, email || null, hashed, req.params.id);
        } else {
            db.prepare('UPDATE students SET name=?, roll_number=?, branch_id=?, semester=?, year=?, section=?, email=? WHERE id=?')
                .run(name, roll_number, branch_id, semester, year, section, email || null, req.params.id);
        }
        res.json({ success: true, message: 'Student updated successfully' });
    } catch (e) {
        res.status(400).json({ error: e.message });
    }
});

app.delete('/api/admin/students/:id', requireAuth('admin'), (req, res) => {
    db.prepare('DELETE FROM students WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Student removed successfully' });
});

// ===== ADMIN HIERARCHICAL STUDENT ROUTES =====

// Get distinct years for students in a branch
app.get('/api/admin/branches/:id/years', requireAuth('admin'), (req, res) => {
    const years = db.prepare('SELECT DISTINCT year FROM students WHERE branch_id = ? AND status = ? ORDER BY year').all(req.params.id, 'active');
    res.json(years.map(y => y.year));
});

// Get distinct sections for branch + year
app.get('/api/admin/branches/:id/year/:year/sections', requireAuth('admin'), (req, res) => {
    const sections = db.prepare("SELECT DISTINCT section FROM students WHERE branch_id = ? AND year = ? AND status = 'active' AND section != '' ORDER BY section").all(req.params.id, req.params.year);
    res.json(sections.map(s => s.section));
});

// Get students filtered by branch + year (no section filter)
app.get('/api/admin/branches/:id/year/:year/students', requireAuth('admin'), (req, res) => {
    const students = db.prepare(`
    SELECT s.*, b.name as branch_name, b.code as branch_code
    FROM students s JOIN branches b ON s.branch_id = b.id
    WHERE s.branch_id = ? AND s.year = ? AND s.status = 'active'
    ORDER BY s.section, s.roll_number
  `).all(req.params.id, req.params.year);
    students.forEach(s => delete s.password);
    res.json(students);
});

// Get students filtered by branch + year + section
app.get('/api/admin/branches/:id/year/:year/section/:section/students', requireAuth('admin'), (req, res) => {
    const students = db.prepare(`
    SELECT s.*, b.name as branch_name, b.code as branch_code
    FROM students s JOIN branches b ON s.branch_id = b.id
    WHERE s.branch_id = ? AND s.year = ? AND s.section = ? AND s.status = 'active'
    ORDER BY s.roll_number
  `).all(req.params.id, req.params.year, req.params.section);
    students.forEach(s => delete s.password);
    res.json(students);
});

// Admin Assignment Download
app.get('/api/admin/assignments/:id/download', requireAuth('admin'), (req, res) => {
    const assignment = db.prepare('SELECT * FROM assignments WHERE id = ?').get(req.params.id);
    if (!assignment) return res.status(404).json({ error: 'Assignment not found' });
    const filePath = path.join(__dirname, assignment.file_path);
    if (!fs.existsSync(filePath)) return res.status(404).json({ error: 'File not found' });
    res.download(filePath, assignment.original_name || 'assignment.pdf');
});

// ===== ADMIN HIERARCHICAL SUBJECT ROUTES =====

// Get distinct years for subjects in a branch
app.get('/api/admin/branches/:id/years-for-subjects', requireAuth('admin'), (req, res) => {
    const years = db.prepare('SELECT DISTINCT year FROM subjects WHERE branch_id = ? ORDER BY year').all(req.params.id);
    // If no subjects yet, return years 1-4 as defaults
    if (years.length === 0) {
        res.json([1, 2, 3, 4]);
    } else {
        res.json(years.map(y => y.year));
    }
});

// Get distinct semesters for branch + year subjects
app.get('/api/admin/branches/:id/year/:year/semesters', requireAuth('admin'), (req, res) => {
    const semesters = db.prepare('SELECT DISTINCT semester FROM subjects WHERE branch_id = ? AND year = ? ORDER BY semester').all(req.params.id, req.params.year);
    // If no subjects, return the 2 semesters for that year as defaults
    if (semesters.length === 0) {
        const y = parseInt(req.params.year);
        res.json([(y - 1) * 2 + 1, (y - 1) * 2 + 2]);
    } else {
        res.json(semesters.map(s => s.semester));
    }
});

// Get subjects filtered by branch + year + semester
app.get('/api/admin/branches/:id/year/:year/semester/:sem/subjects', requireAuth('admin'), (req, res) => {
    const subjects = db.prepare(`
    SELECT sub.*, b.name as branch_name, b.code as branch_code
    FROM subjects sub JOIN branches b ON sub.branch_id = b.id
    WHERE sub.branch_id = ? AND sub.year = ? AND sub.semester = ?
    ORDER BY sub.code, sub.name
  `).all(req.params.id, req.params.year, req.params.sem);
    res.json(subjects);
});

// Subject CRUD
app.get('/api/admin/subjects', requireAuth('admin'), (req, res) => {
    const subjects = db.prepare(`
    SELECT sub.*, b.name as branch_name, b.code as branch_code
    FROM subjects sub JOIN branches b ON sub.branch_id = b.id
    ORDER BY b.name, sub.year, sub.semester, sub.name
  `).all();
    res.json(subjects);
});

app.post('/api/admin/subjects', requireAuth('admin'), (req, res) => {
    const { name, code, branch_id, year, semester } = req.body;
    if (!name || !code || !branch_id || !semester) return res.status(400).json({ error: 'All fields required' });
    try {
        db.prepare('INSERT INTO subjects (name, code, branch_id, year, semester) VALUES (?,?,?,?,?)').run(name, code, branch_id, year || 1, semester);
        res.json({ success: true, message: 'Subject added successfully' });
    } catch (e) {
        res.status(400).json({ error: e.message.includes('UNIQUE') ? 'Subject code already exists' : e.message });
    }
});

app.put('/api/admin/subjects/:id', requireAuth('admin'), (req, res) => {
    const { name, code, branch_id, year, semester } = req.body;
    try {
        db.prepare('UPDATE subjects SET name=?, code=?, branch_id=?, year=?, semester=? WHERE id=?').run(name, code, branch_id, year || 1, semester, req.params.id);
        res.json({ success: true, message: 'Subject updated successfully' });
    } catch (e) {
        res.status(400).json({ error: e.message });
    }
});

app.delete('/api/admin/subjects/:id', requireAuth('admin'), (req, res) => {
    db.prepare('DELETE FROM subjects WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Subject removed successfully' });
});

// Branch CRUD
app.get('/api/admin/branches', requireAuth('admin'), (req, res) => {
    const branches = db.prepare(`
    SELECT b.*,
    (SELECT COUNT(*) FROM students s WHERE s.branch_id = b.id AND s.status='active') as student_count,
    (SELECT COUNT(*) FROM subjects sub WHERE sub.branch_id = b.id) as subject_count
    FROM branches b ORDER BY b.name
  `).all();
    res.json(branches);
});

app.post('/api/admin/branches', requireAuth('admin'), (req, res) => {
    const { name, code } = req.body;
    if (!name || !code) return res.status(400).json({ error: 'Name and code are required' });
    try {
        db.prepare('INSERT INTO branches (name, code) VALUES (?, ?)').run(name, code);
        res.json({ success: true, message: 'Branch created successfully' });
    } catch (e) {
        res.status(400).json({ error: e.message.includes('UNIQUE') ? 'Branch already exists' : e.message });
    }
});

app.delete('/api/admin/branches/:id', requireAuth('admin'), (req, res) => {
    const studentCount = db.prepare('SELECT COUNT(*) as count FROM students WHERE branch_id = ?').get(req.params.id).count;
    if (studentCount > 0) return res.status(400).json({ error: 'Cannot delete branch with active students' });
    db.prepare('DELETE FROM branches WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Branch deleted successfully' });
});

// ===== HIERARCHICAL ADMIN ROUTES — Students =====

// Get distinct years for a branch (from students table)
app.get('/api/admin/branches/:id/years', requireAuth('admin'), (req, res) => {
    const years = db.prepare('SELECT DISTINCT year FROM students WHERE branch_id = ? ORDER BY year').all(req.params.id);
    res.json(years.map(y => y.year));
});

// Get distinct sections for branch+year
app.get('/api/admin/branches/:id/year/:year/sections', requireAuth('admin'), (req, res) => {
    const sections = db.prepare("SELECT DISTINCT section FROM students WHERE branch_id = ? AND year = ? AND section != '' ORDER BY section").all(req.params.id, req.params.year);
    res.json(sections.map(s => s.section));
});

// Get students filtered by branch+year (no section — for branches without sections)
app.get('/api/admin/branches/:id/year/:year/students', requireAuth('admin'), (req, res) => {
    const students = db.prepare(`
        SELECT s.*, b.name as branch_name, b.code as branch_code
        FROM students s JOIN branches b ON s.branch_id = b.id
        WHERE s.branch_id = ? AND s.year = ?
        ORDER BY s.section, s.roll_number
    `).all(req.params.id, req.params.year);
    students.forEach(s => delete s.password);
    res.json(students);
});

// Get students filtered by branch+year+section
app.get('/api/admin/branches/:id/year/:year/section/:section/students', requireAuth('admin'), (req, res) => {
    const students = db.prepare(`
        SELECT s.*, b.name as branch_name, b.code as branch_code
        FROM students s JOIN branches b ON s.branch_id = b.id
        WHERE s.branch_id = ? AND s.year = ? AND s.section = ?
        ORDER BY s.roll_number
    `).all(req.params.id, req.params.year, req.params.section);
    students.forEach(s => delete s.password);
    res.json(students);
});

// ===== HIERARCHICAL ADMIN ROUTES — Subjects =====

// Get distinct years for subjects in a branch
app.get('/api/admin/branches/:id/subject-years', requireAuth('admin'), (req, res) => {
    const years = db.prepare('SELECT DISTINCT year FROM subjects WHERE branch_id = ? ORDER BY year').all(req.params.id);
    // If no subjects yet, return default years 1-4
    if (years.length === 0) res.json([1, 2, 3, 4]);
    else res.json(years.map(y => y.year));
});

// Get distinct semesters for branch+year subjects
app.get('/api/admin/branches/:id/year/:year/semesters', requireAuth('admin'), (req, res) => {
    const semesters = db.prepare('SELECT DISTINCT semester FROM subjects WHERE branch_id = ? AND year = ? ORDER BY semester').all(req.params.id, req.params.year);
    // If no subjects yet, show default semesters for the year
    if (semesters.length === 0) {
        const y = parseInt(req.params.year);
        res.json([(y - 1) * 2 + 1, (y - 1) * 2 + 2]);
    } else {
        res.json(semesters.map(s => s.semester));
    }
});

// Get filtered subjects by branch+year+semester
app.get('/api/admin/branches/:id/year/:year/semester/:sem/subjects', requireAuth('admin'), (req, res) => {
    const subjects = db.prepare(`
        SELECT sub.*, b.name as branch_name, b.code as branch_code
        FROM subjects sub JOIN branches b ON sub.branch_id = b.id
        WHERE sub.branch_id = ? AND sub.year = ? AND sub.semester = ?
        ORDER BY sub.code
    `).all(req.params.id, req.params.year, req.params.sem);
    res.json(subjects);
});

// Teacher management
app.get('/api/admin/teachers', requireAuth('admin'), (req, res) => {
    const teachers = db.prepare('SELECT * FROM teachers ORDER BY name').all();
    const teacherBranches = db.prepare(`
    SELECT tb.teacher_id, b.id as branch_id, b.name as branch_name, b.code as branch_code
    FROM teacher_branches tb JOIN branches b ON tb.branch_id = b.id
  `).all();
    teachers.forEach(t => {
        t.branches = teacherBranches.filter(tb => tb.teacher_id === t.id);
    });
    res.json(teachers);
});

app.post('/api/admin/teachers', requireAuth('admin'), (req, res) => {
    const { teacher_id, name, phone, email, branch_ids } = req.body;
    if (!teacher_id || !name || !phone) return res.status(400).json({ error: 'teacher_id, name, phone are required' });
    try {
        const result = db.prepare('INSERT INTO teachers (teacher_id, name, phone, email) VALUES (?,?,?,?)').run(teacher_id, name, phone, email || null);
        if (branch_ids && branch_ids.length > 0) {
            const insertTB = db.prepare('INSERT INTO teacher_branches (teacher_id, branch_id) VALUES (?, ?)');
            for (const bid of branch_ids) insertTB.run(result.lastInsertRowid, bid);
        }
        res.json({ success: true, message: 'Teacher added successfully' });
    } catch (e) {
        res.status(400).json({ error: e.message.includes('UNIQUE') ? 'Teacher ID already exists' : e.message });
    }
});

app.put('/api/admin/teachers/:id/branches', requireAuth('admin'), (req, res) => {
    const { branch_ids } = req.body;
    db.prepare('DELETE FROM teacher_branches WHERE teacher_id = ?').run(req.params.id);
    if (branch_ids && branch_ids.length > 0) {
        const insertTB = db.prepare('INSERT INTO teacher_branches (teacher_id, branch_id) VALUES (?, ?)');
        for (const bid of branch_ids) insertTB.run(req.params.id, bid);
    }
    res.json({ success: true, message: 'Teacher branches updated' });
});

app.delete('/api/admin/teachers/:id', requireAuth('admin'), (req, res) => {
    db.prepare('DELETE FROM teachers WHERE id = ?').run(req.params.id);
    res.json({ success: true, message: 'Teacher removed' });
});

// Academic promotion
app.post('/api/admin/promote', requireAuth('admin'), (req, res) => {
    const { branch_id, action } = req.body; // action: 'promote_semester', 'promote_year', 'archive_graduated'

    if (action === 'promote_semester') {
        // Increment semester for active students in branch. Max 8 semesters.
        const maxSem = 8;
        const students = db.prepare('SELECT * FROM students WHERE branch_id = ? AND status = ? AND semester < ?').all(branch_id, 'active', maxSem);
        const update = db.prepare('UPDATE students SET semester = semester + 1 WHERE id = ?');
        let promoted = 0;
        for (const s of students) { update.run(s.id); promoted++; }

        // Promote year when semester crosses even boundary (sem 2→3 = year 2, sem 4→5 = year 3, etc.)
        db.prepare('UPDATE students SET year = CAST((semester + 1) / 2 AS INTEGER) WHERE branch_id = ? AND status = ?').run(branch_id, 'active');

        res.json({ success: true, message: `${promoted} students promoted to next semester` });
    } else if (action === 'archive_graduated') {
        // Archive students who completed all semesters
        const result = db.prepare("UPDATE students SET status = 'archived' WHERE branch_id = ? AND semester >= 8 AND status = 'active'").run(branch_id);
        res.json({ success: true, message: `${result.changes} students archived (graduated)` });
    } else {
        res.status(400).json({ error: 'Invalid action' });
    }
});

// All assignments for admin
app.get('/api/admin/assignments', requireAuth('admin'), (req, res) => {
    const assignments = db.prepare(`
    SELECT a.*, s.name as student_name, s.roll_number, s.student_id as sid,
    sub.name as subject_name, sub.code as subject_code,
    b.name as branch_name, b.code as branch_code
    FROM assignments a
    JOIN students s ON a.student_id = s.id
    JOIN subjects sub ON a.subject_id = sub.id
    JOIN branches b ON s.branch_id = b.id
    ORDER BY a.submitted_at DESC
  `).all();
    res.json(assignments);
});

// ===================== SYSTEM ROUTES =====================

app.get('/api/system/about', (req, res) => {
    const totalUsers = db.prepare('SELECT COUNT(*) as count FROM students WHERE status = ?').get('active').count
        + db.prepare('SELECT COUNT(*) as count FROM teachers').get().count
        + db.prepare('SELECT COUNT(*) as count FROM admins').get().count;

    const info = {};
    db.prepare('SELECT * FROM system_info').all().forEach(r => { info[r.key] = r.value; });

    res.json({
        totalUsers,
        portalName: info.portal_name || 'Online Assignment Submission Portal',
        version: info.version || '1.0.0',
        institution: info.institution || 'Academic Institution'
    });
});

// All branches (public for forms)
app.get('/api/branches', (req, res) => {
    const branches = db.prepare('SELECT id, name, code FROM branches ORDER BY name').all();
    res.json(branches);
});

// Serve SPA
app.get('*', (req, res) => {
    res.sendFile(path.join(__dirname, 'public', 'index.html'));
});

app.listen(PORT, () => {
    console.log(`\n🚀 Online Assignment Submission Portal`);
    console.log(`   Running at: http://localhost:${PORT}`);
    console.log(`\n📋 Demo Credentials:`);
    console.log(`   Admin:   username=admin, password=admin123`);
    console.log(`   Student: student_id=<Regd.No>, password=<Admn.No>`);
    console.log(`   Teacher: teacher_id=T001 (OTP shown in console)\n`);
});
