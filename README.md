# Voetbaldarts

Kies een competitie, club of land en een doel. Speel solo of met maximaal acht deelnemers op één apparaat. Wie het dichtst bij het doel komt zonder eroverheen te gaan, wint.

## Direct spelen

Open `index.html` in je browser. Deze versie werkt offline met de meegeleverde gegevens. De spelerslijsten bevatten historische gegevens en een momentopname van seizoen 2026/27.

## Lokaal spelen met actuele statistieken

Gebruik Node.js 22 of hoger. Open een terminal in de uitgepakte projectmap en voer het volgende uit.

```sh
npm start
```

Open [Voetbaldarts op je computer](http://127.0.0.1:3000). Stop de server met Ctrl+C. Er zijn geen externe npm-pakketten of API-sleutels nodig. De server luistert standaard alleen lokaal. Voor een eigen Node-host kun je HOST en PORT instellen. Gebruik voor een openbare server een geschikte beheer- en beveiligingsconfiguratie.

## Op GitHub zetten

Maak een lege repository en upload de uitgepakte bestanden en de map `src` samen. Zet `index.html` in de hoofdmap. Upload het zipbestand zelf niet als broncode.

Met Git kan het ook. Vervang de voorbeeld-URL door die van je eigen lege repository.

```sh
git init
git add .
git commit -m "Voetbaldarts"
git branch -M main
git remote add origin https://github.com/GEBRUIKER/voetbaldarts.git
git push -u origin main
```

Voor GitHub Pages kun je de hoofdmap van de branch `main` als publicatiebron gebruiken. Pages serveert de statische versie. Voor automatische updates is een host nodig die de Node-server draait. De server gebruikt dezelfde routes als het spel, waaronder `/stats/`.

## Ontwikkelen

- Bewerk de HTML, CSS en spelregels in `src/template.html`, `src/style.css` en `src/game.js`.
- De categorieën, de historische optelling en het ophalen van actuele gegevens staan in `src/ui.js`.
- De statistiekbronnen staan in `src/api.js` en de bijbehorende bronmodules. De drie JSON-bestanden bevatten de spelgegevens.
- Voer `npm test` uit om de app te bouwen en de speltests te draaien. Met `npm run build` genereer je alleen de statische pagina en de servermodule opnieuw. Bewerk de gegenereerde bestanden niet rechtstreeks. Neem de bijgewerkte `index.html` mee in je commit voor Pages.

## Gegevens en beperkingen

De gegevens komen onder meer van Premier League, Voetbalstats, WorldFootball, Transfermarkt, FotMob, FootballStats.fr, Pari et Gagne, RSSSF en het historische VVV-archief. De server controleert gegevens bij gebruik en bewaart recente resultaten tijdelijk. Bij uitval van externe bronnen gebruikt het spel de beschikbare opgeslagen cijfers. Historische bestanden worden niet automatisch opnieuw samengesteld. Bij een seizoenswissel moeten de seizoenscodes en de historische basis worden bijgewerkt om dubbeltelling of ontbrekende goals te voorkomen.

Vooral voor de Eerste Divisie vóór 1996/97 en de Ligue 1 vóór 1948/49 ontbreken gegevens. De Champions League telt vanaf 1992/93 zonder voorrondes. Controleer voor openbare herpublicatie de gebruiksrechten van de meegeleverde data. Er is geen licentie voor hergebruik van gegevens van derden meegeleverd.
