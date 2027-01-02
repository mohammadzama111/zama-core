# Zama Core

Mohd ka private dashboard: login ke peeche saare kaam ek jagah — sites, apps, games, tools, projects,
plus `/tools` (registry se juda connection dashboard) aur `/repos` (GitHub ke saare repo, private bhi).

## Kaise chalayein

- Live: https://zama-core.vercel.app — password wahi jo Zama Work Hub ka hai.
- Code: `server.js` (saare route), `api/app.js` (Vercel function jo server.js ko chalata hai),
  `tools-page.js` aur `repos-page.js` (page inject hote hain), `repo-notes.json` (repo ke note),
  `works-extra.json` (shell ke works me jodne wale extra kaam - `lib/master.json` ko chhua nahi jata).
- Naya route add karo to `vercel.json` ke `rewrites` me `/api/<naam> -> /api/app` line bhi daalo,
  warna wo path 404 dega. Hobby plan par functions 12 se zyada nahi ho sakte.
- Secrets sirf Vercel env se aate hain (CORE_GATE_SECRET, CORE_KEY, SHELL_KEY, DATABASE_URL...);
  repo me koi key nahi.
