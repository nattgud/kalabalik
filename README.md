# Kalabalik

Ett partyspel i webbläsaren för 2–32 spelare. 24 korta minispel, från hinderbana och sumo till knasiga frågor. Alla går att förstå på några sekunder.

## Spela

- **På TV:n:** öppna spelet på TV:n eller casta till en Chromecast. Mobilerna blir handkontroller.
- **På varsin skärm:** alla ser spelet på sin egen mobil, platta eller dator.
- Ett rum har en kod på fyra bokstäver. Botar kan fylla ut om ni är få.

Varje minispel har exakt en vinnare, eller ett vinnande lag. Ingen röstas fram. Är det helt lika i toppen avgörs det i en snabb duell.

## Köra lokalt

Kräver Node 20 eller senare.

```
npm install
npm start
```

Öppna `http://localhost:3100`. Lägg till `?tv` för TV-bilden.

## Så är det byggt

| Mapp | Innehåll |
| --- | --- |
| `server/games` | Spelreglerna. Servern kör dem 30 gånger i sekunden. Samma filer driver förhandsvisningarna i klienten. |
| `server/data` | Frågor och påståenden |
| `server/rooms.js` | Rum, matcher, poäng och duellen |
| `public/js/games` | Hur varje spel ritas (canvas, inga bildfiler) |
| `public/js/pads.js` | Handkontrollerna |

Ett nytt minispel är en fil i `server/games`, en i `public/js/games` och en rad i vardera `index.js`.

## Testa och publicera

```
npm test        # alla spel med 2–32 spelare, och en hel match över nätet
npm run build   # färdiga filer i dist/
.\deploy.ps1    # publicerar enligt deploy.json (se deploy.example.json)
```
