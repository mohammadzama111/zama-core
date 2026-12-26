# Security notes - Zama Core

## Keys
- `SHELL_KEY`, `CORE_KEY`, gate secret: code me nahi. `api/app.js` env me set karta hai (function hai, static serve nahi hota).
- `server.js` me koi default nahi - sab `process.env` se.

## Static exposure
- Vercel repo root ki files static serve karta hai (rewrites se pehle). Isliye root me secrets rakhna mana hai.
- `/shell.enc` public hai by design (server khud fetch karta hai) - uski key private rehni chahiye.

## Rotation (26 Dec 2026)
- SHELL_KEY aur CORE_KEY badle gaye; shell.enc naye key se dobara encrypt hui.
- Gate secret Registry rotate karega (core + hub dono me ek saath).

## Test (har deploy ke baad)
1. `/login` -> 200, `/` bina cookie -> 303.
2. `/r/works` bina login -> 401, sahi token se -> 200.
3. live `/shell.enc` ko naye key se decrypt karke check karo.
