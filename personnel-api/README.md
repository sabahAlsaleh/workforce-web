# Personnel API

Planerat personal-API för Workforce Cloud med Python, FastAPI och PostgreSQL. Ingen API-funktionalitet är implementerad. Pythonfilerna är tomma och avsedda för egna övningar.

## Filer

- main.py: Här ska FastAPI-applikationen och dess endpoints senare finnas.
- database.py: Här ska anslutning till PostgreSQL och databasanrop senare finnas.
- models.py: Här ska datamodeller för inkommande och utgående personaluppgifter senare beskrivas. Ett ORM behövs inte för den planerade enkla strukturen.
- requirements.txt: FastAPI för API-ramverket, Uvicorn för servern och psycopg[binary] för PostgreSQL-åtkomst. Inga paket har installerats i detta steg.
- README.md: Beskriver filerna och det förväntade kontraktet.

## Förväntade CRUD-endpoints

Dessa endpoints är inte implementerade ännu. De följer frontendens befintliga kontrakt.

| Metod | Sökväg | Förväntat svar |
| --- | --- | --- |
| GET | /employees | 200 med en JSON-array, inklusive inaktiva. Tom lista är []. |
| POST | /employees | 201 med skapad medarbetare. |
| PUT | /employees/{id} | 200 med uppdaterad medarbetare. |
| DELETE | /employees/{id} | 204 utan svarskropp. |

POST och PUT tar emot firstName, lastName, email, phone som strängar samt active som boolean. Telefon får vara en tom sträng. Svar innehåller samma fält samt ett servergenererat id som sträng. PUT ersätter hela resursen; inaktivering använder active=false. Tid-API refererar till detta id genom employeeId.

Planerade felstatusar: 400/422 för ogiltiga uppgifter, 404 för saknad post och 409 för konflikt eller spärrad radering. Backend behöver senare upprätthålla raderingsregler för personal med tidrapporter.

Fullständigt kontrakt finns i [frontendens README](../frontend/README.md).

## Första övningen

Börja i main.py: importera FastAPI och skapa ett applikationsobjekt med namnet app. Målet är först att kunna starta applikationen med Uvicorn och öppna FastAPI:s dokumentationssida på /docs. Vänta med CRUD, modeller och databasanslutning tills detta fungerar.
