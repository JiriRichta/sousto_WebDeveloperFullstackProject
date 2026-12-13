# SOUSTO — správa menu bistra

Závěrečný projekt kurzu ENGETO Full-stack Web Developer. Fiktivní urban bistro z Českých Budějovic: veřejná prezentace jídelního lístku a administrace jídel chráněná přihlášením. Neveřejný školní projekt, určený jen k lokálnímu hodnocení lektorem.

## Co aplikace umí
- **Homepage** — kategorie jídel načtené z databáze, každá vede na svou stránku.
- **Stránka kategorie** (`/menu/:id`) — všechna jídla kategorie: název, popis a cena v Kč.
- **Přihlášení administrátora** (`/login`) — bez registrace.
- **Administrace** (`/admin`) — výpis všech jídel, přidání, úprava a smazání jídla.

## Technologie
Node.js, Express, EJS, PostgreSQL (`pg`), express-session, bcrypt, dotenv, HTML, CSS a vanilla JavaScript. Žádný frontendový framework ani ORM.

## Spuštění od nuly
Potřebuješ Node.js (vyzkoušeno na verzi 24) a PostgreSQL (vyzkoušeno na verzi 18).

1. **Závislosti**
   ```
   npm install
   ```
2. **Databáze `menuapp`** (PowerShell; cestu k `psql` uprav podle své instalace PostgreSQL)
   ```powershell
   $env:PGCLIENTENCODING = "UTF8"
   & "C:\Program Files\PostgreSQL\18\bin\createdb.exe" -U postgres -E UTF8 -T template0 menuapp
   & "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d menuapp -f database.sql
   ```
   `PGCLIENTENCODING` je nutný, jinak se česká diakritika ze `database.sql` uloží poškozeně. Skript `database.sql` je přesně podle zadání (3 tabulky a ukázková data). Spouštěj ho jen do nové, prázdné databáze.
3. **Konfigurace** — zkopíruj `.env.example` jako `.env` a doplň heslo k databázi a `SESSION_SECRET`. Náhodný secret vygeneruješ příkazem:
   ```
   node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
   ```
4. **Start**
   ```
   npm start
   ```
   Aplikace běží na http://localhost:3000. Při vývoji použij `npm run dev` (restart po změně souboru).

**Školní účet pro lokální hodnocení** (ze zadání): `admin@restaurace.cz` / `tajneheslo123`. Je to známý ukázkový údaj. Při jakémkoli veřejném nasazení by se musel změnit spolu se `SESSION_SECRET` a přístupy k DB.

## Struktura
```text
index.js          Express aplikace: middleware, routy, error middleware
db.js             připojení k PostgreSQL (pg.Pool, údaje z .env)
helpers.js        formátování ceny, skloňování, kontrola ID a validace formuláře
database.sql      tabulky a ukázková data ze zadání (beze změny)
views/            EJS šablony (index, category, login, admin, item-form, error)
views/partials/   sdílené části: head, header, footer, admin-bar, ikony
public/css/       fonts.css, style.css (celý web + admin), hero.css (úvodní video)
public/js/        script.js (mobilní menu, video, náhled kategorií, potvrzení smazání)
public/assets/    logo, kresby, fotografie, video a lokální fonty (licence OFL v assets/fonts)
docs/             zadání, specifikace, design a záznam testování
```

## Routy
| Metoda a URL | Účel |
|---|---|
| GET `/` | homepage s kategoriemi |
| GET `/menu/:id` | jídla vybrané kategorie |
| GET, POST `/login` | přihlašovací formulář / ověření hesla (bcrypt) |
| POST `/logout` | odhlášení (zrušení session) |
| GET `/admin` | výpis všech jídel (jen přihlášený admin) |
| GET, POST `/admin/items/new` | formulář a uložení nového jídla |
| GET, POST `/admin/items/:id/edit` | předvyplněný formulář a uložení změn |
| POST `/admin/items/:id/delete` | smazání jídla |

Všechny routy pod `/admin` (GET i POST) chrání middleware `requireAdmin`. Data se nikdy nemění přes GET.

## Bezpečnost a chyby
- SQL dotazy jsou parametrizované (`$1`, `$2`, …), uživatelský vstup se nikdy nevkládá přímo do SQL.
- Hesla se ověřují `bcrypt.compare` proti hashi z databáze. Chybné přihlášení dostane obecnou hlášku, která neprozradí, jestli nesedí e-mail, nebo heslo.
- Po přihlášení se vytvoří nová session (`regenerate`), při odhlášení se zruší (`destroy`). Cookie má `httpOnly` a `sameSite: 'lax'`.
- Server kontroluje formulář jídla: název 1–150 znaků, cena 0–999 999,99 (čárka i tečka, nejvýše 2 desetinná místa), kategorie musí v DB existovat. Při chybě se vstup zachová.
- Centrální error middleware vrací přehlednou stránku 400 / 404 / 500 bez technických detailů. Detail chyby se vypisuje jen do konzole serveru.
- `.env` je v `.gitignore`, do repozitáře patří jen `.env.example`.

**Vědomá omezení (lokální školní projekt):** session se ukládá do výchozího MemoryStore (po restartu serveru je potřeba se přihlásit znovu; pro produkci nevhodné) a formuláře nemají CSRF token (riziko zmírňuje cookie `sameSite: 'lax'`). Před veřejným nasazením by se obojí muselo doplnit. Nasazení ale součástí projektu není.

## Odchylky od kurzu (a proč)
| Odchylka | Důvod |
|---|---|
| Editace jídla (UPDATE) | výslovně ji vyžaduje zadání, v kurzu nebyla |
| `public/assets/…` místo `public/img/` | víc typů assetů (video, fonty, kresby), přehlednější organizace |
| Odhlášení a smazání přes POST formulář | data se nesmí měnit přes GET odkaz |
| `regenerate()` session po přihlášení | ochrana proti převzetí session (session fixation) |
| Tři CSS soubory | převzato ze schváleného designu, hero a fonty jsou oddělené |
| `script.js` v `<head>` | hned nastaví třídu `.js`, takže bez JavaScriptu zůstane mobilní navigace viditelná |
| `node --watch` místo nodemonu | vestavěné v Node.js, žádná závislost navíc |

## Testování
Ruční akceptační test podle `docs/PROJECT_SPEC.md` a vizuální UAT autora. Výsledky jsou v [`docs/TESTOVANI.md`](docs/TESTOVANI.md).
