// Build par do stamp likhta hai:
//   BUILD-STAMP.txt  - site ka build: waqt (UTC) + commit sha. /version.txt isi se aata hai.
//   APK-STAMP.json   - APK ka sach: repo me rakhi zamacore-latest.apk ka sha256, size, version.
// Kyun: /app/ page pehle env vars ya hardcoded default se version/sha leta tha, is liye APK badalne par
// page purana sha dikha sakta tha. Ab build khud file ko hash karta hai - jo bytes site par ja rahe hain
// wahi sha page par aata hai.
// Agar ye chal na paaye to commit ke waqt likhi purani file bachi rehti hai - jhoota waqt/sha kabhi nahi.
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
try {
  const stamp = new Date().toISOString().replace(/\.\d+Z$/, 'Z');
  const sha = String(process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 12) || 'unknown';
  const line = 'zama-core ' + stamp + ' ' + sha + '\n';
  fs.writeFileSync(path.join(__dirname, '..', 'BUILD-STAMP.txt'), line);
  console.log('BUILD-STAMP.txt: ' + line.trim());
} catch (e) {
  console.error('stamp-build: BUILD-STAMP.txt nahi likh paya: ' + (e && e.message));
}

try {
  const apkPath = path.join(__dirname, '..', 'zamacore-latest.apk');
  const buf = fs.readFileSync(apkPath);
  const doc = {
    version: String(process.env.CORE_APK_VERSION || '1.0.0'),
    url: '/apk/zamacore-latest.apk',
    sizeBytes: buf.length,
    sha256: crypto.createHash('sha256').update(buf).digest('hex'),
    builtAt: new Date().toISOString().replace(/\.\d+Z$/, 'Z'),
    commit: String(process.env.VERCEL_GIT_COMMIT_SHA || '').slice(0, 12) || 'unknown'
  };
  fs.writeFileSync(path.join(__dirname, '..', 'APK-STAMP.json'), JSON.stringify(doc, null, 2) + '\n');
  console.log('APK-STAMP.json: ' + doc.sha256 + ' ' + doc.sizeBytes + ' bytes');
} catch (e) {
  console.error('stamp-build: APK-STAMP.json nahi likh paya: ' + (e && e.message));
}
