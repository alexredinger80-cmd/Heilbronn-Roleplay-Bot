require("dotenv").config();
const { REST, Routes } = require("discord.js");
if (!process.env.DISCORD_TOKEN || !process.env.CLIENT_ID) throw new Error("DISCORD_TOKEN und CLIENT_ID müssen gesetzt sein.");
console.log("Die Slash-Commands werden beim Botstart automatisch registriert. Für manuelles Deployment bitte den Bot einmal starten.");
