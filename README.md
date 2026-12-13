# Závěrečný projekt kurzu ENGETO Web Developer (Full-stack)

## SOUSTO — správa menu bistra

Ahoj Davide, dle zadání pro závěrečný projekt kurzu ENGETO Web Developer (Full-stack) jsem vytvořil web a webovou aplikaci pro fiktivní bistro SOUSTO: veřejná část zobrazuje jídelní lístek podle kategorií a administrátor po přihlášení spravuje jídla - odkaz na administraci je v patičce. Pojal jsem to nakonec trochu zeširoka a pohrál si i s brandingem a design systemem. Doufám že jsem moc neutekl od zadání a hlavně splnil jeho povinné části. 

Při tvorbě projektu jsem využíval také AI nástroje. Pracoval jsem s nimi postupně při návrhu, tvorbě jednotlivých částí, hledání chyb a následném zjednodušování kódu. Snažil jsem se přitom jednotlivým postupům rozumět a nepřebírat automaticky všechno, co mi AI nabídla. Musím ale přiznat, že některé její návrhy a opravy mého kódu byly jednoduše lepší než moje původní řešení, a proto jsem je nakonec rád přijal. Zároveň jsem se snažil využít i zkušenosti, které jsem získal v práci na dalších vlastních projektech.

Níže stručná projektová dokumentace.

## Funkce
- úvodní stránka s kategoriemi jídel
- stránka kategorie se všemi jejími jídly (název, popis, cena)
- přihlášení administrátora (bez registrace) - username a heslo dle zadání
- administrace: výpis všech jídel, přidání, úprava a smazání jídla
- chybové stránky 400 / 404 / 500
- responzivní design pro mobil i desktop

## Technologie
- Node.js, Express, EJS
- PostgreSQL (knihovna `pg`)
- express-session, bcrypt, dotenv
- HTML, CSS, JavaScript

## Struktura projektu
```text
index.js          Express server: middleware, routy, ošetření chyb
db.js             připojení k databázi PostgreSQL
helpers.js        pomocné funkce (formátování ceny, validace formuláře)
database.sql      tabulky a ukázková data ze zadání
views/            EJS šablony stránek
views/partials/   společné části stránek (hlavička, patička, …)
public/css/       styly: style.css, hero.css, fonts.css
public/js/        script.js
public/assets/    logo, grafika, fotografie, video a fonty
.env.example      vzor konfigurace
```

## Požadavky
- Node.js (vyzkoušeno na verzi 24)
- PostgreSQL (vyzkoušeno na verzi 18)

## Instalace a spuštění

### 1. Instalace závislostí
```
npm install
```

### 2. Databáze
Vytvoř databázi `menuapp` a nahraj do ní `database.sql` (3 tabulky a ukázková data ze zadání). Buď ručně v pgAdminu nebo ve Windows PowerShellu:

```powershell
$env:PGCLIENTENCODING = "UTF8"
& "C:\Program Files\PostgreSQL\18\bin\createdb.exe" -U postgres -E UTF8 -T template0 menuapp
& "C:\Program Files\PostgreSQL\18\bin\psql.exe" -U postgres -d menuapp -f database.sql
```

- Cestu k `createdb.exe` a `psql.exe` uprav podle své instalace PostgreSQL.
- `PGCLIENTENCODING = "UTF8"` je potřeba, kvůli čštině.
- Skript spouštěj jen do nové, prázdné databáze.

### 3. Konfigurace `.env`
Zkopíruj `.env.example` a udělej z kopie `.env` a doplň hodnoty:

| Proměnná | Význam |
|---|---|
| `PORT` | adresa portu na localhostu, obvykle `3000` |
| `PGHOST` | adresa databázového serveru, obvykle `localhost` |
| `PGPORT` | port PostgreSQL, obvykle `5432` |
| `PGUSER` | uživatel databáze, např. `postgres` |
| `PGPASSWORD` | heslo k databázi |
| `PGDATABASE` | název databáze: `menuapp` |
| `SESSION_SECRET` | dlouhý náhodný řetězec pro podpis session |

Náhodný `SESSION_SECRET` vygeneruješ příkazem:
```
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

Volitelně lze nastavit i `PORT` (výchozí je 3000). Soubor `.env` obsahuje hesla, proto je v `.gitignore` a do repozitáře se nenahrává.

### 4. Spuštění
```
npm start
```

Aplikace běží na http://localhost:3000. Při vývoji můžeš použít `npm run dev`, který server po každé změně souboru restartuje.

## Administrace
Do administrace se dostaneš přes odkaz **Administrace** v patičce nebo na adrese http://localhost:3000/login.

Přihlašovací údaje ze zadání:
- e-mail: `admin@restaurace.cz`
- heslo: `tajneheslo123`

## Routy
| Metoda a URL | Účel |
|---|---|
| GET `/` | úvodní stránka s kategoriemi |
| GET `/menu/:id` | jídla vybrané kategorie |
| GET, POST `/login` | přihlašovací formulář a přihlášení |
| POST `/logout` | odhlášení |
| GET `/admin` | výpis všech jídel |
| GET, POST `/admin/items/new` | přidání jídla |
| GET, POST `/admin/items/:id/edit` | úprava jídla |
| POST `/admin/items/:id/delete` | smazání jídla |

Všechny stránky pod `/admin` jsou dostupné jen přihlášenému administrátorovi.

## Bezpečnost
- SQL dotazy jsou parametrizované (`$1`, `$2`, …).
- Heslo se ověřuje pomocí `bcrypt` proti hashi v databázi.
- Přihlášení drží `express-session`, data se mění jen přes POST formuláře.
- Přístupové údaje jsou v `.env`, ne ve zdrojovém kódu.
