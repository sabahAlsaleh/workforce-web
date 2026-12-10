# Time API

Grunden för Workforce Clouds tidrapporterings-API. Servern använder Go och `net/http`. MySQL-anslutningen läggs till senare.

| Fil | Användning |
| --- | --- |
| `main.go` | Startar HTTP-servern med en tom router. |
| `database.go` | Plats för MySQL-anslutningen. |
| `models.go` | Plats för tidrapportens Go-strukturer. |
| `go.mod` | Anger modulens namn och Go-version. |

## Kör lokalt

Kör från projektroten med Go 1.22 eller senare.

```powershell
cd time-api
go run .
```

Servern lyssnar på `http://127.0.0.1:8080`. Eftersom routern är tom får alla sökvägar svaret `404 Not Found`. Stoppa servern med `Ctrl+C`.

## Förväntat API-kontrakt

Frontend lägger sökvägarna till basadressen i `VITE_TIME_API_URL`. Följande rutter är planerade.

| Metod och sökväg | Förväntat svar |
| --- | --- |
| `GET /time-entries` | `200` med en JSON-array av tidrapporter. |
| `POST /time-entries` | `201` med den skapade tidrapporten. |
| `PUT /time-entries/{id}` | `200` med den uppdaterade tidrapporten. |
| `DELETE /time-entries/{id}` | `204` med tom svarskropp. |

`POST` och `PUT` skickar alla fält utom `id`. `PUT` ersätter hela rapporten. Lyckade svar med kropp använder `application/json`.

| JSON-fält | Typ | Betydelse |
| --- | --- | --- |
| `id` | Sträng | Skapas av servern och finns bara i svar. |
| `employeeId` | Sträng | Medarbetarens ID i Personal-API:t. |
| `workDate` | Sträng | Lokal arbetsdag i formatet `YYYY-MM-DD`. |
| `startTime`, `endTime` | Sträng | Klockslag i formatet `HH:mm` på samma dag. Slut måste vara efter start. |
| `breakMinutes` | Tal | Icke-negativt heltal som är mindre än passets längd i minuter. |
| `description` | Sträng | Obligatorisk beskrivning som trimmas. |
