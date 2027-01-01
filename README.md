# Nattpasset

Ett skräckspel för Meta Quest 2 och för skärm. Du är nattvakt på ett nedlagt sanatorium 1974, och strömmen har gått.

**Spela: https://intoolsadmin.github.io/nattpasset/**

## I Meta Quest 2

1. Öppna webbläsaren i headsetet och gå till adressen ovan.
2. Välj **Starta i VR** och godkänn frågan om VR.

| Kontroll | Gör |
|---|---|
| Vänster spak | Gå, tryck in för att springa, för lite för att smyga |
| Höger spak | Vrid dig |
| Greppknapp | Ta det du pekar på (upp till två meter bort), och öppna dörrar |
| Avtryckare | Tänd och släck ficklampan |
| A eller X | Visa uppdraget |
| B eller Y | Meny: fortsätt, inställningar, avsluta |

Kör med hörlurar och gott om plats omkring dig. Blir du åksjuk kan du välja teleport och stegvis vridning på startsidan eller i menyn.

## På skärm

Gå med W A S D, titta med musen, ta saker med E, ficklampa F, smyg C, spring med Skift, uppdraget Tab, paus Esc. Det går också att spela med handkontroll eller på mobil.

## Varning

Spelet har plötsliga skrämseleffekter, höga ljud och blinkande ljus. Blinkandet går att dämpa, men spela inte om du har ljuskänslig epilepsi.

## Filer

- `index.html` och `js/`: spelet. Det finns inget byggsteg.
- `vendor/`: [three.js](https://threejs.org), MIT-licens.
- `fonts/`: typsnitten med sina licenser.
- `ljud/`: inspelningar med CC0-licens och datorgjort tal. Källorna står i [ljud/KALLOR.txt](ljud/KALLOR.txt).
- `windows/`: källkoden till Windowsprogrammet. Bygg enligt första raderna i `build.mjs`.
