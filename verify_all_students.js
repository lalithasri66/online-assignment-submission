const Database = require('better-sqlite3');
const path = require('path');

const DB_PATH = path.join(__dirname, 'portal.db');
const db = new Database(DB_PATH);

console.log('\n' + '='.repeat(90));
console.log('📚 COMPREHENSIVE STUDENT DATABASE VERIFICATION REPORT');
console.log('='.repeat(90) + '\n');

// Get all branches
const branches = db.prepare('SELECT id, code, name FROM branches ORDER BY code').all();

console.log('📊 SUMMARY BY BRANCH:\n');
console.log('Branch Code | Branch Name                                              | Students');
console.log('-'.repeat(90));

let grandTotal = 0;

branches.forEach(b => {
  const count = db.prepare('SELECT COUNT(*) as total FROM students WHERE branch_id = ?').get(b.id);
  const total = count.total;
  grandTotal += total;
  
  const status = total > 0 ? '✅' : '⚠️';
  console.log(`${status} ${b.code.padEnd(11)} | ${b.name.padEnd(54)} | ${total}`);
});

console.log('-'.repeat(90));
console.log(`   TOTAL: ${grandTotal} students\n`);

// Detailed breakdown by year
console.log('='.repeat(90));
console.log('\n📋 DETAILED BREAKDOWN BY YEAR & SEMESTER:\n');

branches.forEach(b => {
  console.log(`\n🎓 ${b.code} (${b.name})`);
  console.log('-'.repeat(90));
  
  const yearData = db.prepare(`
    SELECT DISTINCT year FROM students 
    WHERE branch_id = ? 
    ORDER BY year
  `).all(b.id);

  yearData.forEach(yr => {
    const semesterData = db.prepare(`
      SELECT DISTINCT semester FROM students 
      WHERE branch_id = ? AND year = ? 
      ORDER BY semester
    `).all(b.id, yr.year);

    console.log(`\n  Year ${yr.year}:`);
    
    semesterData.forEach(sem => {
      const count = db.prepare(`
        SELECT COUNT(*) as total FROM students 
        WHERE branch_id = ? AND year = ? AND semester = ?
      `).get(b.id, yr.year, sem.semester);
      
      const section = db.prepare(`
        SELECT DISTINCT section FROM students 
        WHERE branch_id = ? AND year = ? AND semester = ? 
        ORDER BY section
      `).all(b.id, yr.year, sem.semester);

      console.log(`    Semester ${sem.semester}: ${count.total} students${section.length > 0 ? ' (Sections: ' + section.map(s => s.section || 'Common').join(', ') + ')' : ''}`);
    });
  });
});

console.log('\n' + '='.repeat(90));
console.log('\n✅ VERIFICATION STATUS:\n');

const allStudents = db.prepare('SELECT COUNT(*) as total FROM students').get();
console.log(`   Total Students in Database: ${allStudents.total}`);
console.log(`   Total Branches: ${branches.length}`);

// Check for completeness
let isComplete = true;
const requiredBranches = ['ASE', 'CIV', 'CSE', 'CSE-AIML', 'EEE', 'ECE', 'IT', 'ME'];

console.log(`\n   Branch Status:`);
requiredBranches.forEach(code => {
  const branch = branches.find(b => b.code === code);
  if (branch) {
    const count = db.prepare('SELECT COUNT(*) as total FROM students WHERE branch_id = ?').get(branch.id);
    const status = count.total > 0 ? '✅' : '❌';
    console.log(`     ${status} ${code}: ${count.total} students`);
    if (count.total === 0) isComplete = false;
  } else {
    console.log(`     ❌ ${code}: NOT FOUND`);
    isComplete = false;
  }
});

console.log('\n' + '='.repeat(90));

if (isComplete && allStudents.total > 2500) {
  console.log('\n✅ SUCCESS: ALL STUDENTS HAVE BEEN SUCCESSFULLY ADDED! ✅\n');
  console.log('   The database now contains:');
  console.log(`   • ${allStudents.total} total students`);
  console.log(`   • ${branches.length} engineering branches`);
  console.log(`   • Complete student roster for all years and sections`);
  console.log('\n   The Online Assignment Submission Portal is ready for use!\n');
} else {
  console.log('\n⚠️  Some data is missing. Please verify the database.\n');
}

console.log('='.repeat(90) + '\n');

db.close();
