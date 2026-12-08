# Training (private PWA)

## Einrichten
1. Privates GitHub-Repo `trainings-app` anlegen und den Inhalt dieses Ordners hochladen (inkl. `netlify/`).
2. Netlify: "Add new project" > "Import an existing project" > Repo wählen. Kein Build-Befehl nötig.
3. In Netlify unter Environment variables setzen:
   - `ANTHROPIC_API_KEY` (aus der Claude Console)
   - `APP_PASSWORD` (selbst gewählt, lang; schützt deinen Key vor fremder Nutzung)
4. Neu deployen, Seite in Chrome auf dem Handy öffnen, "Zum Startbildschirm hinzufügen".
5. In der App unter "Mehr" das App-Passwort eintragen.

Tipp: In der Claude Console ein monatliches Ausgabenlimit setzen.

## Daten
Liegen nur im Browser auf dem Handy. Regelmäßig unter "Mehr" ein Backup exportieren.

## Videos
Übungsdaten aus https://github.com/buzops9/exercisedb (MIT, siehe LICENSE-exercisedb.txt).
Die Videos werden vom Server des Projekts geladen und brauchen Internet. Für die Videodateien ist
keine eigene Lizenz ausgewiesen, daher nur privat nutzen.
