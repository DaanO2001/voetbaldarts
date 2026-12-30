# Voetbaldarts

Kies een competitie, club of land en een doel. Speel solo of met meerdere deelnemers op één apparaat. Wie het dichtst bij het doel komt zonder eroverheen te gaan, wint.

## Direct spelen

Open `index.html` in je browser. Deze versie werkt offline met de meegeleverde gegevens. De spelerslijsten bevatten historische gegevens en een momentopname van seizoen 2026/27.

## Lokaal spelen met actuele statistieken

Gebruik Node.js 22 of hoger. Open een terminal in de uitgepakte projectmap en voer het volgende uit.

```sh
npm start
```

Open [Voetbaldarts op je computer](http://127.0.0.1:3000). Stop de server met Ctrl+C. Voer vóór de eerste start npm ci uit. De server luistert standaard alleen lokaal. Voor een eigen Node-host kun je HOST en PORT instellen. Gebruik voor een openbare server een geschikte beheer- en beveiligingsconfiguratie.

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

## Online spelen

Voer eenmaal `supabase.sql` uit in de SQL Editor van het gekoppelde Supabase-project. Schakel Anonymous Sign-Ins in. De client gebruikt de openbare projectsleutel uit `src/online.js`. Realtime Broadcast meldt alleen dat er wijzigingen zijn. De app haalt de stand via de afgeschermde functie op en controleert elke vijf seconden opnieuw.

Er kunnen maximaal 30 spelers meedoen. Een meespelende host telt mee, een scorebord of meekijker niet. Per anonieme Supabase-gebruiker is er één actieve spellobby. Opnieuw hosten opent de bestaande spellobby. Je kunt maximaal vijf nieuwe spellobby’s per tien minuten maken. Binnen dezelfde lobby kun je onbeperkt van spel wisselen.

Kies **Spel hosten** op het centrale scherm. Gebruik op de andere apparaten de QR-code of **Deelnemen** met de zescijferige code. De host bepaalt de categorie en levert bij het aanmaken de vaste puntentabel. Elke telefoon gebruikt dezelfde gepubliceerde spelerslijst. Eigen lijsten werken alleen lokaal. Vernieuw bij een nieuwe versie alle schermen voordat je een spellobby opent.

Gebruik dezelfde browser om na herladen terug te keren. Een deelnemer die vertrekt behoudt zijn plek. De host kan in de lobby een deelnemer verwijderen of tijdens het spel een beurt overslaan. Spellobby’s verlopen na twaalf uur en worden bij een volgende aanmaak opgeruimd.

Voor ontwikkeling is eerst `npm ci` nodig. Met `npm test` test je ook de database lokaal via PGlite en drie gesimuleerde schermen zonder verbinding met Supabase.


### Spelleider en toeschouwers

Voer bij deze update het volledige bestand `supabase.sql` opnieuw uit in de SQL Editor. De functie wordt bijgewerkt en bestaande spellobby’s blijven behouden. Vernieuw de site op alle apparaten.

Open het menu rechtsboven en kies **Spel hosten**. Vul je naam in om mee te spelen of laat het veld leeg voor een apart scorebord. Via **Spelleider** vind je de QR-code, deelnemers en de opties om een ronde te stoppen of de spellobby te sluiten. Wie later aansluit kijkt mee en speelt vanaf de volgende ronde.

De extra fotokoppelingen in `src/portraits.json` zijn op naam gekoppeld met de [Transfermarkt-dataset van dcaribou](https://github.com/dcaribou/transfermarkt-datasets). De foto's worden extern geladen. Namen die niet eenduidig gekoppeld kunnen worden krijgen initialen.

### Clubnamen

`src/clubs.json` bevat een selectie uit de spelers- en transferlijsten van [dcaribou](https://github.com/dcaribou/transfermarkt-datasets) en gecontroleerde loopbaanvermeldingen. Een uitroepteken vóór een club markeert de laatste club van een gestopte voetballer. De browser raadpleegt voor zichtbare namen waar mogelijk het Engelstalige Wikipedia-profiel via de REST API en gebruikt alleen de seniorenloopbaan. Trainersteams en nationale teams tellen niet mee. De offline lijst kan na transfers achterlopen. Eigen lijsten worden niet opgezocht.

## Eredivisie Top 1000

Kies in **Spel hosten** de modus **Eredivisie Top 1000**. Minimaal twee spelers, inclusief de spelleider als die een naam heeft ingevuld. De kiezer wisselt per ronde. Alleen actieve deelnemers behalve de kiezer mogen een schatting indienen. Tot de onthulling geeft de database uitsluitend de nummers van de deelnemers die al hebben ingediend en de eigen inzendstatus terug. Deelnemers die later aansluiten spelen de volgende ronde mee.

De [spelerslijst](https://top1000.vriendenloterijeredivisie.nl/nl/players) en [uitslag](https://top1000.vriendenloterijeredivisie.nl/nl/results) zijn een momentopname van 20 december 2026. De 8.009 spelers staan in src/eredivisie.json. De gepubliceerde posities 1.000 tot en met 11 staan als aflopende reeks officiële speler-ID's in supabase.sql. Voor de top 10 is na de bekendmaking een data-update nodig. Voer het bijgewerkte SQL-script eenmaal uit in Supabase om deze modus te activeren.

### Meekijken op een gedeeld scherm

Open op de laptop het menu, kies **Meekijken** en vul alleen de spelcode in. De kijkstand neemt geen spelersplek in en blijft ook bij een nieuwe ronde actief. Via het menu kun je op ondersteunde browsers volledig scherm inschakelen. Iedereen met de spelcode kan het scorebord bekijken. Tijdens het raden blijven antwoorden verborgen. Voor deze functie moet de actuele versie van `supabase.sql` zijn uitgevoerd.
