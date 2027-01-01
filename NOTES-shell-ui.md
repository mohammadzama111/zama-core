# Shell UI: plan (aur ek warning jo sab ko pata honi chahiye)

## Warning: SHELL_KEY ko mat chhedo

`shell.enc` AES-256-GCM se bandha hua hai aur uski key Vercel par `SHELL_KEY` naam se hai.
Wo env **type = "sensitive"** hai: Vercel use dobara kabhi nahi dikhata — na API me, na dashboard me.
Kisi ke paas uski copy nahi hai (vault me bhi nahi).

Iska matlab:

- Jo `shell.enc` aaj chal raha hai, wo sirf usi ek key se khulta hai. Key badalne ya hataane par
  wo file hamesha ke liye band ho jayegi — shell ka source kahin aur nahi hai (git me sirf shell.enc hai).
- Is liye jab tak naya UI verify na ho jaye, `SHELL_KEY` na badlo, na rotate karo, na delete karo.
- Naya key banate waqt tarteeb: pehle vault me daalo, phir Vercel par set karo, phir shell.enc banao.

## Aaj ka jugaad (commit 73a04a3)

Works page par ek chhoti patti inject hoti hai jo `/api/works` se runtime list laati hai. Jo kaam
DOM me pehle se hain unko chhua nahi jaata; sirf wo kaam dikhate hain jo baked list me hain hi nahi.
Fetch fail ho to kuch nahi dikhta. Isse "naya work add = shell rebuild" wali takleef khatam ho jaati hai,
par ye asli hal nahi hai — shell phir bhi ek band bundle hai.

## Asli hal: shell.enc hata kar normal source UI

Lakshya: `ui/` folder core repo me — plain HTML/CSS/JS, koi framework nahi, koi encryption nahi.
`server.js` ek env flag (`UI_V2=1`) par naya UI serve kare; purana shell.enc tab tak fallback rahe.

### Screens (core ke API routes se, jo abhi shell ko serve karte hain)

1. Launcher (home tiles, search, status)
2. Works (cards, check waqt, naya kaam)
3. Store (apps, APK feed, sha check)
4. Tools (1,022 tools ki list + search)
5. Automations (list + run + history)
6. Settings (server-side settings)
7. Master (gated page)
8. Library (books)
9. Ask / chat
10. Repos page

### Tarteeb aur andaza

| Phase | Kaam | Din |
|---|---|---|
| 0 | Inventory: live app ke har screen ka DOM + kaun sa endpoint chalta hai, likh lo | 0.5 |
| 1 | Scaffold: `ui/` + router + shared header + server flag (purana chalta rahe) | 1 |
| 2 | Screens: Launcher, Works, Store, Tools (sabse zyada use hone wale) | 2 |
| 3 | Baaki screens: Automations, Settings, Master, Library, Ask, Repos | 1.5 |
| 4 | i18n (20 bhasha) + RTL | 1 |
| 5 | Parity check (purana vs naya side by side), flag on, ek hafta dono, phir shell.enc delete | 0.5 |

Kul: **~6 working days**, har screen alag commit — beech me bhi deploy ho sakta hai.

### Risk

- Shell me kuch behaviour hai jo API map me nahi dikhta: long-press, haptics, pull-refresh,
  offline banner, skeleton, confirm sheet. Inventory (phase 0) me ye sab likhna zaroori hai, warna naya UI
  "chalta hai par kam" lagega.
- 20 bhasha ke tarjume shell.enc ke andar hain — wo padhe nahi ja sakte. Naye UI me tarjume dobara
  likhne pad sakte hain (ya Hindi/English se shuru, baaki baad me).
- APK ka WebView isi shell ko kholta hai. Naya UI APK me test karna zaroori hai, sirf browser me nahi.
- Ek hafte dono UI rakhne ka matlab hai do jagah maintenance.

### Pehla kadam

Phase 0 ka inventory: owner ke login se live core kholo, har screen ka DOM + network calls capture karo,
aur ek `UI-INVENTORY.md` likho. Uske baad phase 1. Ye kaam deploy ke bina ho sakta hai.
