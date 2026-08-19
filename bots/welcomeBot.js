const { Client, GatewayIntentBits, EmbedBuilder } = require('discord.js');

function runWelcomeBot() {
    const TOKEN = process.env.TOKEN_WELCOME;
    if (!TOKEN) return console.error("❌ TOKEN_WELCOME is not defined in .env");

    const WELCOME_CHANNEL_ID = process.env.WELCOME_CHANNEL_ID || "1539601241494134925";
    const WELCOME_BANNER_URL = process.env.WELCOME_BANNER_URL;

    const client = new Client({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMembers
        ]
    });

    client.once('ready', () => {
        console.log(`👋 [Welcome Bot] Online: ${client.user.tag}`);
    });

    client.on('guildMemberAdd', async (member) => {
        const welcomeChannel = member.guild.channels.cache.get(WELCOME_CHANNEL_ID) || 
                               await member.guild.channels.fetch(WELCOME_CHANNEL_ID).catch(() => null);
        
        if (!welcomeChannel) {
            console.error(`Welcome channel ${WELCOME_CHANNEL_ID} not found.`);
            return;
        }

        const embed = new EmbedBuilder()
            .setColor(0xffffff)
            .setDescription(
                `• **أهلاً بك** ${member}\n` +
                `• **RAKHA STORE ✦**\n` +
                `• **العضو رقم** ${member.guild.memberCount}`
            )
            .setImage(WELCOME_BANNER_URL);

        await welcomeChannel.send({ embeds: [embed] }).catch(console.error);
    });

    client.login(TOKEN);
}

module.exports = runWelcomeBot;
