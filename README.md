# Kalabalik

Ett partyspel i webbläsaren för 2–32 spelare. 53 korta minispel, från hinderbana och sumo till knasiga frågor. Alla går att förstå på några sekunder.

## Spela

- **Utan TV:** välj "Utan TV" i lobbyn. Alla ser spelet på sin egen mobil.
- **På TV:n:** öppna spelet på TV:n eller casta till en Chromecast. TV:n visar översikten. Mobilerna är handkontroller och visar en närbild på den egna figuren i de spel där det hjälper.
- **På varsin skärm:** alla ser spelet på sin egen mobil, platta eller dator.
- Ett rum har en kod på fyra bokstäver. Botar kan fylla ut om ni är få.

### Spel där mobilen är redskapet

- **Rörelsespel** styrs genom att luta, skaka och svinga mobilen. I Häll saften är mobilen en kanna, i Bombröjaren läggs den ner så mjukt som möjligt.
- **Kameraspel** använder mobilens kamera: Skjutbanan (sikta på TV:n), Färgjakten (hitta något i rätt färg) och Vampyren (göm dig för solen genom att täcka kameran). De kräver https och att spelaren tillåter kameran. Bilden behandlas i mobilen och skickas aldrig någonstans. Har mobilen flera kameror väljs huvudkameran, aldrig vidvinkeln, och spelaren kan byta med en knapp. Syns TV:n liten zoomar kameran själv in, om mobilen klarar det.
- Skjutbanan finns bara när en TV är med. TV:n visar en vit ruta med ett svart streck i varje hörn, och av dem räknar mobilen ut vart man siktar. Strecken byter håll i lugn takt. Mobilen godkänner bara en TV där den har sett det hända, så tavlor och lampor i rummet ger inga träffar. Kamerabilden visas på mobilen tills TV:n är hittad och döljs sedan, så att man siktar med mobilen på TV:n. Tappas TV:n kommer bilden tillbaka.
- Kan ett kameraspel inte spelas stängs det av automatiskt, och spellistan säger varför.
- Alla rörelse- och kameraspel går att slå av i lobbyn.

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
| `public/js/rorelse.js` | Telefonens rörelsesensorer. Saknas de får spelaren en spak eller knapp i stället |
| `public/js/kamera.js` | Kameran: start, felorsaker, färger och om den är täckt |
| `public/js/sikte.js` | Hittar TV:ns hörnrutor i kamerabilden och räknar ut siktet |
| `public/js/spellista.js` | Lobbyns lista över minispel |

Ett nytt minispel är en fil i `server/games`, en i `public/js/games` och en rad i vardera `index.js`.

## Testa och publicera

```
npm test        # alla spel med 2–32 spelare, och en hel match över nätet
node tools/test-screens.mjs   # letar layoutfel i 18 skärmstorlekar (kräver Chrome och igång server)
node tools/test-minne.mjs     # Kom ihåg! visar samma mönster som facit (kräver igång server)
node tools/test-styrning.mjs  # svängen i Kurvkampen och Racet med långsam ledning
node tools/test-nat.mjs        # hur mjukt spelet flyter på ojämnt wifi och 4G
node tools/test-hopp.mjs       # hoppen i Hinderbanan är mjuka även på ojämnt nät
node tools/test-rorelse.mjs   # rörelsesensorerna: låtsad Android, iPhone, långsam, brusig och telefon utan gyro
node tools/test-snabbsikte.mjs # siktet i Skjutbanan med låtsasgyro: släp och fel på olika mobiler
node tools/test-vand.mjs      # vändknappen i lutningsspelen, i Chrome mot en körande server
node tools/test-tv.mjs         # paus, omstart av omgången och mobiler som tar över när TV:n hänger sig
node tools/test-rum.mjs        # avgöranden som hoppas över, krascher, tryck under nedräkningen, avvald TV
node tools/test-tajming.mjs   # samma tryck ger samma resultat, hur segt nätet än är
node tools/test-synktv.mjs    # "Synka TV:n": mätningen i ett stökigt rum
node tools/test-synktv-webb.mjs  # hela "Synka TV:n" i Chrome (kräver igång server)
node tools/test-spellista.mjs     # lobbyns spellista i Chrome (kräver igång server)
node tools/test-sikte.mjs     # siktet mot TV:n i ritade rum: ljust, mörkt, stökigt, och rum utan TV (noll falska träffar)
node tools/test-kamera.mjs    # färger, täckt kamera och felorsaker
node tools/test-hinder.mjs    # kameraspel stängs av med rätt orsak, även mitt i en match
node tools/test-bottar.mjs    # hur bra botarna är i de aktiva spelen
node tools/fel.mjs            # visar felen som spelarnas mobiler och TV har rapporterat
node tools/perf.mjs           # mäter ritningen med strypt processor, som på en äldre Chromecast
node tools/last.mjs 20 8 fotboll   # lasttest: processor och nät för 20 rum med 8 spelare
npm run build   # färdiga filer i dist/
.\deploy.ps1    # publicerar enligt deploy.json (se deploy.example.json)
```
