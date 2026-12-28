# Kalabalik

Ett partyspel i webbläsaren för 2–32 spelare. 56 korta minispel, från hinderbana och sumo till knasiga frågor. Alla går att förstå på några sekunder.

## Spela

- **Utan TV:** välj "Utan TV" i lobbyn. Alla ser spelet på sin egen mobil.
- **Sabotage:** i 47 av spelen laddas en knapp upp på 12 sekunder. Trycker man drabbas en slumpad motspelare av något litet. Varje spel har sitt eget sabotage: ett bananskal i Racet, en våg på flotten, en geting hos servitören, sot på kodlåsets knappar. En del är fällor, som bananskalet: det landar framför motspelaren och ligger kvar i åtta sekunder, och vem som helst kan halka på det. Bilderna och texterna finns i `public/js/sabotage.js`. Ledaren drabbas lite oftare, den som ligger sist aldrig (utom i lagspelen, där vem som helst i motståndarlaget kan drabbas), och den som drabbats får en sköld en stund. Välj "Utan" i lobbyn för att stänga av. Reglerna finns i `server/sabotage.js`.
- **På TV:n:** öppna spelet på TV:n eller casta till en Chromecast. TV:n visar översikten. Mobilerna är handkontroller och visar en närbild på den egna figuren i de spel där det hjälper.
- **På varsin skärm:** alla ser spelet på sin egen mobil, platta eller dator.
- Ett rum har en kod på fyra bokstäver. Botar kan fylla ut om ni är få.

### Spel där mobilen är redskapet

- **Rörelsespel** styrs genom att luta, skaka och svinga mobilen. I Häll saften är mobilen en kanna.
- **Kameraspel** använder mobilens kamera: Färgjakten (hitta något i rätt färg) och Vampyren (göm dig för solen genom att täcka kameran). De kräver https och att spelaren tillåter kameran. Bilden behandlas i mobilen och skickas aldrig någonstans. Har mobilen flera kameror väljs huvudkameran, inte vidvinkeln. I Färgjakten går det att tända mobilens lampa, om webbläsaren får styra den.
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
| `public/js/klurpad.js` | Mobilens rityta i pusselspelen (Rörmokaren, Tjuven, Roboten och Kodlåset). Figurerna ligger i `klur.js` |
| `public/js/rorelse.js` | Telefonens rörelsesensorer. Saknas de får spelaren en spak eller knapp i stället |
| `public/js/kamera.js` | Kameran: start, felorsaker, färger och om den är täckt |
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
node tools/test-vand.mjs      # vändknappen i lutningsspelen, i Chrome mot en körande server
node tools/test-tv.mjs         # paus, omstart av omgången och mobiler som tar över när TV:n hänger sig
node tools/test-rum.mjs        # avgöranden som hoppas över, krascher, tryck under nedräkningen, avvald TV
node tools/test-tajming.mjs   # samma tryck ger samma resultat, hur segt nätet än är
node tools/test-synktv.mjs    # "Synka TV:n": mätningen i ett stökigt rum
node tools/test-synktv-webb.mjs  # hela "Synka TV:n" i Chrome (kräver igång server)
node tools/test-spellista.mjs     # lobbyns spellista i Chrome (kräver igång server)
node tools/test-kamera.mjs    # färger, täckt kamera och felorsaker
node tools/test-sabotage.mjs # sabotage i alla spel som har det: rätt spelare drabbas, och spelen tar slut
node tools/test-effekt.mjs 0 1 5 sant quiz # hur mycket varje sabotage kostar den som drabbas (50 % = ingen verkan)
node tools/test-hinder.mjs    # kameraspel stängs av med rätt orsak, även mitt i en match
node tools/test-bottar.mjs    # hur bra botarna är i de aktiva spelen
node tools/fel.mjs            # visar felen som spelarnas mobiler och TV har rapporterat
node tools/perf.mjs           # mäter ritningen med strypt processor, som på en äldre Chromecast
node tools/last.mjs 20 8 fotboll   # lasttest: processor och nät för 20 rum med 8 spelare
npm run build   # färdiga filer i dist/
.\deploy.ps1    # publicerar enligt deploy.json (se deploy.example.json)
                # testerna hoppas över om servern och spelen är oförändrade sedan de sist gick igenom (node tools/testa.mjs --om kör dem ändå)
```
