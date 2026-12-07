const bcrypt = require('bcryptjs');

const BRANCHES = [
    { name: 'Aerospace Engineering', code: 'ASE' },
    { name: 'Civil Engineering', code: 'CIV' },
    { name: 'Computer Science & Engineering', code: 'CSE' },
    { name: 'Computer Science & Engineering (Artificial Intelligence & Machine Learning)', code: 'CSE-AIML' },
    { name: 'Electrical & Electronics Engineering', code: 'EEE' },
    { name: 'Electronics & Communication Engineering', code: 'ECE' },
    { name: 'Information Technology', code: 'IT' },
    { name: 'Mechanical Engineering', code: 'ME' }
];

const DATA = {};
for (const { code } of BRANCHES) {
    DATA[code] = {};
    for (let year = 1; year <= 4; year++) {
        const studentId = `DEMO-${code}-Y${year}`;
        DATA[code][year] = {
            A: [[studentId, 'demo123', `Demo Student ${code} Year ${year}`]]
        };
    }
}

function seedAllData(db) {
    console.log('🌱 Starting demo data seeding...');

    const insertBranch = db.prepare('INSERT OR IGNORE INTO branches (name, code) VALUES (?, ?)');
    const branchIds = {};
    for (const branch of BRANCHES) {
        insertBranch.run(branch.name, branch.code);
        const row = db.prepare('SELECT id FROM branches WHERE code = ?').get(branch.code);
        branchIds[branch.code] = row.id;
    }
    console.log(`  ✅ ${BRANCHES.length} branches inserted`);

    const insertStudent = db.prepare(
        'INSERT OR IGNORE INTO students (student_id, name, password, roll_number, branch_id, semester, year, section) VALUES (?, ?, ?, ?, ?, ?, ?, ?)'
    );
    const insertMany = db.transaction(() => {
        for (const [branchCode, years] of Object.entries(DATA)) {
            const branchId = branchIds[branchCode];
            for (const [yearString, sections] of Object.entries(years)) {
                const year = parseInt(yearString, 10);
                const semester = (year - 1) * 2 + 1;
                for (const [section, students] of Object.entries(sections)) {
                    for (const [studentId, password, name] of students) {
                        const hashedPassword = bcrypt.hashSync(password, 10);
                        insertStudent.run(
                            studentId,
                            name,
                            hashedPassword,
                            studentId,
                            branchId,
                            semester,
                            year,
                            section
                        );
                    }
                }
            }
        }
    });

    insertMany();
    console.log(`  ✅ ${BRANCHES.length * 4} synthetic demo students inserted`);
}

module.exports = { seedAllData, BRANCHES, DATA };
