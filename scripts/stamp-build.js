// Build par BUILD-STAMP.txt likhta hai: asli build ka waqt (UTC) + commit sha.
// Vercel function ko build ka waqt env me nahi milta (bundle ki file mtime 2018 nikal aati hai),
// isliye waqt yahan build ke waqt likha jata hai aur function use padhta hai (includeFiles).
// Agar ye chal na paaye to commit ke waqt likhi purani file bachi rehti hai - jhoota waqt kabhi nahi.
const fs = require('fs');
const path = require('path');
try {
  const stamp = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const sha = String(process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 12) || 'unknown';
  const line = 'zama-core ' + stamp + ' ' + sha + '\n';
  fs.writeFileSync(path.join(__dirname, '..', 'BUILD-STAMP.txt'), line);
  console.log('BUILD-STAMP.txt: ' + line.trim());
} catch (e) {
  // build ko fail nahi karte: purani (commit waqt ki) stamp bachi rahegi
  console.error('stamp-build: nahi likh paya: ' + (e && e.message));
}
