require("dotenv").config();
const express = require("express");
const session = require("express-session");
const crypto = require("node:crypto");
const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder, PermissionFlagsBits, EmbedBuilder, ChannelType } = require("discord.js");

const token = process.env.DISCORD_TOKEN;
const clientId = process.env.CLIENT_ID;
const clientSecret = process.env.CLIENT_SECRET;
const guildId = process.env.GUILD_ID;
const dashboardUrl = (process.env.DASHBOARD_URL || "").replace(/\/$/, "");
const apiBaseUrl = (process.env.API_PUBLIC_URL || "").replace(/\/$/, "");
if (!token) throw new Error("DISCORD_TOKEN fehlt. Bitte als Umgebungsvariable setzen.");

const startedAt = Date.now();
let energyMode = "normal";
const warnings = new Map();
const activeDuties = new Map();
const app = express();
app.disable("x-powered-by");
app.set("trust proxy", 1);
app.use(session({ secret: process.env.SESSION_SECRET || crypto.randomBytes(32).toString("hex"), resave: false, saveUninitialized: false, cookie: { httpOnly: true, sameSite: process.env.NODE_ENV === "production" ? "none" : "lax", secure: process.env.NODE_ENV === "production", maxAge: 1000 * 60 * 60 * 12 } }));
app.use((req,res,next)=>{
  if(dashboardUrl){
    res.setHeader("Access-Control-Allow-Origin",dashboardUrl);
    res.setHeader("Access-Control-Allow-Credentials","true");
    res.setHeader("Access-Control-Allow-Headers","Content-Type");
    res.setHeader("Access-Control-Allow-Methods","GET,POST,OPTIONS");
  }
  if(req.method==="OPTIONS") return res.sendStatus(204);
  next();
});
app.use(express.json({limit:"32kb"}));
const requireLogin = (req,res,next) => req.session.discordUser ? next() : res.status(401).json({error:"login_required"});
app.get("/", (_req,res)=>res.json({name:"Heilbronn Roleplay Bot API",status:"ok"}));
app.get("/auth/discord", (req,res)=>{
  if (!clientId || !clientSecret || !dashboardUrl) return res.status(503).send("OAuth2 ist noch nicht konfiguriert. CLIENT_ID, CLIENT_SECRET und DASHBOARD_URL setzen.");
  const state=crypto.randomBytes(24).toString("hex"); req.session.oauthState=state;
  const redirect=encodeURIComponent(apiBaseUrl+"/auth/callback");
  res.redirect("https://discord.com/oauth2/authorize?client_id="+encodeURIComponent(clientId)+"&response_type=code&redirect_uri="+redirect+"&scope=identify%20guilds&state="+state);
});
app.get("/auth/callback", async (req,res)=>{
  try {
    if (!req.query.code || !req.query.state || req.query.state !== req.session.oauthState) return res.status(400).send("Ungültige OAuth2-Anfrage.");
    delete req.session.oauthState;
    const body=new URLSearchParams({client_id:clientId,client_secret:clientSecret,grant_type:"authorization_code",code:String(req.query.code),redirect_uri:apiBaseUrl+"/auth/callback"});
    const tokenResponse=await fetch("https://discord.com/api/oauth2/token",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});
    if(!tokenResponse.ok) throw new Error("Discord token exchange failed");
    const auth=await tokenResponse.json();
    const userResponse=await fetch("https://discord.com/api/users/@me",{headers:{Authorization:"Bearer "+auth.access_token}});
    if(!userResponse.ok) throw new Error("Discord profile request failed");
    const user=await userResponse.json();
    req.session.discordUser={id:user.id,username:user.username,global_name:user.global_name,avatar:user.avatar};
    res.redirect(dashboardUrl);
  } catch(e) { console.error("OAuth callback:",e.message); res.status(500).send("Login fehlgeschlagen. OAuth2-Einstellungen prüfen."); }
});
app.get("/auth/logout",(req,res)=>req.session.destroy(()=>res.redirect(dashboardUrl||"/")));
app.get("/api/me",requireLogin,(req,res)=>res.json(req.session.discordUser));
app.get("/api/status",(req,res)=>{
  res.json({online:client.isReady(),bot:client.user?.tag??null,guilds:client.guilds.cache.size,latency:client.ws.ping,memory:process.memoryUsage().rss,uptime:Math.floor((Date.now()-startedAt)/1000),mode:energyMode,updatedAt:new Date().toISOString(),loggedIn:Boolean(req.session.discordUser)});
});
app.get("/api/dashboard",requireLogin,(req,res)=>res.json({user:req.session.discordUser,online:client.isReady(),guilds:client.guilds.cache.size,latency:client.ws.ping,memory:process.memoryUsage().rss,mode:energyMode}));
const port=Number(process.env.PORT||3000);
app.listen(port,"0.0.0.0",()=>console.log("Dashboard API läuft auf Port "+port));

const commandRows=[["ping","Zeigt die Bot-Latenz","public"],["help","Zeigt alle Bot-Befehle","public"],["botstatus","Zeigt Botstatus und RAM","public"],["energie","Stellt den Energiemodus ein","admin"],["serverinfo","Zeigt Serverinformationen","public"],["userinfo","Zeigt Nutzerinformationen","public"],["avatar","Zeigt den Avatar","public"],["banner","Zeigt das Profilbanner","public"],["say","Sendet eine Nachricht","mod"],["clear","Löscht Nachrichten","mod"],["kick","Kickt einen Nutzer","mod"],["ban","Bannt einen Nutzer","mod"],["unban","Entbannt einen Nutzer","mod"],["timeout","Gibt Timeout","mod"],["untimeout","Entfernt Timeout","mod"],["warn","Verwarnt einen Nutzer","mod"],["warnings","Zeigt Verwarnungen","mod"],["warnclear","Entfernt Verwarnungen","mod"],["lock","Sperrt den Kanal","mod"],["unlock","Entsperrt den Kanal","mod"],["slowmode","Setzt den Slowmode","mod"],["nick","Ändert einen Nicknamen","mod"],["announce","Sendet eine Ankündigung","admin"],["poll","Erstellt eine Abstimmung","public"],["embed","Sendet eine Embed-Nachricht","mod"],["role_add","Gibt eine Rolle","mod"],["role_remove","Entfernt eine Rolle","mod"],["role_info","Zeigt Rolleninformationen","public"],["member_count","Zeigt die Mitgliederzahl","public"],["channel_info","Zeigt Kanalinformationen","public"],["emoji_list","Zeigt Server-Emojis","public"],["invite","Zeigt den Bot-Einladungslink","public"],["notruf","Setzt einen Notruf ab","rp"],["einsatz","Erstellt eine Einsatzmeldung","rp"],["einsatz_update","Aktualisiert einen Einsatz","rp"],["einsatz_ende","Beendet einen Einsatz","rp"],["funk","Sendet eine Funkmeldung","rp"],["funkstatus","Zeigt Funkstatus","rp"],["dienst","Meldet Dienstbeginn oder Ende","rp"],["dienstliste","Zeigt aktive Dienste","rp"],["streife","Meldet eine Streife","rp"],["streife_ende","Beendet eine Streife","rp"],["patrol","Meldet eine Patrouille","rp"],["kontrolle","Dokumentiert eine Verkehrskontrolle","rp"],["festnahme","Dokumentiert eine Festnahme","rp"],["haftbefehl","Erstellt einen Haftbefehl","rp"],["akten","Erstellt einen Akteneintrag","rp"],["kennzeichen","Prüft ein Kennzeichen","rp"],["fahrzeug","Meldet ein Fahrzeug","rp"],["personensuche","Meldet eine Personensuche","rp"],["sperrzone","Meldet eine Sperrzone","rp"],["aufhebung","Hebt eine Sperrzone auf","rp"],["ticket","Erstellt ein Support-Ticket","rp"],["ticket_close","Schließt ein Ticket","mod"],["ticket_add","Fügt einen Nutzer zum Ticket hinzu","mod"],["ticket_remove","Entfernt einen Nutzer aus dem Ticket","mod"],["support","Ruft Support auf","public"],["feedback","Sendet Feedback","public"],["report","Meldet einen Vorfall","public"],["suggestion","Sendet einen Vorschlag","public"],["regelwerk","Zeigt das Regelwerk","public"],["regeln","Zeigt die Serverregeln","public"],["team","Zeigt das Team","public"],["bewerbung","Startet eine Bewerbung","public"],["bewerbung_status","Zeigt Bewerbungsstatus","public"],["kuendigung","Meldet eine Kündigung","rp"],["fraktion","Zeigt Fraktionsinfos","public"],["fraktion_join","Meldet Fraktionsbeitritt","rp"],["fraktion_leave","Meldet Fraktionsaustritt","rp"],["ankündigung","Sendet eine RP-Ankündigung","admin"],["giveaway","Startet ein Gewinnspiel","admin"],["giveaway_end","Beendet ein Gewinnspiel","admin"],["remind","Erstellt eine Erinnerung","public"],["poll_end","Beendet eine Abstimmung","mod"],["serverstats","Zeigt Serverstatistiken","public"],["uptime","Zeigt die Laufzeit","public"],["botinfo","Zeigt Botinformationen","public"],["supporter","Zeigt Supporterinfos","public"],["status","Zeigt den RP-Status","public"],["setup","Zeigt die Einrichtungshilfe","admin"]];
const permissionMap={mod:PermissionFlagsBits.ManageMessages,admin:PermissionFlagsBits.ManageGuild};
const commands=commandRows.map(([name,description,access])=>{
  const c=new SlashCommandBuilder().setName(name).setDescription(description);
  if(["energie"].includes(name)) c.addStringOption(o=>o.setName("modus").setDescription("Energiemodus").setRequired(true).addChoices({name:"Extremer Sparmodus",value:"saver"},{name:"Normal",value:"normal"},{name:"Höchstleistung",value:"performance"}));
  else if(["clear"].includes(name)) c.addIntegerOption(o=>o.setName("anzahl").setDescription("1 bis 100").setMinValue(1).setMaxValue(100).setRequired(true));
  else if(["kick","ban","unban","timeout","untimeout","warn","warnclear","userinfo","avatar","banner","role_add","role_remove","ticket_add","ticket_remove"].includes(name)) {
    c.addUserOption(o=>o.setName("nutzer").setDescription("Betroffener Nutzer").setRequired(["kick","ban","unban","timeout","untimeout","warn","role_add","role_remove"].includes(name)));
    if(["timeout"].includes(name)) c.addIntegerOption(o=>o.setName("minuten").setDescription("Dauer in Minuten").setMinValue(1).setMaxValue(40320).setRequired(true));
    if(["warn"].includes(name)) c.addStringOption(o=>o.setName("grund").setDescription("Grund").setRequired(true));
  } else if(["role_info"].includes(name)) c.addRoleOption(o=>o.setName("rolle").setDescription("Rolle").setRequired(true));
  else if(["lock","unlock","slowmode","channel_info"].includes(name)) c.addChannelOption(o=>o.setName("kanal").setDescription("Kanal"));
  if(!["ping","help","botstatus","energie","serverinfo","userinfo","avatar","banner","member_count","emoji_list","invite","role_info","channel_info","regelwerk","regeln","team","fraktion","serverstats","uptime","botinfo","supporter","status","setup","dienstliste"].includes(name)) c.addStringOption(o=>o.setName("text").setDescription("Zusätzliche Angaben").setMaxLength(1000));
  if(permissionMap[access]) c.setDefaultMemberPermissions(permissionMap[access]);
  return c.toJSON();
});

const client=new Client({intents:[GatewayIntentBits.Guilds,GatewayIntentBits.GuildMembers,GatewayIntentBits.GuildMessages]});
client.once("ready",async()=>{
  console.log("Eingeloggt als "+client.user.tag);
  try { const rest=new REST({version:"10"}).setToken(token); const body=commands;
    if(clientId&&guildId) await rest.put(Routes.applicationGuildCommands(clientId,guildId),{body});
    else if(clientId) await rest.put(Routes.applicationCommands(clientId),{body});
    console.log(commands.length+" Slash-Commands registriert");
  } catch(e){console.error("Command-Registrierung:",e.message);}
});
client.on("interactionCreate",async i=>{
  if(!i.isChatInputCommand()) return;
  const name=i.commandName, user=i.options.getUser("nutzer"), details=i.options.getString("text");
  try {
    if(name==="ping") return i.reply("Pong! "+client.ws.ping+" ms");
    if(name==="help") return i.reply({embeds:[new EmbedBuilder().setColor(0x2878d0).setTitle("Heilbronn Roleplay | "+commands.length+" Befehle").setDescription(commandRows.map(x=>"/"+x[0]+" · "+x[1]).join("\n").slice(0,4000))],ephemeral:true});
    if(name==="botstatus"||name==="botinfo"||name==="serverstats"||name==="uptime") return i.reply({embeds:[new EmbedBuilder().setColor(0x2878d0).setTitle("Bot Status").addFields({name:"Ping",value:client.ws.ping+" ms",inline:true},{name:"RAM",value:(process.memoryUsage().rss/1048576).toFixed(1)+" MB",inline:true},{name:"Server",value:String(client.guilds.cache.size),inline:true},{name:"Laufzeit",value:Math.floor((Date.now()-startedAt)/3600000)+" h",inline:true},{name:"Energiemodus",value:energyMode,inline:true})],ephemeral:true});
    if(name==="energie"){energyMode=i.options.getString("modus",true);return i.reply("Energiemodus geändert: **"+energyMode+"**. Das ändert Bot-interne Aktivität, nicht das RAM-Limit deines Hosters.");}
    if(name==="serverinfo"||name==="member_count") return i.reply("**"+i.guild.name+"** · "+i.guild.memberCount+" Mitglieder · "+i.guild.channels.cache.size+" Kanäle");
    if(name==="userinfo"||name==="avatar"||name==="banner"){const u=user||i.user;if(name==="avatar")return i.reply(u.displayAvatarURL({size:1024}));if(name==="banner"){const full=await client.users.fetch(u.id,{force:true});return i.reply(full.bannerURL({size:1024})||"Dieser Nutzer hat kein Profilbanner.");}return i.reply("**"+u.tag+"** · ID "+u.id+" · Account seit "+u.createdAt.toLocaleDateString("de-DE"));}
    if(name==="clear"){const n=i.options.getInteger("anzahl",true);await i.channel.bulkDelete(n,true);return i.reply({content:n+" Nachrichten gelöscht",ephemeral:true});}
    if(["kick","ban","timeout","untimeout","warn","warnclear"].includes(name)){const target=await i.guild.members.fetch(user.id);if(name==="kick")await target.kick(details||"Moderation");if(name==="ban")await target.ban({reason:details||"Moderation"});if(name==="unban"){await i.guild.members.unban(user.id,details||"Moderation");}if(name==="timeout")await target.timeout(i.options.getInteger("minuten",true)*60000,details||"Moderation");if(name==="untimeout")await target.timeout(null);if(name==="warn"){const a=warnings.get(user.id)||[];a.push({reason:i.options.getString("grund",true),by:i.user.tag,at:Date.now()});warnings.set(user.id,a);}if(name==="warnclear")warnings.delete(user.id);return i.reply({content:"Aktion ausgeführt: "+name+" · "+user.tag,ephemeral:true});}
    if(name==="say")return i.reply({content:details||" ",allowedMentions:{parse:[]}});
    if(name==="announce"||name==="ankündigung"||name==="einsatz"||name==="notruf"||name==="funk"||name==="report"||name==="feedback"||name==="suggestion"||name==="poll"||name==="giveaway")return i.reply({embeds:[new EmbedBuilder().setColor(name==="notruf"?0xd93030:0x2878d0).setTitle(name.replaceAll("_"," ").toUpperCase()).setDescription(details||"Keine weiteren Angaben").setFooter({text:"Gemeldet von "+i.user.tag})]});
    if(name==="dienst"){const old=activeDuties.get(i.user.id);if(old){activeDuties.delete(i.user.id);return i.reply("Dienst beendet.");}activeDuties.set(i.user.id,{user:i.user.tag,since:Date.now()});return i.reply("Dienst angemeldet.");}
    if(name==="dienstliste")return i.reply(activeDuties.size?Array.from(activeDuties.values()).map(x=>x.user).join("\n"):"Aktuell ist niemand im Dienst.");
    if(name==="lock"||name==="unlock"){const ch=i.options.getChannel("kanal")||i.channel;await ch.permissionOverwrites.edit(i.guild.roles.everyone,{SendMessages:name==="unlock"?null:false});return i.reply("Kanal "+(name==="lock"?"gesperrt":"entsperrt")+": "+ch);}
    if(name==="slowmode"){const ch=i.options.getChannel("kanal")||i.channel;const seconds=Number((details||"5").match(/\d+/)?.[0]||5);await ch.setRateLimitPerUser(Math.min(21600,seconds));return i.reply("Slowmode auf "+Math.min(21600,seconds)+" Sekunden gesetzt.");}
    if(name==="ticket")return i.reply({content:"Ticket-Anfrage aufgenommen. Für automatische Ticketkanäle konfiguriere TICKET_CATEGORY_ID und SUPPORT_ROLE_ID.",ephemeral:true});
    if(name==="invite")return i.reply("https://discord.com/oauth2/authorize?client_id="+clientId+"&scope=bot%20applications.commands&permissions=8");
    if(name==="setup")return i.reply({content:"Setup: Botrechte prüfen, Rollen und Kanäle einrichten und .env Variablen setzen. Details stehen in README.md.",ephemeral:true});
    if(name==="regelwerk"||name==="regeln")return i.reply("Bitte lies das offizielle Regelwerk von Heilbronn Roleplay im dafür vorgesehenen Discord-Kanal.");
    if(name==="status"||name==="funkstatus")return i.reply("RP-Systemstatus: einsatzbereit.");
    const label=name.replaceAll("_"," ").toUpperCase();
    return i.reply({embeds:[new EmbedBuilder().setColor(0x2878d0).setTitle(label).setDescription(details||"Vorgang erfasst. Ergänze bei Bedarf weitere Angaben.").setFooter({text:"Heilbronn Roleplay · "+i.user.tag})]});
  }catch(e){console.error("Interaction "+name,e);const msg="Aktion fehlgeschlagen. Prüfe Botrechte und Optionen.";if(i.replied||i.deferred)await i.followUp({content:msg,ephemeral:true});else await i.reply({content:msg,ephemeral:true});}
});
client.login(token);
