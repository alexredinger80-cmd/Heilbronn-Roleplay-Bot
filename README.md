# Heilbronn Roleplay Discord Bot

Discord.js v14 Bot mit Status-API und Netlify-Dashboard. JavaScript only, Node.js 22+.

## Lokal starten
1. Node.js 22 oder neuer installieren.
2. `npm install`
3. `.env.example` nach `.env` kopieren.
4. `DISCORD_TOKEN`, `CLIENT_ID` und optional `GUILD_ID` eintragen.
5. `npm start`

## Discord Developer Portal
Im Developer Portal eine Application und einen Bot erstellen. Den Bot mit den Scopes `bot` und `applications.commands` einladen. Benötigte Rechte je nach Funktionen: Nachrichten senden, Nachrichten verwalten, Mitglieder kicken/bannen und moderieren.

## Hosting
Bot und API auf Discloud oder Pterodactyl starten. Netlify hostet nur den Ordner `public`. Setze in Netlify die Umgebungsvariable `DASHBOARD_API_URL` auf die öffentliche HTTPS-Adresse deiner Bot-API. Setze außerdem `DASHBOARD_API_URL` in der Netlify Site-Konfiguration für den Redirect. Niemals Token oder Client Secret ins Repository committen.

## Status
Das Dashboard aktualisiert sich jede Sekunde. Polling jede Millisekunde wäre unnötig und würde API und Browser belasten. `/energie` schaltet interne Modi um; es kann keine RAM-Grenze beim Hoster verändern.

## Enthaltene Befehle
/ ping, /help, /botstatus, /energie, /serverinfo, /userinfo, /avatar, /say, /clear, /kick, /ban, /timeout, /announce, /notruf, /dienst, /ticket, /einsatz, /funk.

Weitere RP-Module wie Ticket-Kanal-Erstellung, Rollenverwaltung, Einsatzprotokolle und OAuth2-Dashboard-Login sind noch nicht Bestandteil dieser ersten Version.
