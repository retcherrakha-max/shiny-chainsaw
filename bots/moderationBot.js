const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, REST, Routes, SlashCommandBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

function runModerationBot() {
    const TOKEN = process.env.TOKEN_COMMANDS;
    if (!TOKEN) return console.error("❌ TOKEN_COMMANDS is not defined in .env");

    const client = new Client({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.MessageContent,
            GatewayIntentBits.GuildMembers,
            GatewayIntentBits.DirectMessages
        ]
    });

    const OWNER_ID = process.env.OWNER_ID;
    const coOwnerId = process.env.CO_OWNER_ID;
    const allowedRoleId = process.env.ALLOWED_ROLE_ID;
    const STAFF_ROLES = ["1327651831127474186", "1330589821776826429", "1490065113909039134"];
    const TICKET_IMAGE_URL = process.env.TICKET_IMAGE_URL;

    // Data files
    const giveawaysFile = path.join(__dirname, '../giveaways.json');
    const keysFile = path.join(__dirname, '../keys.json');

    function loadGiveaways() {
        try {
            if (fs.existsSync(giveawaysFile)) return JSON.parse(fs.readFileSync(giveawaysFile, 'utf8'));
        } catch (e) { console.error('Error loading giveaways:', e); }
        return [];
    }

    function saveGiveaways(giveaways) {
        try {
            fs.writeFileSync(giveawaysFile, JSON.stringify(giveaways, null, 2));
            return true;
        } catch (e) { console.error('Error saving giveaways:', e); return false; }
    }

    async function checkGiveaways() {
        try {
            const giveaways = loadGiveaways();
            const now = Math.floor(Date.now() / 1000);
            let changed = false;

            for (const giveaway of giveaways) {
                if (!giveaway.ended && giveaway.endTimestamp <= now) {
                    giveaway.ended = true;
                    changed = true;

                    const channel = await client.channels.fetch(giveaway.channelId).catch(() => null);
                    if (channel) {
                        const message = await channel.messages.fetch(giveaway.messageId).catch(() => null);
                        const participants = giveaway.participants || [];
                        const winners = [];
                        const winnersCount = Math.min(giveaway.winnersCount, participants.length);

                        if (participants.length > 0 && winnersCount > 0) {
                            const shuffled = [...participants].sort(() => 0.5 - Math.random());
                            winners.push(...shuffled.slice(0, winnersCount));
                        }

                        const winnersText = winners.length > 0 ? winners.map(w => `<@${w}>`).join(', ') : 'لا يوجد مشاركين كافيين';

                        if (message && message.embeds[0]) {
                            const oldEmbed = message.embeds[0];
                            const endedEmbed = EmbedBuilder.from(oldEmbed)
                                .setDescription(
                                    `**RAKHA SYSTEM BOT | GIVEAWAY**\n` +
                                    `**BY:** <@${giveaway.hostedBy}>\n\n` +
                                    `**🎁 Prize:** ${giveaway.prize}\n` +
                                    `**⏳ Duration:** ${giveaway.days} days\n` +
                                    `**🏁 Status:** Ended\n` +
                                    `**🏆 Winners:** ${winnersText}`
                                )
                                .setColor(0x36393f);
                            await message.edit({ embeds: [endedEmbed], components: [] }).catch(console.error);
                        }

                        if (winners.length > 0) {
                            await channel.send({ content: `🎉 **تهانينا للفائزين في مسابقة ${giveaway.prize}!**\n${winnersText}` }).catch(console.error);
                        } else {
                            await channel.send({ content: `🏁 **انتهت مسابقة ${giveaway.prize} بدون مشاركين.**` }).catch(console.error);
                        }
                    }
                }
            }
            if (changed) saveGiveaways(giveaways);
        } catch (error) { console.error('Error checking giveaways:', error); }
    }

    client.once('ready', async () => {
        const commands = [
            new SlashCommandBuilder().setName('give-rule').setDescription('إعطاء رتبة لعضو').addUserOption(o => o.setName('user').setDescription('العضو المراد إعطاؤه الرتبة').setRequired(true)).addRoleOption(o => o.setName('role').setDescription('الرتبة المراد إعطاؤها').setRequired(true)),
            new SlashCommandBuilder().setName('kick').setDescription('طرد عضو من السيرفر').addUserOption(o => o.setName('user').setDescription('العضو المراد طرده').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('السبب').setRequired(false)),
            new SlashCommandBuilder().setName('ban').setDescription('حظر عضو من السيرفر').addUserOption(o => o.setName('user').setDescription('العضو المراد حظره').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('السبب').setRequired(false)),
            new SlashCommandBuilder().setName('unban').setDescription('إلغاء حظر عضو من السيرفر').addStringOption(o => o.setName('user_id').setDescription('آيدي العضو المراد إلغاء حظره').setRequired(true)),
            new SlashCommandBuilder().setName('delete').setDescription('مسح عدد معين من الرسائل').addIntegerOption(o => o.setName('amount').setDescription('عدد الرسائل المراد حذفها (1-100)').setRequired(true)),
            new SlashCommandBuilder().setName('timeout').setDescription('إسكات عضو لفترة محددة').addUserOption(o => o.setName('user').setDescription('العضو المراد إسكاته').setRequired(true)).addIntegerOption(o => o.setName('duration').setDescription('المدة بالدقائق').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('السبب').setRequired(false)),
            new SlashCommandBuilder().setName('untimeout').setDescription('إلغاء إسكات عضو').addUserOption(o => o.setName('user').setDescription('العضو المراد إلغاء إسكاته').setRequired(true)),
            new SlashCommandBuilder().setName('user').setDescription('عرض معلومات عضو').addUserOption(o => o.setName('user').setDescription('العضو المراد عرض معلوماته').setRequired(false)),
            new SlashCommandBuilder().setName('avatar').setDescription('عرض الصورة الرمزية لعضو').addUserOption(o => o.setName('user').setDescription('العضو المراد عرض صورته').setRequired(false)),
            new SlashCommandBuilder().setName('sharawy').setDescription('رابط سيرفر شعراوي'),
            new SlashCommandBuilder().setName('mo').setDescription('رابط سيرفر مو (v3bu)'),
            new SlashCommandBuilder().setName('giveaway').setDescription('إنشاء مسابقة جديدة (Giveaway)').addStringOption(o => o.setName('prize').setDescription('الجائزة').setRequired(true)).addIntegerOption(o => o.setName('days').setDescription('عدد الأيام للمسابقة').setRequired(true).setMinValue(1)).addIntegerOption(o => o.setName('winners').setDescription('عدد الفائزين').setRequired(true).setMinValue(1)).addUserOption(o => o.setName('from').setDescription('مقدم المسابقة (بواسطة)').setRequired(false)),
            new SlashCommandBuilder().setName('عقوبه').setDescription('تطبيق عقوبة على عضو (RAKHA SYSTEM BOT)').addUserOption(o => o.setName('user').setDescription('العضو المراد معاقبته').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('السبب').setRequired(true)).addStringOption(o => o.setName('duration').setDescription('الوقت / المدة').setRequired(true)),
            new SlashCommandBuilder().setName('تحذير').setDescription('إرسال تحذير لعضو (RAKHA SYSTEM BOT)').addUserOption(o => o.setName('user').setDescription('العضو المراد تحذيره').setRequired(true)).addStringOption(o => o.setName('reason').setDescription('السبب').setRequired(true)).addStringOption(o => o.setName('notes').setDescription('كلام ليه').setRequired(true)).addIntegerOption(o => o.setName('count').setDescription('عدد التحذيرات').setRequired(true)),
            new SlashCommandBuilder().setName('سبوفر').setDescription('عرض عدد الكيات المتبقية في perm spoofer'),
            new SlashCommandBuilder().setName('keyadd').setDescription('Generate a new RAKHA TWEAKS lifetime secure key'),
            new SlashCommandBuilder().setName('generate').setDescription('إنشاء مفتاح تفعيل لبرنامج Rakha Store لعضو ديسكورد').addUserOption(o => o.setName('user').setDescription('العضو الذي اشترى البرنامج').setRequired(true))
        ];

        const rest = new REST({ version: '10' }).setToken(TOKEN);
        await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
        console.log(`🛡️ [Moderation & Commands Bot] Online: ${client.user.tag}`);

        setInterval(checkGiveaways, 15 * 1000);
    });

    client.on('interactionCreate', async (interaction) => {
        const isCoOwner = interaction.member?.id === coOwnerId || interaction.member?.roles.cache.has(coOwnerId);
        const hasAllowedRole = interaction.member?.roles.cache.has(allowedRoleId);
        const hasAccess = isCoOwner || hasAllowedRole;

        if (interaction.isChatInputCommand()) {
            if (interaction.commandName === 'generate') {
                await interaction.deferReply().catch(() => {});

                if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator) && interaction.user.id !== OWNER_ID && !hasAccess) {
                    return interaction.editReply({ content: "❌ لا تملك صلاحية استخدام هذا الأمر!" });
                }

                const targetUser = interaction.options.getUser('user');
                const part1 = Math.random().toString(36).substring(2, 6).toUpperCase();
                const part2 = Math.random().toString(36).substring(2, 6).toUpperCase();
                const part3 = Math.random().toString(36).substring(2, 6).toUpperCase();
                const newKey = `RAKHA-${part1}-${part2}-${part3}`;
                
                const avatarUrl = targetUser.displayAvatarURL({ extension: 'png', size: 256 });
                const discordUsername = targetUser.username;

                // Save to Rakha Store Name Changer licenses.json across multiple paths
                const appJsonPaths = [
                    'C:\\Users\\mnhbv\\Desktop\\Rakha Store Name Changer\\licenses.json',
                    'C:\\Users\\mnhbv\\Desktop\\Rakha Store Name Changer\\winrar\\licenses.json',
                    path.join(process.env.LOCALAPPDATA || 'C:\\Users\\mnhbv\\AppData\\Local', 'RakhaStore', 'licenses.json')
                ];

                for (const jsonPath of appJsonPaths) {
                    let licensesDict = {};
                    try {
                        const dir = path.dirname(jsonPath);
                        if (!fs.existsSync(dir)) fs.mkdirSync(dir, { recursive: true });
                        if (fs.existsSync(jsonPath)) {
                            licensesDict = JSON.parse(fs.readFileSync(jsonPath, 'utf8'));
                        }
                    } catch (err) {}

                    licensesDict[newKey] = {
                        discord_username: discordUsername,
                        discord_id: targetUser.id,
                        avatar_url: avatarUrl,
                        created_at: new Date().toISOString()
                    };

                    try {
                        fs.writeFileSync(jsonPath, JSON.stringify(licensesDict, null, 4), 'utf8');
                    } catch (err) {}
                }

                let dmSent = false;
                try {
                    const dmEmbed = new EmbedBuilder()
                        .setTitle("🎉 Your Rakha Store License Key")
                        .setDescription("Thank you for purchasing **Rakha Store Name Changer**!")
                        .setColor(0x2ecc71)
                        .addFields(
                            { name: "🔑 License Key", value: `\`\`\`\n${newKey}\n\`\`\``, inline: false },
                            { name: "👤 Buyer", value: `${discordUsername}`, inline: true }
                        )
                        .setThumbnail(avatarUrl)
                        .setFooter({ text: "Paste this key at the top of the Rakha Store application to activate!" });

                    await targetUser.send({ embeds: [dmEmbed] });
                    dmSent = true;
                } catch (e) {
                    dmSent = false;
                }

                const respEmbed = new EmbedBuilder()
                    .setTitle("✅ License Key Generated Successfully")
                    .setColor(0x2ecc71)
                    .addFields(
                        { name: "👤 Buyer", value: `${targetUser}`, inline: true },
                        { name: "🔑 License Key", value: `\`${newKey}\``, inline: true },
                        { name: "📩 DM Status", value: dmSent ? "Sent via DM" : "⚠️ Could not DM (User DMs closed)", inline: false }
                    )
                    .setTimestamp();

                return interaction.editReply({ embeds: [respEmbed] });
            }

            if (interaction.commandName === 'عقوبه') {
                if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers) && !interaction.member.roles.cache.some(r => STAFF_ROLES.includes(r.id)) && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية استخدام هذا الأمر!", ephemeral: true });
                }
                const targetUser = interaction.options.getUser('user');
                const reason = interaction.options.getString('reason');
                const duration = interaction.options.getString('duration');
                const embed = new EmbedBuilder()
                    .setAuthor({ name: "RAKHA SYSTEM BOT", iconURL: interaction.guild?.iconURL({ dynamic: true }) || client.user.displayAvatarURL() })
                    .setTitle("✅ تم تحديث إعدادات العقوبة")
                    .setColor(0xffffff)
                    .addFields(
                        { name: 'المدة', value: `\`${duration}\``, inline: true },
                        { name: 'العقوبة', value: `${reason}`, inline: true },
                        { name: 'العضو', value: `${targetUser}`, inline: true },
                        { name: 'بواسطة', value: `${interaction.user}`, inline: true }
                    )
                    .setFooter({ text: `RAKHA SYSTEM BOT`, iconURL: client.user.displayAvatarURL() })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed] });
            }

            if (interaction.commandName === 'تحذير') {
                if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers) && !interaction.member.roles.cache.some(r => STAFF_ROLES.includes(r.id)) && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية استخدام هذا الأمر!", ephemeral: true });
                }
                const targetUser = interaction.options.getUser('user');
                const reason = interaction.options.getString('reason');
                const notes = interaction.options.getString('notes');
                const count = interaction.options.getInteger('count');
                const embed = new EmbedBuilder()
                    .setAuthor({ name: "RAKHA SYSTEM BOT", iconURL: interaction.guild?.iconURL({ dynamic: true }) || client.user.displayAvatarURL() })
                    .setTitle("⚠️ تم تسجيل التحذير")
                    .setColor(0xffffff)
                    .addFields(
                        { name: 'عدد التحذيرات', value: `\`${count}\``, inline: true },
                        { name: 'السبب', value: `${reason}`, inline: true },
                        { name: 'كلام له', value: `${notes}`, inline: true },
                        { name: 'العضو', value: `${targetUser}`, inline: true },
                        { name: 'بواسطة', value: `${interaction.user}`, inline: true }
                    )
                    .setFooter({ text: `RAKHA SYSTEM BOT`, iconURL: client.user.displayAvatarURL() })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed] });
            }

            if (interaction.commandName === 'سبوفر') {
                const embed = new EmbedBuilder()
                    .setAuthor({ name: "RAKHA SYSTEM BOT", iconURL: interaction.guild?.iconURL({ dynamic: true }) || client.user.displayAvatarURL() })
                    .setTitle("🛡️ Perm Spoofer Keys")
                    .setColor(0xffffff)
                    .setDescription("الكيات الموجوده في https://discord.com/channels/1327651831060369519/1532190130264211543 هي ١٠٠")
                    .setFooter({ text: `RAKHA SYSTEM BOT`, iconURL: client.user.displayAvatarURL() })
                    .setTimestamp();
                return interaction.reply({ embeds: [embed] });
            }

            if (interaction.commandName === 'keyadd') {
                if (interaction.channelId !== '1535436885722271825') {
                    return interaction.reply({ content: "❌ هذا الأمر يُستخدم داخل روم المولد المخصص فقط!", ephemeral: true });
                }
                if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator) && interaction.user.id !== OWNER_ID && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية استخدام هذا الأمر!", ephemeral: true });
                }

                let keysData = [];
                try {
                    if (fs.existsSync(keysFile)) keysData = JSON.parse(fs.readFileSync(keysFile, 'utf8'));
                } catch (err) { console.error("Error reading keys.json:", err); }

                const availableKeyObj = keysData.find(k => k.status === 'enabled' && k.used === false);
                if (!availableKeyObj) {
                    return interaction.reply({ content: "❌ عذراً، لا توجد كيات متاحة وغير مستخدمة حالياً!", ephemeral: true });
                }

                availableKeyObj.used = true;
                try {
                    fs.writeFileSync(keysFile, JSON.stringify(keysData, null, 2), 'utf8');
                } catch (err) { console.error("Error writing keys.json:", err); }

                const generatedKey = availableKeyObj.key;
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId(`disable_key_${generatedKey}`).setLabel('disable key').setStyle(ButtonStyle.Danger),
                    new ButtonBuilder().setCustomId(`enable_key_${generatedKey}`).setLabel('enable key').setStyle(ButtonStyle.Success)
                );

                return interaction.reply({
                    content: `🔑 **RAKHA TWEAKS KEY GENERATED SECCSESSFULLY**\n\n\`${generatedKey}\``,
                    components: [row]
                });
            }

            if (interaction.commandName === 'give-rule') {
                if (!interaction.member.permissions.has(PermissionFlagsBits.ManageRoles) && !interaction.member.roles.cache.some(r => STAFF_ROLES.includes(r.id)) && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية إعطاء الرتب!", ephemeral: true });
                }
                const user = interaction.options.getUser('user');
                const role = interaction.options.getRole('role');
                const member = await interaction.guild.members.fetch(user.id).catch(() => null);
                if (!member) return interaction.reply({ content: "❌ لم يتم العثور على العضو.", ephemeral: true });
                try {
                    await member.roles.add(role);
                    return interaction.reply({ content: `✅ بنجاح تم إعطاء الرتبة **${role.name}** إلى **${user.username}**` });
                } catch (error) {
                    return interaction.reply({ content: "❌ حدث خطأ، تأكد أن رتبة البوت أعلى من الرتبة المراد إعطاؤها.", ephemeral: true });
                }
            }

            if (interaction.commandName === 'kick') {
                if (!interaction.member.permissions.has(PermissionFlagsBits.KickMembers) && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية طرد الأعضاء!", ephemeral: true });
                }
                const user = interaction.options.getUser('user');
                const reason = interaction.options.getString('reason') || 'لا يوجد سبب';
                const member = await interaction.guild.members.fetch(user.id).catch(() => null);
                if (!member) return interaction.reply({ content: "❌ لم يتم العثور على هذا العضو في السيرفر.", ephemeral: true });
                if (!member.kickable) return interaction.reply({ content: "❌ لا يمكنني طرد هذا العضو.", ephemeral: true });
                await member.kick(reason).catch(console.error);
                return interaction.reply({ content: `✅ تم طرد **${user.username}** بنجاح.` });
            }

            if (interaction.commandName === 'ban') {
                if (!interaction.member.permissions.has(PermissionFlagsBits.BanMembers) && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية حظر الأعضاء!", ephemeral: true });
                }
                const user = interaction.options.getUser('user');
                const reason = interaction.options.getString('reason') || 'لا يوجد سبب';
                const member = await interaction.guild.members.fetch(user.id).catch(() => null);
                if (!member) {
                    try {
                        await interaction.guild.bans.create(user.id, { reason });
                        return interaction.reply({ content: `✅ تم حظر **${user.username}** بنجاح.` });
                    } catch (error) {
                        return interaction.reply({ content: "❌ فشل حظر العضو.", ephemeral: true });
                    }
                }
                if (!member.bannable) return interaction.reply({ content: "❌ لا يمكنني حظر هذا العضو.", ephemeral: true });
                await member.ban({ reason }).catch(console.error);
                return interaction.reply({ content: `✅ تم حظر **${user.username}** بنجاح.` });
            }

            if (interaction.commandName === 'unban') {
                if (!interaction.member.permissions.has(PermissionFlagsBits.BanMembers) && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية إلغاء حظر الأعضاء!", ephemeral: true });
                }
                const userId = interaction.options.getString('user_id');
                try {
                    await interaction.guild.members.unban(userId);
                    return interaction.reply({ content: `✅ تم إلغاء حظر العضو ذو الآيدي **${userId}** بنجاح.` });
                } catch (error) {
                    return interaction.reply({ content: "❌ فشل إلغاء الحظر، تأكد أن الآيدي صحيح أو أن العضو محظور بالفعل.", ephemeral: true });
                }
            }

            if (interaction.commandName === 'delete') {
                if (!interaction.member.permissions.has(PermissionFlagsBits.ManageMessages) && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية مسح الرسائل!", ephemeral: true });
                }
                const amount = interaction.options.getInteger('amount');
                if (amount < 1 || amount > 100) return interaction.reply({ content: "❌ يجب اختيار عدد بين 1 و 100.", ephemeral: true });
                try {
                    const deleted = await interaction.channel.bulkDelete(amount, true);
                    return interaction.reply({ content: `✅ تم مسح **${deleted.size}** رسالة بنجاح.`, ephemeral: true });
                } catch (error) {
                    console.error(error);
                    return interaction.reply({ content: "❌ حدث خطأ أثناء محاولة مسح الرسائل.", ephemeral: true });
                }
            }

            if (interaction.commandName === 'timeout') {
                if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers) && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية إسكات الأعضاء!", ephemeral: true });
                }
                const user = interaction.options.getUser('user');
                const duration = interaction.options.getInteger('duration');
                const reason = interaction.options.getString('reason') || 'لا يوجد سبب';
                const member = await interaction.guild.members.fetch(user.id).catch(() => null);
                if (!member) return interaction.reply({ content: "❌ لم يتم العثور على هذا العضو.", ephemeral: true });
                try {
                    await member.timeout(duration * 60 * 1000, reason);
                    return interaction.reply({ content: `✅ تم إسكات **${user.username}** لمدة **${duration}** دقيقة بنجاح.` });
                } catch (error) {
                    console.error(error);
                    return interaction.reply({ content: "❌ فشل إسكات هذا العضو. تأكد من رتبة البوت وصلاحياته.", ephemeral: true });
                }
            }

            if (interaction.commandName === 'untimeout') {
                if (!interaction.member.permissions.has(PermissionFlagsBits.ModerateMembers) && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية إدارة إسكات الأعضاء!", ephemeral: true });
                }
                const user = interaction.options.getUser('user');
                const member = await interaction.guild.members.fetch(user.id).catch(() => null);
                if (!member) return interaction.reply({ content: "❌ لم يتم العثور على هذا العضو.", ephemeral: true });
                try {
                    await member.timeout(null);
                    return interaction.reply({ content: `✅ تم إلغاء إسكات **${user.username}** بنجاح.` });
                } catch (error) {
                    console.error(error);
                    return interaction.reply({ content: "❌ فشل إلغاء إسكات هذا العضو.", ephemeral: true });
                }
            }

            if (interaction.commandName === 'user') {
                const user = interaction.options.getUser('user') || interaction.user;
                const member = await interaction.guild.members.fetch(user.id).catch(() => null);
                const embed = new EmbedBuilder()
                    .setTitle(`RAKHA SYSTEM BOT | معلومات العضو: ${user.username}`)
                    .setThumbnail(user.displayAvatarURL({ dynamic: true }))
                    .setColor(0xffffff)
                    .addFields(
                        { name: 'الاسم الكامل:', value: user.tag, inline: true },
                        { name: 'الآيدي (ID):', value: user.id, inline: true },
                        { name: 'تاريخ إنشاء الحساب:', value: `<t:${Math.floor(user.createdTimestamp / 1000)}:R>`, inline: true }
                    );
                if (member) {
                    embed.addFields(
                        { name: 'تاريخ الانضمام للسيرفر:', value: `<t:${Math.floor(member.joinedTimestamp / 1000)}:R>`, inline: true },
                        { name: 'أعلى رتبة لديه:', value: `${member.roles.highest}`, inline: true }
                    );
                }
                return interaction.reply({ embeds: [embed] });
            }

            if (interaction.commandName === 'avatar') {
                const user = interaction.options.getUser('user') || interaction.user;
                const embed = new EmbedBuilder()
                    .setTitle(`RAKHA SYSTEM BOT | الصورة الرمزية لـ ${user.username}`)
                    .setImage(user.displayAvatarURL({ dynamic: true, size: 1024 }))
                    .setColor(0xffffff);
                return interaction.reply({ embeds: [embed] });
            }

            if (interaction.commandName === 'sharawy') {
                const userId = "1096451343687893093";
                const user = await client.users.fetch(userId).catch(() => null);
                const embed = new EmbedBuilder()
                    .setTitle('✦ RAKHA SYSTEM BOT | سيرفر شعراوي ✦')
                    .setDescription(`• **المطور:** <@${userId}>\n• **عنه:** Best tweaker and spoofers\n\n• **رابط السيرفر:** https://discord.gg/mPqjZnrXbU`)
                    .setColor(0xffffff)
                    .setImage(TICKET_IMAGE_URL);
                if (user) embed.setThumbnail(user.displayAvatarURL({ dynamic: true }));
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setLabel('Join Server | دخول السيرفر').setStyle(ButtonStyle.Link).setURL('https://discord.gg/mPqjZnrXbU')
                );
                return interaction.reply({ embeds: [embed], components: [row] });
            }

            if (interaction.commandName === 'mo') {
                const moMember = interaction.guild?.members.cache.find(m => m.user.username.toLowerCase().includes('v3bu')) || null;
                const embed = new EmbedBuilder()
                    .setTitle('✦ RAKHA SYSTEM BOT | سيرفر مو ✦')
                    .setDescription(`• **المطور:** **v3bu**\n• **عنه:** غير موجود في سيرفري 😔\n\n• **رابط السيرفر:** https://discord.gg/zYAW2uu2Q`)
                    .setColor(0xffffff)
                    .setImage(TICKET_IMAGE_URL);
                if (moMember) embed.setThumbnail(moMember.user.displayAvatarURL({ dynamic: true }));
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setLabel('Join Server | دخول السيرفر').setStyle(ButtonStyle.Link).setURL('https://discord.gg/zYAW2uu2Q')
                );
                return interaction.reply({ embeds: [embed], components: [row] });
            }

            if (interaction.commandName === 'giveaway') {
                if (!interaction.member.permissions.has(PermissionFlagsBits.ManageGuild) && !hasAccess) {
                    return interaction.reply({ content: "❌ لا تملك صلاحية إنشاء مسابقات!", ephemeral: true });
                }
                const prize = interaction.options.getString('prize');
                const days = interaction.options.getInteger('days');
                const winnersCount = interaction.options.getInteger('winners');
                const fromUser = interaction.options.getUser('from') || interaction.user;
                const endTimestamp = Math.floor(Date.now() / 1000) + (days * 24 * 60 * 60);

                const embed = new EmbedBuilder()
                    .setAuthor({ name: "RAKHA SYSTEM BOT", iconURL: interaction.guild?.iconURL({ dynamic: true }) || client.user.displayAvatarURL() })
                    .setTitle(`🎉 GIVEAWAY`)
                    .setDescription(
                        `**BY:** ${fromUser}\n\n` +
                        `**🎁 Prize:** ${prize}\n` +
                        `**⏳ Duration:** ${days} days\n` +
                        `**⏰ Ends:** <t:${endTimestamp}:F> (<t:${endTimestamp}:R>)\n` +
                        `**👥 Joined:** 0\n\n` +
                        `**Click the button below to join!**`
                    )
                    .setColor(0xffffff)
                    .setFooter({ text: `RAKHA SYSTEM BOT`, iconURL: client.user.displayAvatarURL() })
                    .setTimestamp();

                const giveawayId = Date.now().toString();
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId(`join_giveaway_${giveawayId}`).setLabel('🎉 انضمام / Join').setStyle(ButtonStyle.Primary)
                );

                const message = await interaction.reply({ embeds: [embed], components: [row], fetchReply: true });

                const giveaways = loadGiveaways();
                giveaways.push({
                    id: giveawayId,
                    channelId: interaction.channelId,
                    messageId: message.id,
                    prize,
                    days,
                    winnersCount,
                    endTimestamp,
                    hostedBy: fromUser.id,
                    participants: [],
                    ended: false
                });
                saveGiveaways(giveaways);
                return;
            }
        }

        if (interaction.isButton()) {
            if (interaction.customId.startsWith('join_giveaway_')) {
                const giveawayId = interaction.customId.replace('join_giveaway_', '');
                const giveaways = loadGiveaways();
                const giveaway = giveaways.find(g => g.id === giveawayId);
                
                if (!giveaway) return interaction.reply({ content: "❌ لم يتم العثور على المسابقة!", ephemeral: true });
                if (giveaway.ended) return interaction.reply({ content: "❌ هذه المسابقة قد انتهت بالفعل!", ephemeral: true });
                
                if (!giveaway.participants) giveaway.participants = [];
                const oldEmbed = interaction.message.embeds[0];
                const userId = interaction.user.id;
                const index = giveaway.participants.indexOf(userId);

                if (index > -1) {
                    giveaway.participants.splice(index, 1);
                    saveGiveaways(giveaways);
                    const updatedEmbed = EmbedBuilder.from(oldEmbed)
                        .setDescription(
                            `**RAKHA SYSTEM BOT | GIVEAWAY**\n` +
                            `**BY:** <@${giveaway.hostedBy}>\n\n` +
                            `**🎁 Prize:** ${giveaway.prize}\n` +
                            `**⏳ Duration:** ${giveaway.days} days\n` +
                            `**⏰ Ends:** <t:${giveaway.endTimestamp}:F> (<t:${giveaway.endTimestamp}:R>)\n` +
                            `**👥 Joined:** ${giveaway.participants.length}\n\n` +
                            `**Click the button below to join!**`
                        );
                    await interaction.message.edit({ embeds: [updatedEmbed] }).catch(console.error);
                    return interaction.reply({ content: "❌ تم إلغاء انضمامك من المسابقة.", ephemeral: true });
                } else {
                    giveaway.participants.push(userId);
                    saveGiveaways(giveaways);
                    const updatedEmbed = EmbedBuilder.from(oldEmbed)
                        .setDescription(
                            `**RAKHA SYSTEM BOT | GIVEAWAY**\n` +
                            `**BY:** <@${giveaway.hostedBy}>\n\n` +
                            `**🎁 Prize:** ${giveaway.prize}\n` +
                            `**⏳ Duration:** ${giveaway.days} days\n` +
                            `**⏰ Ends:** <t:${giveaway.endTimestamp}:F> (<t:${giveaway.endTimestamp}:R>)\n` +
                            `**👥 Joined:** ${giveaway.participants.length}\n\n` +
                            `**Click the button below to join!**`
                        );
                    await interaction.message.edit({ embeds: [updatedEmbed] }).catch(console.error);
                    return interaction.reply({ content: "🎉 تم انضمامك للمسابقة بنجاح!", ephemeral: true });
                }
            }

            if (!hasAccess && !interaction.member.permissions.has(PermissionFlagsBits.Administrator)) {
                return interaction.reply({ content: "❌ ليس لديك صلاحية!", ephemeral: true });
            }

            if (interaction.customId.startsWith('disable_key_')) {
                const keyToDisable = interaction.customId.replace('disable_key_', '');
                let keysData = [];
                try {
                    if (fs.existsSync(keysFile)) keysData = JSON.parse(fs.readFileSync(keysFile, 'utf8'));
                } catch (err) { console.error("Error reading keys.json:", err); }
                
                const keyObj = keysData.find(k => k.key === keyToDisable);
                if (!keyObj) return interaction.reply({ content: "❌ لم يتم العثور على الكي في قاعدة البيانات!", ephemeral: true });
                
                keyObj.status = 'disabled';
                try {
                    fs.writeFileSync(keysFile, JSON.stringify(keysData, null, 2), 'utf8');
                } catch (err) { console.error("Error writing keys.json:", err); }
                
                const disabledRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId(`disable_key_${keyToDisable}`).setLabel('disable key').setStyle(ButtonStyle.Danger).setDisabled(true),
                    new ButtonBuilder().setCustomId(`enable_key_${keyToDisable}`).setLabel('enable key').setStyle(ButtonStyle.Success)
                );
                await interaction.update({
                    content: `🔑 ~~**RAKHA TWEAKS KEY GENERATED SECCSESSFULLY**\n\n\`${keyToDisable}\`~~ (DISABLED)`,
                    components: [disabledRow]
                }).catch(console.error);
                return;
            }

            if (interaction.customId.startsWith('enable_key_')) {
                const keyToEnable = interaction.customId.replace('enable_key_', '');
                let keysData = [];
                try {
                    if (fs.existsSync(keysFile)) keysData = JSON.parse(fs.readFileSync(keysFile, 'utf8'));
                } catch (err) { console.error("Error reading keys.json:", err); }
                
                const keyObj = keysData.find(k => k.key === keyToEnable);
                if (!keyObj) return interaction.reply({ content: "❌ لم يتم العثور على الكي في قاعدة البيانات!", ephemeral: true });
                
                keyObj.status = 'enabled';
                try {
                    fs.writeFileSync(keysFile, JSON.stringify(keysData, null, 2), 'utf8');
                } catch (err) { console.error("Error writing keys.json:", err); }
                
                const enabledRow = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId(`disable_key_${keyToEnable}`).setLabel('disable key').setStyle(ButtonStyle.Danger),
                    new ButtonBuilder().setCustomId(`enable_key_${keyToEnable}`).setLabel('enable key').setStyle(ButtonStyle.Success).setDisabled(true)
                );
                await interaction.update({
                    content: `🔑 **RAKHA TWEAKS KEY GENERATED SECCSESSFULLY**\n\n\`${keyToEnable}\``,
                    components: [enabledRow]
                }).catch(console.error);
                return;
            }
        }
    });

    client.on('messageDelete', async (message) => {
        if (!message.guild || message.author?.bot) return;
        if (message.channel && typeof message.channel.name === 'string' && (message.channel.name.startsWith('selfpay-') || message.channel.name.startsWith('تكت-دفع-الموقع-'))) return;
        try {
            const ownerUser = await client.users.fetch(OWNER_ID);
            if (!ownerUser) return;
            const deletedContent = message.content ? message.content : "*(محتوى فارغ أو صور/مرفقات)*";
            const authorTag = message.author ? message.author.tag : "مجهول";
            const channelName = message.channel ? message.channel.name : "قناة غير معروفة";

            await ownerUser.send({
                content: `🗑️ . رسالة أُرسلت بواسطة **@${authorTag}** مُسحت في **# ${channelName}**\n\`\`\`${deletedContent}\`\`\``
            });
        } catch (error) { console.error("فشل في إرسال الرسالة المحذوفة للخاص:", error); }
    });

    const spamMap = new Map();

    client.on('messageCreate', async (message) => {
        if (message.author.bot || !message.guild) return;

        const cleanContent = message.content.trim().toLowerCase();
        const userId = message.author.id;
        const currentTime = Date.now();

        // 1. Anti-spam (1 minute timeout)
        if (!spamMap.has(userId)) {
            spamMap.set(userId, { count: 1, lastMessageTime: currentTime });
        } else {
            const userData = spamMap.get(userId);
            if (currentTime - userData.lastMessageTime < 3000) {
                userData.count++;
                if (userData.count > 5) {
                    try {
                        const member = await message.guild.members.fetch(userId).catch(() => null);
                        if (member && member.moderatable) {
                            await member.timeout(60 * 1000, 'Spamming in server');
                            await message.channel.send(`<@${userId}>\nstop spamin or u will get banned okay !!!!`);
                            spamMap.delete(userId);
                            return;
                        }
                    } catch (err) { console.error("Error timing out spammer:", err); }
                }
            } else {
                userData.count = 1;
                userData.lastMessageTime = currentTime;
            }
        }

        // 2. Bad words (1 hour timeout)
        const badWords = ['fuck', 'shit', 'gng', 'trash'];
        if (badWords.some(word => cleanContent.includes(word))) {
            try {
                const member = await message.guild.members.fetch(userId).catch(() => null);
                if (member && member.moderatable) {
                    await member.timeout(60 * 60 * 1000, 'Using forbidden words');
                    await message.delete().catch(() => {});
                }
            } catch (err) { console.error("Error timing out for bad words:", err); }
            return;
        }
    });

    client.login(TOKEN);
}

module.exports = runModerationBot;
