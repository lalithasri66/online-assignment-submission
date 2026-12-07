const db = require('better-sqlite3')('./portal.db');

console.log('\n📊 COURSE VERIFICATION REPORT\n' + '='.repeat(100) + '\n');

const branchReport = db.prepare(`
  SELECT 
    b.code as branch_code,
    b.name as branch_name,
    COUNT(*) as total_subjects
  FROM subjects s
  JOIN branches b ON s.branch_id = b.id
  GROUP BY b.code, b.name
  ORDER BY b.code
`).all();

console.log('SUMMARY BY BRANCH:');
console.log('-'.repeat(100));
let grandTotal = 0;
branchReport.forEach(row => {
  console.log(`${row.branch_code.padEnd(15)} ${row.branch_name.padEnd(60)} ${row.total_subjects} courses`);
  grandTotal += row.total_subjects;
});
console.log('-'.repeat(100));
console.log(`TOTAL COURSES IN DATABASE: ${grandTotal}\n`);

// Detailed breakdown by branch, year, semester
console.log('\n' + '='.repeat(100));
console.log('DETAILED BREAKDOWN:\n');

const detailedReport = db.prepare(`
  SELECT 
    b.code as branch_code,
    s.year,
    s.semester,
    COUNT(*) as course_count
  FROM subjects s
  JOIN branches b ON s.branch_id = b.id
  GROUP BY b.code, s.year, s.semester
  ORDER BY b.code, s.year, s.semester
`).all();

let currentBranch = '';
detailedReport.forEach(row => {
  if (row.branch_code !== currentBranch) {
    currentBranch = row.branch_code;
    console.log(`\n🎓 ${currentBranch}:`);
  }
  console.log(`   Year ${row.year}, Semester ${row.semester}: ${row.course_count} courses`);

  // List courses for this combination
  const courses = db.prepare(`
    SELECT code, name FROM subjects 
    WHERE branch_id = (SELECT id FROM branches WHERE code = ?)
    AND year = ? AND semester = ?
    ORDER BY code
  `).all(currentBranch, row.year, row.semester);

  courses.forEach(course => {
    console.log(`      • ${course.code} - ${course.name}`);
  });
});

console.log('\n' + '='.repeat(100) + '\n');

// Verification against expected counts
const EXPECTED = {
  'ASE': 44,
  'CIV': 41,
  'CSE': 39,
  'CSE-AIML': 37,
  'EEE': 32,
  'ECE': 31,
  'IT': 37,
  'ME': 37
};

console.log('✅ VERIFICATION SUMMARY:\n');
let allMatch = true;
for (const [code, expected] of Object.entries(EXPECTED)) {
  const result = db.prepare(
    'SELECT COUNT(*) as count FROM subjects WHERE branch_id = (SELECT id FROM branches WHERE code = ?)'
  ).get(code);
  const actual = result.count;
  const status = actual >= expected ? '✅' : '⚠️';
  console.log(`${status} ${code}: ${actual} courses (expected: ~${expected})`);
  if (actual < expected) allMatch = false;
}

if (allMatch) {
  console.log('\n✅ All courses have been successfully added to the database!');
} else {
  console.log('\n⚠️  Some courses may be missing. Please verify.');
}

console.log('\n' + '='.repeat(100) + '\n');

db.close();
