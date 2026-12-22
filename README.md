# Heilbronn Roleplay Bot

Discord.js v14 · Node.js 22+ · JavaScript · OAuth2 Dashboard API.

## Umgebungsvariablen auf Discloud/Pterodactyl
- DISCORD_TOKEN: Bot Token
- CLIENT_ID: Discord Application ID
- CLIENT_SECRET: Discord OAuth2 Client Secret
- GUILD_ID: optional, für schnelle Guild Command Registrierung
- DASHBOARD_URL: öffentliche Netlify URL, z.B. https://dein-dashboard.netlify.app
- API_PUBLIC_URL: öffentliche HTTPS URL dieses Express Servers
- SESSION_SECRET: langer zufälliger geheimer Wert
- PORT: vom Hoster vorgegeben oder 3000

## Discord OAuth2
Im Discord Developer Portal unter OAuth2 Redirects exakt `https://DEINE-API-DOMAIN/auth/callback` eintragen. OAuth2 Scope identify und guilds werden verwendet. Das Client Secret gehört nur als Environment Variable auf den API Hoster, niemals in GitHub oder Netlify Frontend.

## Netlify
Build command leer lassen, Publish directory `public`. Nach Deploy die API Adresse als Query Parameter öffnen:
`https://DEIN-NETLIFY-NAME.netlify.app/?api=https://DEINE-API-DOMAIN`
Der Browser meldet sich beim API Server an. Für produktiven Betrieb müssen API und Dashboard unter HTTPS laufen. Bei getrennten Domains kann der Browser Session-Cookies je nach SameSite/Third-Party-Cookie-Regeln blockieren; am zuverlässigsten ist eine eigene gemeinsame Domain oder ein Reverse Proxy unter derselben Site.

## Start
`npm install` und `npm start`.

## Commands
Es werden 80+ Slash-Commands registriert. Darunter Moderation, RP-Einsätze, Funk, Dienst, Tickets, Fraktionen, Bewerbungen, Support und Serververwaltung. Einige RP-Kommandos protokollieren derzeit eine Meldung als Embed; sie benötigen noch Kanal-IDs und serverbezogene Abläufe für vollständige Automatisierung.

## Energie und Status
Dashboard refresh jede Sekunde. /energie bietet Sparmodus, Normal und Höchstleistung. Es kann keine RAM-Grenze des Hosters verändern; es steuert nur den internen Modus.
