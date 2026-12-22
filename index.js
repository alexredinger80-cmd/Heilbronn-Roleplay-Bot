require("dotenv").config();
const express = require("express");
const os = require("node:os");
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder } = require("discord.js");

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const guildId = process.env.GUILD_ID;
if (!token) throw new Error("DISCORD_TOKEN fehlt. Bitte als Umgebungsvariable setzen.");

const energyModes = new Map();
const startedAt = Date.now();
const app = express();
app.disable("x-powered-by");
app.get("/api/status", (_req, res) => {
  res.json({
    online: client.isReady(),
    bot: client.user?.tag ?? null,
    guilds: client.guilds.cache.size,
    latency: client.ws.ping,
    memory: process.memoryUsage().rss,
    uptime: Math.floor((Date.now() - startedAt) / 1000),
    mode: energyModes.get("global") ?? "normal",
    updatedAt: new Date().toISOString()
  });
});
app.get("/", (_req, res) => res.json({ name: "Heilbronn Roleplay Bot API", status: "ok" }));
const port = Number(process.env.PORT || 3000);
app.listen(port, "0.0.0.0", () => console.log(`Dashboard API läuft auf Port ${port}`));

const commands = [
  new SlashCommandBuilder().setName("ping").setDescription("Zeigt die Bot-Latenz"),
  new SlashCommandBuilder().setName("help").setDescription("Zeigt die verfügbaren Grundbefehle"),
  new SlashCommandBuilder().setName("botstatus").setDescription("Zeigt Status, RAM und Ping"),
  new SlashCommandBuilder().setName("energie").setDescription("Ändert den Energiemodus").addStringOption(o => o.setName("modus").setDescription("Gewünschter Modus").setRequired(true).addChoices({name:"Extremer Sparmodus",value:"saver"},{name:"Normal",value:"normal"},{name:"Höchstleistung",value:"performance"})),
  new SlashCommandBuilder().setName("serverinfo").setDescription("Zeigt Serverinformationen"),
  new SlashCommandBuilder().setName("userinfo").setDescription("Zeigt Informationen über einen Nutzer").addUserOption(o => o.setName("nutzer").setDescription("Nutzer")),
  new SlashCommandBuilder().setName("avatar").setDescription("Zeigt den Avatar eines Nutzers").addUserOption(o => o.setName("nutzer").setDescription("Nutzer")),
  new SlashCommandBuilder().setName("say").setDescription("Sendet eine Nachricht als Bot").addStringOption(o => o.setName("text").setDescription("Nachricht").setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName("clear").setDescription("Löscht Nachrichten").addIntegerOption(o => o.setName("anzahl").setDescription("1 bis 100").setMinValue(1).setMaxValue(100).setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageMessages),
  new SlashCommandBuilder().setName("kick").setDescription("Kickt einen Nutzer").addUserOption(o => o.setName("nutzer").setDescription("Nutzer").setRequired(true)).addStringOption(o => o.setName("grund").setDescription("Grund")).setDefaultMemberPermissions(PermissionFlagsBits.KickMembers),
  new SlashCommandBuilder().setName("ban").setDescription("Bannt einen Nutzer").addUserOption(o => o.setName("nutzer").setDescription("Nutzer").setRequired(true)).addStringOption(o => o.setName("grund").setDescription("Grund")).setDefaultMemberPermissions(PermissionFlagsBits.BanMembers),
  new SlashCommandBuilder().setName("timeout").setDescription("Gibt einem Nutzer Timeout").addUserOption(o => o.setName("nutzer").setDescription("Nutzer").setRequired(true)).addIntegerOption(o => o.setName("minuten").setDescription("Dauer in Minuten").setMinValue(1).setMaxValue(40320).setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ModerateMembers),
  new SlashCommandBuilder().setName("announce").setDescription("Sendet eine Ankündigung").addStringOption(o => o.setName("text").setDescription("Ankündigung").setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName("notruf").setDescription("Setzt einen Notruf ab").addStringOption(o => o.setName("meldung").setDescription("Was ist passiert?").setRequired(true)),
  new SlashCommandBuilder().setName("dienst").setDescription("Meldet Dienstbeginn oder Dienstende").addStringOption(o => o.setName("status").setDescription("Dienststatus").setRequired(true).addChoices({name:"Anmelden",value:"an"},{name:"Abmelden",value:"aus"})),
  new SlashCommandBuilder().setName("ticket").setDescription("Erstellt ein Support-Ticket"),
  new SlashCommandBuilder().setName("einsatz").setDescription("Erstellt eine Einsatzmeldung").addStringOption(o => o.setName("text").setDescription("Einsatzdetails").setRequired(true)).setDefaultMemberPermissions(PermissionFlagsBits.ManageGuild),
  new SlashCommandBuilder().setName("funk").setDescription("Sendet eine Funkmeldung").addStringOption(o => o.setName("text").setDescription("Funktext").setRequired(true))
].map(c => c.toJSON());

const client = new Client({ intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages, GatewayIntentBits.MessageContent] });
client.once("ready", async () => {
  console.log(`Eingeloggt als ${client.user.tag}`);
  try {
    const rest = new REST({ version: "10" }).setToken(token);
    if (clientId && guildId) await rest.put(Routes.applicationGuildCommands(clientId, guildId), { body: commands });
    else if (clientId) await rest.put(Routes.applicationCommands(clientId), { body: commands });
    else console.warn("CLIENT_ID fehlt: Slash-Commands wurden nicht automatisch registriert.");
  } catch (error) { console.error("Command-Registrierung fehlgeschlagen:", error.message); }
});
client.on("interactionCreate", async interaction => {
  if (!interaction.isChatInputCommand()) return;
  const name = interaction.commandName;
  try {
    if (name === "ping") return interaction.reply(`Pong! ${client.ws.ping} ms`);
    if (name === "help") return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x2878d0).setTitle("Heilbronn Roleplay | Hilfe").setDescription(commands.map(c => `/${c.name} · ${c.description}`).join("\n")).setFooter({text:"Weitere RP-Funktionen folgen"})], ephemeral: true });
    if (name === "botstatus") return interaction.reply({ embeds: [new EmbedBuilder().setColor(0x2878d0).setTitle("Bot Status").addFields({name:"Ping",value:`${client.ws.ping} ms`,inline:true},{name:"RAM",value:`${(process.memoryUsage().rss/1024/1024).toFixed(1)} MB`,inline:true},{name:"Server",value:String(client.guilds.cache.size),inline:true},{name:"Energiemodus",value:energyModes.get("global") ?? "normal",inline:true})], ephemeral:true });
    if (name === "energie") { const mode = interaction.options.getString("modus", true); energyModes.set("global", mode); return interaction.reply(`Energiemodus: **${mode}**. Hinweis: Das ändert Bot-interne Aktivität, nicht das RAM-Limit deines Hosters.`); }
    if (name === "serverinfo") { const g = interaction.guild; return interaction.reply(`**${g.name}**\nMitglieder: ${g.memberCount}\nKanäle: ${g.channels.cache.size}\nErstellt: ${g.createdAt.toLocaleDateString("de-DE")}`); }
    if (name === "userinfo") { const u = interaction.options.getUser("nutzer") ?? interaction.user; return interaction.reply(`**${u.tag}**\nID: ${u.id}\nAccount erstellt: ${u.createdAt.toLocaleDateString("de-DE")}`); }
    if (name === "avatar") { const u = interaction.options.getUser("nutzer") ?? interaction.user; return interaction.reply(u.displayAvatarURL({size:1024})); }
    if (name === "say") return interaction.reply({content:interaction.options.getString("text",true),allowedMentions:{parse:[]}});
    if (name === "clear") { const n = interaction.options.getInteger("anzahl",true); await interaction.channel.bulkDelete(n,true); return interaction.reply({content:`${n} Nachrichten gelöscht`,ephemeral:true}); }
    if (name === "kick" || name === "ban") { const u = interaction.options.getUser("nutzer",true); const member = await interaction.guild.members.fetch(u.id); const reason = interaction.options.getString("grund") || "Kein Grund angegeben"; if(name==="kick") await member.kick(reason); else await member.ban({reason}); return interaction.reply(`${u.tag} wurde ${name==="kick"?"gekickt":"gebannt"}`); }
    if (name === "timeout") { const member = await interaction.guild.members.fetch(interaction.options.getUser("nutzer",true).id); await member.timeout(interaction.options.getInteger("minuten",true)*60000); return interaction.reply("Timeout gesetzt"); }
    if (name === "announce" || name === "einsatz" || name === "funk" || name === "notruf") { const value = interaction.options.getString(name==="notruf"?"meldung":"text",true); return interaction.reply({embeds:[new EmbedBuilder().setColor(name==="notruf"?0xd93030:0x2878d0).setTitle(name.toUpperCase()).setDescription(value).setFooter({text:`Gemeldet von ${interaction.user.tag}`})]}); }
    if (name === "dienst") return interaction.reply(`Dienststatus für ${interaction.user}: **${interaction.options.getString("status",true)==="an"?"angemeldet":"abgemeldet"}**`);
    if (name === "ticket") return interaction.reply({content:"Ticket-Anfrage erhalten. Die Ticket-Kanal-Automatik wird im nächsten Modul eingerichtet.",ephemeral:true});
  } catch (error) { console.error(error); const msg = "Aktion fehlgeschlagen. Prüfe Bot-Rechte und Einstellungen."; if (interaction.replied || interaction.deferred) await interaction.followUp({content:msg,ephemeral:true}); else await interaction.reply({content:msg,ephemeral:true}); }
});
client.login(token);
