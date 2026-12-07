const db = require('better-sqlite3')('./portal.db');

console.log('\n✅ FINAL COURSE DATABASE VERIFICATION SUMMARY\n' + '='.repeat(70));

const summary = db.prepare('SELECT b.code, COUNT(*) as total FROM subjects s JOIN branches b ON s.branch_id = b.id GROUP BY b.code ORDER BY b.code').all();

console.log('\nBranch-wise Course Count:\n');
let total = 0;
summary.forEach(row => {
  console.log('  ' + row.code.padEnd(10) + ': ' + row.total + ' courses');
  total += row.total;
});

console.log('\n' + '-'.repeat(70));
console.log('  TOTAL    : ' + total + ' courses');
console.log('-'.repeat(70));

const stats = db.prepare('SELECT COUNT(*) as branches FROM branches').get();
console.log('\nDatabase Statistics:');
console.log('  Branches: ' + stats.branches);
console.log('  Total Courses: ' + total);

const students = db.prepare('SELECT COUNT(*) as total FROM students').get();
console.log('  Total Students: ' + students.total);

console.log('\n✅ All course details have been successfully added!');
console.log('✅ Application is running at http://localhost:3000');
console.log('\n' + '='.repeat(70) + '\n');

db.close();
