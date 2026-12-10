# Personal & tid

En liten frontend för en organisation, byggd med React, TypeScript, Vite, React Router och Bootstrap. Gränssnittet är på svenska. Ingen inloggning, kontohantering eller rollhantering ingår. Ingen exempeldata eller lagring i webbläsaren används.

**API:erna är inte implementerade ännu. Frontend ensam uppfyller inte VG-kraven.**

## Kör lokalt

Använd Node.js 24 och npm.

1. Kör `npm ci`.
2. Kopiera `.env.example` till `.env.local` och fyll i de två publika basadresserna när API:erna finns. Lämna värdena tomma tills dess.
3. Kör `npm run dev`.

Vite läser `VITE_PERSONNEL_API_URL` och `VITE_TIME_API_URL` vid start/bygge. Starta om eller bygg om efter ändringar. Värdena blir publika i JavaScript och får aldrig innehålla hemligheter. Basadressen kan innehålla ett prefix som /api/v1; service-modulerna lägger till resursnamnen.

Utan konfigurerat API visas ett meddelande och beroende åtgärder spärras. Ett anslutningsfel visas som fel; en lyckad hämtning av [] visas som en tom lista. Sparning och radering använder alltid HTTP. Bekräftelse visas först efter ett lyckat API-svar. Om efterföljande listuppdatering misslyckas visas både bekräftelsen på ändringen och hämtningsfelet.

## Funktioner

- Personal: lista, sök på namn, skapa, redigera, inaktivera och ta bort med bekräftelse. Förnamn, efternamn och giltig e-post krävs; telefon är valfri.
- Tidrapporter: välj personal från personal-API, ange datum, start, slut, rast och beskrivning. Rasten börjar på 60 minuter. Redigera, radera, filtrera på medarbetare och månad och summera urvalet. Tom månad betyder alla månader.
- Arbetstid räknas i heltalsminuter. Slut måste vara senare än start samma dag. Rast måste vara ett icke-negativt heltal och kortare än passet. Tom eller blank beskrivning avvisas.
- Inaktiv personal finns kvar i urval för historik och rättelser. Backend avgör vilka nya rapporter som får registreras.
- Om personal-API inte kan nås kan befintliga rapporter fortfarande visas, filtreras med personal-ID och raderas via tid-API. Skapa och redigera kräver personalhämtning.

## Föreslaget API-kontrakt

Detta är ett förslag som måste godkännas och implementeras i båda backends. JSON använder camelCase. ID är opaka strängar (även när databasen använder heltal). Listor är fullständiga JSON-arrayer utan paginering i denna lilla version. Frontend filtrerar lokalt. Alla lyckade svar utom DELETE har Content-Type: application/json.

| API | Metod och sökväg | Svar |
| --- | --- | --- |
| Personal | GET /employees | 200, Employee[] inklusive inaktiva |
| Personal | POST /employees | 201, skapad Employee |
| Personal | PUT /employees/{id} | 200, uppdaterad Employee |
| Personal | DELETE /employees/{id} | 204 utan kropp |
| Tid | GET /time-entries | 200, TimeEntry[] |
| Tid | POST /time-entries | 201, skapad TimeEntry |
| Tid | PUT /time-entries/{id} | 200, uppdaterad TimeEntry |
| Tid | DELETE /time-entries/{id} | 204 utan kropp |

Employee har följande fält och typer:

| Fält | Typ | Regel |
| --- | --- | --- |
| id | string | Skapas av servern, endast i svar |
| firstName, lastName | string | Trimmade, obligatoriska |
| email | string | Giltig e-post, obligatorisk |
| phone | string | Valfri, tom sträng tillåten |
| active | boolean | Aktiv status |

TimeEntry har följande fält och typer:

| Fält | Typ | Regel |
| --- | --- | --- |
| id | string | Skapas av servern, endast i svar |
| employeeId | string | Referens till personal-API |
| workDate | string | Giltigt kalenderdatum YYYY-MM-DD |
| startTime, endTime | string | Lokal klocktid HH:mm, samma dag |
| breakMinutes | number | Heltal >= 0 och mindre än passets minuter |
| description | string | Trimmad, obligatorisk |

POST och PUT skickar samtliga fält utom id. PUT ersätter hela resursen. Inaktivering är PUT med active=false. Ingen klientberäknad duration sparas; backend räknar och validerar själv. Datum är lokal arbetsdag utan tidszonskonvertering.

Fel: 400/422 för ogiltiga fält, 404 för saknad post, 409 för konflikt eller spärrad radering, 500 vid serverfel. Föreslagen felkropp är { "message": "Beskrivning", "errors": { "fieldName": "Orsak" } }. Frontend visar svenska meddelanden utifrån HTTP-status och litar inte på servertext som HTML. Backendvalidering är alltid auktoritativ.

Python-API måste definiera och upprätthålla raderingsregler, till exempel 409 när rapporter finns. Eftersom databaserna är separata måste API:erna samordna referenskontroll och hantera samtidighet; frontend kan inte garantera referensintegritet. Go-API behöver verifiera employeeId och personalstatus mot personal-API. API:erna behöver CORS för frontendens origin och stöd för GET, POST, PUT, DELETE, OPTIONS och Content-Type. Inga API-nycklar ska läggas i frontend.

## Struktur och verifiering

Sidor och formulär ligger i src/pages, navigation i src/components/AppLayout.tsx, typer i src/types och separata HTTP-tjänster i src/services. src/utils/timeCalculations.ts innehåller rena funktioner för arbetstid.

- `npm test`: Node:s inbyggda testkörare, utan extra testberoenden. Täcker rast, timgränser, minutprecision, midnatt, omvända och lika tider, ogiltiga tider, negativa/decimala raster och summerad tidsformatering.
- `npm run lint`: Oxlint.
- `npm run build`: TypeScript-kontroll och produktionsbygge i dist.
- `npm run preview`: lokal kontroll av produktionsbygget.

Vid driftsättning måste webbservern skicka index.html för frontendvägarna /personal och /tidrapporter så att direktlänkar fungerar. API-rutter ska gå till respektive backend. HTTP-anrop har 15 sekunders timeout. Ett timeoutfel vid skrivning kan innebära att servern ändå hann spara; läs in listan igen innan du försöker spara på nytt.

## Kvar för det kompletta VG-projektet

1. Personal-API i Python med PostgreSQL och tidrapporterings-API i Go med MySQL, CRUD, servervalidering och tester. .NET är endast ett alternativ efter uttryckligt lärargodkännande.
2. CI som bygger kod, kör enhetstester, bygger containerbilder och pushar till ett containerregister.
3. Driftsättning i eget Kubernetes-kluster, controller/ingress och DNS-subdomäner. Manuell workflow för deployment och uppdatering.
4. Databasbackuper till S3-kompatibel lagring samt verifierad återställning.
5. Privata Git-repon med läraren inbjuden.
6. Cirka tre sidor arkitekturdokumentation för hela systemet, inklusive API-samspel, databaser, drift och backup.

Frontend är förberedd för att konsumera båda API:erna. End-to-end-verifiering mot riktiga backends återstår när de finns. Denna README är en teknisk startpunkt, inte den färdiga arkitekturrapporten.
