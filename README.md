# Boardroom

Sketch together in a shared drawing room.

[Live demo](https://carlosrcardoza.uk/labs/boardroom/) · [Portfolio](https://carlosrcardoza.uk/#labs) · English / Español

## Try it

Copy the room link to another device, sketch in two colors, undo the last stroke or save a PNG.

Shared undo affects everyone. Link-based rooms poll every 1.6 seconds. Maximum 200 events, including undo, with up to 800 points per stroke.

The Java service keeps temporary data in memory for up to 30 minutes from the first write or until restart. Access is based on a random room token. Use fictional data only.

## En español

Dibuja en equipo en una pizarra compartida. Traza dos líneas desde ventanas distintas. Deshaz una y confirma que ambos lienzos quedan con la misma línea.

## Run locally

Requires JDK 21. Run from the repository root.

```sh
javac --release 21 -encoding UTF-8 Labs.java
java Labs 8090
```

Open [127.0.0.1:8090](http://127.0.0.1:8090/). The server binds to loopback. The UI uses native browser JavaScript, HTML and CSS.

## Browser test

Keep the server running. In a second terminal with Node.js 20+ run

```sh
npm install --no-save playwright-core@1.60.0
npx playwright-core install chromium
node test.cjs
```

The test exercises the primary workflow and checks English, Spanish, persistence of the language preference and mobile layout. Set `CHROME` to use an installed Chromium executable.
