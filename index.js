const { Client, GatewayIntentBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const fs = require('fs');

const TOKEN = process.env.TOKEN;
const CLIENT_ID = '1485672989340078160';
const GUILD_ID = '1484527189276889160';

const client = new Client({
  intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMembers]
});

let eloData = {};
if (fs.existsSync('elo.json')) {
  eloData = JSON.parse(fs.readFileSync('elo.json'));
}

function getRank(elo) {
  if (elo >= 900) return "Kodarch";
  if (elo >= 700) return "Leviathan";
  if (elo >= 600) return "Elite";
  if (elo >= 500) return "Champion";
  if (elo >= 400) return "Master";
  if (elo >= 300) return "Guardian";
  if (elo >= 200) return "Gold";
  if (elo >= 100) return "Silver";
  if (elo >= 0) return "Bronze";
  return null;
}

const commands = [
  new SlashCommandBuilder()
    .setName('elo')
    .setDescription('Set ELO for a user')
    .addUserOption(option =>
      option.setName('user').setDescription('User').setRequired(true))
    .addIntegerOption(option =>
      option.setName('amount').setDescription('ELO').setRequired(true))
];

const rest = new REST({ version: '10' }).setToken(TOKEN);

(async () => {
  await rest.put(
    Routes.applicationGuildCommands(CLIENT_ID, GUILD_ID),
    { body: commands }
  );
  console.log('Slash command registered');
})();

client.on('ready', () => {
  console.log(`Logged in as ${client.user.tag}`);
});

client.on('interactionCreate', async interaction => {
  if (!interaction.isChatInputCommand()) return;

  if (interaction.commandName === 'elo') {
    const user = interaction.options.getUser('user');
    const amount = interaction.options.getInteger('amount');

    eloData[user.id] = amount;
    fs.writeFileSync('elo.json', JSON.stringify(eloData, null, 2));

    const member = await interaction.guild.members.fetch(user.id);
    const rank = getRank(amount);

    const ranks = ["Bronze", "Silver", "Gold"];

    for (let r of ranks) {
      const role = interaction.guild.roles.cache.find(role => role.name === r);
      if (role && member.roles.cache.has(role.id)) {
        await member.roles.remove(role);
      }
    }

    if (rank) {
      const role = interaction.guild.roles.cache.find(role => role.name === rank);
      if (role) await member.roles.add(role);
    }

    await interaction.reply(`${user.username} now has ${amount} ELO (${rank || "Unranked"})`);
  }
});

client.login(TOKEN);