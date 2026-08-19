const { Client, GatewayIntentBits, EmbedBuilder, ActionRowBuilder, StringSelectMenuBuilder, ButtonBuilder, ButtonStyle, PermissionFlagsBits, ChannelType, REST, Routes, SlashCommandBuilder, AttachmentBuilder } = require('discord.js');
const fs = require('fs');

function runTicketBot() {
    const TOKEN = process.env.TOKEN_TICKET;
    if (!TOKEN) return console.error("❌ TOKEN_TICKET is not defined in .env");

    const client = new Client({
        intents: [
            GatewayIntentBits.Guilds,
            GatewayIntentBits.GuildMessages,
            GatewayIntentBits.MessageContent,
            GatewayIntentBits.GuildMembers
        ]
    });

    global.ticketTimers = new Map();
    global.lastPaymentMessages = new Map();

    const WELCOME_CHANNEL_ID = process.env.WELCOME_CHANNEL_ID;
    const CATEGORY_ID = process.env.CATEGORY_ID;
    const TICKET_IMAGE_URL = process.env.TICKET_IMAGE_URL;
    const OWNER_ID = process.env.OWNER_ID;
    const coOwnerId = process.env.CO_OWNER_ID;
    const allowedRoleId = process.env.ALLOWED_ROLE_ID;
    const WEBHOCK_URL = "https://discord.com/api/webhooks/1532205892655910912/nK_pIUOH-Tc8vUJPlpj4vnJ1Fnyyx3eKJSwMRAtOzGvWiIYSTxVP8wapKqeOupTISlFo";

    async function sendToWebhook(message, attachment) {
        const embed = new EmbedBuilder()
            .setTitle("💰 إثبات دفع جديد | New Payment Proof")
            .setColor(0xffffff)
            .addFields(
                { name: "العضو / User", value: `<@${message.author.id}> (${message.author.tag})`, inline: true },
                { name: "قناة التيكت / Channel", value: `<#${message.channel.id}> (\`${message.channel.name}\`)`, inline: true },
                { name: "الرسالة المرفقة / Message", value: message.content || "لا توجد رسالة نصية", inline: false }
            )
            .setImage(attachment.url)
            .setTimestamp();

        try {
            const response = await fetch(WEBHOCK_URL, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    content: `🔔 **إثبات دفع جديد من تيكت رخا ستور!** <@${OWNER_ID}>`,
                    embeds: [embed.toJSON()]
                })
            });

            if (response.ok) {
                const successEmbed = new EmbedBuilder()
                    .setTitle("✅ تم استلام إثبات الدفع")
                    .setDescription(
                        `• **شكراً لك يا غالي!** تم إرسال إثبات الدفع الخاص بك إلى الإدارة فوراً.\n` +
                        `• سيقوم الفريق بالتحقق وتفعيل طلبك في أقرب وقت.\n` +
                        `• **حالة التيكت:** سيتم إغلاق التيكت قريباً بعد التفعيل.`
                    )
                    .setColor(0x00ff00)
                    .setTimestamp();
                
                await message.reply({ embeds: [successEmbed] }).catch(console.error);

                if (global.ticketTimers && global.ticketTimers.has(message.channel.id)) {
                    clearTimeout(global.ticketTimers.get(message.channel.id));
                    global.ticketTimers.delete(message.channel.id);
                }
            } else {
                console.error("Webhook error response:", await response.text());
                await message.reply("❌ حدث خطأ أثناء إرسال إثبات الدفع. يرجى إرساله مرة أخرى أو التواصل مع الإدارة مباشرة.").catch(console.error);
            }
        } catch (error) {
            console.error("Error sending to webhook:", error);
            await message.reply("❌ حدث خطأ في الاتصال أثناء إرسال إثبات الدفع. يرجى المحاولة مرة أخرى.").catch(console.error);
        }
    }

    function getProductsFromHTML() {
        try {
            const path = require('path');
            let htmlPath = 'G:\\RAKHA\\Website\\rakha store v2\\test.html';
            if (!fs.existsSync(htmlPath)) return [];
            
            const htmlContent = fs.readFileSync(htmlPath, 'utf8');
            const arrayStart = htmlContent.indexOf('const products = [');
            if (arrayStart === -1) return [];
            
            let bracketCount = 0;
            let arrayEnd = -1;
            for (let i = arrayStart; i < htmlContent.length; i++) {
                if (htmlContent[i] === '[') {
                    bracketCount++;
                } else if (htmlContent[i] === ']') {
                    bracketCount--;
                    if (bracketCount === 0) {
                        arrayEnd = i + 1;
                        break;
                    }
                }
            }
            if (arrayEnd === -1) return [];
            
            const productsText = htmlContent.substring(arrayStart + 'const products = '.length, arrayEnd);
            const sandbox = {};
            eval(`sandbox.products = ${productsText}`);
            return sandbox.products || [];
        } catch (err) {
            console.error('Error parsing products from HTML:', err);
            return [];
        }
    }

    async function createTicketChannel(interaction, typeName, title, description) {
        const cleanUsername = interaction.user.username.toLowerCase().replace(/[^a-z0-9-_]/g, '') || interaction.user.id;
        const channelName = typeName === 'selfpay' 
            ? `تكت-دفع-الموقع-${cleanUsername}`.substring(0, 95)
            : `${typeName}-${cleanUsername}`.substring(0, 95);

        let parentCategory = interaction.guild.channels.cache.get(CATEGORY_ID);
        if (!parentCategory && CATEGORY_ID) {
            parentCategory = await interaction.guild.channels.fetch(CATEGORY_ID).catch(() => null);
        }

        const allowPermissions = [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.ReadMessageHistory];
        const denyPermissions = [];

        if (typeName === 'selfpay' || ['tweak', 'spoofer', 'discord', 'rocket', 'games'].includes(typeName)) {
            denyPermissions.push(PermissionFlagsBits.SendMessages);
        } else {
            allowPermissions.push(PermissionFlagsBits.SendMessages);
        }

        const permissionOverwrites = [
            { id: interaction.guild.roles.everyone.id, deny: [PermissionFlagsBits.ViewChannel] },
            { id: interaction.user.id, allow: allowPermissions, deny: denyPermissions }
        ];

        const staffRoles = ["1327651831127474186", "1330589821776826429", "1490065113909039134"];
        const idsToAdd = [OWNER_ID, coOwnerId, allowedRoleId, ...staffRoles].filter(Boolean);

        for (const targetId of idsToAdd) {
            if (targetId && targetId !== interaction.user.id && targetId !== interaction.guild.roles.everyone.id) {
                const isRole = interaction.guild.roles.cache.has(targetId);
                const isMember = interaction.guild.members.cache.has(targetId);
                if (isRole || isMember) {
                    permissionOverwrites.push({
                        id: targetId,
                        allow: [PermissionFlagsBits.ViewChannel, PermissionFlagsBits.SendMessages, PermissionFlagsBits.ReadMessageHistory]
                    });
                }
            }
        }

        const channelOptions = {
            name: channelName,
            type: ChannelType.GuildText,
            topic: interaction.user.id,
            permissionOverwrites: permissionOverwrites
        };

        if (parentCategory) channelOptions.parent = parentCategory.id;

        const channel = await interaction.guild.channels.create(channelOptions);
        const roleMentions = "<@&1327651831127474186> <@&1490065113909039134>";
        
        let productRow = null;
        let descWithPrices = description;

        if (['tweak', 'spoofer', 'discord', 'rocket', 'games'].includes(typeName)) {
            const categoryMap = { tweak: ['unban'], spoofer: ['unban'], discord: ['discord_acc', 'nitro', 'boost'], games: ['games', 'chatgpt'], rocket: [] };
            const categories = categoryMap[typeName] || [];
            const allProds = getProductsFromHTML();
            const categoryProds = allProds.filter(p => categories.includes(p.category));
            const selectOptions = [];
            let priceListText = '\n\n💵 **أسعار المنتجات من الموقع:**\n';

            if (categoryProds.length > 0) {
                categoryProds.forEach(p => {
                    const priceText = p.priceOneTimeUSD 
                        ? `$${p.priceOneTimeUSD.toFixed(2)} - $${p.priceUSD.toFixed(2)}` 
                        : `$${p.priceUSD.toFixed(2)}`;
                    priceListText += `• **${p.nameAr || p.name}**: ${priceText}\n`;
                    selectOptions.push({
                        label: `${p.nameAr || p.name}`.substring(0, 100),
                        value: `prod_${p.id}`,
                        emoji: p.category === 'unban' ? '⚙️' : (p.category === 'games' ? '🎮' : '💬'),
                        description: `السعر: ${priceText}`.substring(0, 100)
                    });
                });
            }

            selectOptions.push({
                label: 'طلب خاص / Custom Order 📦',
                value: 'custom_order',
                emoji: '📦',
                description: 'لتطلب أي شيء غير موجود في القائمة'
            });

            descWithPrices += priceListText + '\n**من فضلك اختار المنتج الي محتاجه من القائمة تحت عشان تفعل التكت وتقدر تتكلم مع الدعم. 👇**';

            productRow = new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('rakha_ticket_product_select')
                    .setPlaceholder('اختر المنتج المراد شراؤه من هنا... / Select Product')
                    .addOptions(selectOptions)
            );
        }

        const row = new ActionRowBuilder().addComponents(
            new ButtonBuilder().setCustomId('close_ticket').setLabel('إغلاق التذكرة').setStyle(ButtonStyle.Danger)
        );
        
        const embed = new EmbedBuilder()
            .setTitle(`RAKHA TICKET BOT | ${title}`)
            .setDescription(`${descWithPrices}\n\n**هلا بيك يالغالي، الحين بنرد عليك ونخلص الي تبيه!**\n\n**الاداره بتجيك الحين !**\n\nلو عاوز مساعده من فضلك اكتب /مساعده !!!!\n\n${roleMentions}`)
            .setColor(0xffffff)
            .setThumbnail("https://i.postimg.cc/LXHXjxyR/store-logo.png")
            .setImage(TICKET_IMAGE_URL)
            .setTimestamp();

        const components = [row];
        if (productRow) components.unshift(productRow);

        await channel.send({ content: `<@${interaction.user.id}> ${roleMentions}`, embeds: [embed], components: components });

        try {
            if (interaction.replied || interaction.deferred) {
                await interaction.followUp({ content: `✅ تم إنشاء تذكرتك بنجاح: <#${channel.id}>`, ephemeral: true }).catch(() => {});
            } else {
                await interaction.reply({ content: `✅ تم إنشاء تذكرتك بنجاح: <#${channel.id}>`, ephemeral: true }).catch(() => {});
            }
        } catch (err) {
            console.error("Failed to respond to ticket creation interaction:", err);
        }
        return channel;
    }

    client.once('ready', async () => {
        const commands = [
            new SlashCommandBuilder()
                .setName('call')
                .setDescription('استدعاء عضو للتواجد في التذكرة')
                .addUserOption(o => o.setName('user').setDescription('العضو المراد استدعاؤه').setRequired(true)),
            new SlashCommandBuilder()
                .setName('ticket')
                .setDescription('إدارة التيكت')
                .addSubcommand(sub => 
                    sub.setName('add')
                    .setDescription('إضافة عضو إلى التيكت الحالي')
                    .addUserOption(o => o.setName('user').setDescription('العضو المراد إضافته').setRequired(true))
                ),
            new SlashCommandBuilder()
                .setName('مساعده')
                .setDescription('طلب مساعدة الإدارة في التذكرة')
        ];

        const rest = new REST({ version: '10' }).setToken(TOKEN);
        await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
        console.log(`🎫 [Ticket Bot] Online: ${client.user.tag}`);
    });

    client.on('interactionCreate', async (interaction) => {
        if (interaction.isChatInputCommand()) {
            if (interaction.commandName === 'مساعده') {
                const isTicketChannel = interaction.channel.parentId === CATEGORY_ID || interaction.channel.name.includes('-');
                if (!isTicketChannel) {
                    return interaction.reply({ content: "❌ هذا الأمر يُستخدم داخل التيكت فقط!", ephemeral: true });
                }

                const alertMessageText = `يا رخا الحق في عميل محتاجج <@${OWNER_ID}>`;

                try {
                    const ownerUser = await client.users.fetch(OWNER_ID).catch(() => null);
                    if (ownerUser) {
                        const dmEmbed = new EmbedBuilder()
                            .setAuthor({ name: "RAKHA TICKET BOT", iconURL: interaction.guild?.iconURL({ dynamic: true }) || client.user.displayAvatarURL() })
                            .setTitle("🚨 طلب مساعدة عاجل")
                            .setDescription(`**يا رخا الحق في عميل محتاجج**\n\n• **التكت:** <#${interaction.channelId}>\n• **العضو:** ${interaction.user} (\`${interaction.user.tag}\`)\n• **السيرفر:** ${interaction.guild.name}`)
                            .setColor(0xffffff)
                            .setFooter({ text: `RAKHA TICKET BOT`, iconURL: client.user.displayAvatarURL() })
                            .setTimestamp();

                        const dmRow = new ActionRowBuilder().addComponents(
                            new ButtonBuilder()
                                .setLabel('الذهاب للتكت مباشرة | Go to Ticket')
                                .setStyle(ButtonStyle.Link)
                                .setURL(`https://discord.com/channels/${interaction.guildId}/${interaction.channelId}`)
                        );

                        await ownerUser.send({
                            content: `<@${OWNER_ID}> 🚨 **يا رخا الحق في عميل محتاجج!**`,
                            embeds: [dmEmbed],
                            components: [dmRow]
                        }).catch(err => console.error("Could not send DM to owner:", err));
                    }
                } catch (e) {
                    console.error("Error in sending DM for /مساعده:", e);
                }

                await interaction.channel.send({ content: `${alertMessageText}\n📍 **التكت:** <#${interaction.channelId}>` });
                return interaction.reply({ content: `✅ تم إرسال نداء المساعدة وحسابك في الخاص <@${OWNER_ID}> بنجاح!`, ephemeral: true });
            }

            if (interaction.commandName === 'call') {
                if (!interaction.channel.name.includes('-') || interaction.channel.parentId !== CATEGORY_ID) {
                    return interaction.reply({ content: "❌ هذا الأمر يُستخدم داخل التيكت فقط!", ephemeral: true });
                }

                const userToCall = interaction.options.getUser('user');
                await interaction.channel.permissionOverwrites.create(userToCall.id, {
                    ViewChannel: true, SendMessages: true, ReadMessageHistory: true
                });

                const oldName = interaction.channel.name;
                const cleanUser = userToCall.username.toLowerCase().replace(/[^a-z0-9-_]/g, '');
                const newName = `${oldName}-${cleanUser}`.substring(0, 100);
                await interaction.channel.setName(newName).catch(console.error);

                const summonEmbed = new EmbedBuilder()
                    .setTitle('➕ RAKHA TICKET BOT | إضافة عضو للتذكرة')
                    .setDescription(`• **العضو المُستدعى:** ${userToCall}\n• **بواسطة الإداري:** ${interaction.user}\n\n**يرجى التواجد في التذكرة للمساعدة.**`)
                    .setColor(0xffffff)
                    .setThumbnail(userToCall.displayAvatarURL({ dynamic: true }))
                    .setImage(TICKET_IMAGE_URL)
                    .setTimestamp();

                await interaction.channel.send({ content: `${userToCall}`, embeds: [summonEmbed] });
                return interaction.reply({ content: `✅ تم استدعاء ${userToCall} بنجاح.`, ephemeral: true });
            }

            if (interaction.commandName === 'ticket') {
                const subCommand = interaction.options.getSubcommand();
                if (subCommand === 'add') {
                    if (!interaction.channel.name.includes('-') || interaction.channel.parentId !== CATEGORY_ID) {
                        return interaction.reply({ content: "❌ هذا الأمر يُستخدم داخل التيكت فقط!", ephemeral: true });
                    }

                    const userToAdd = interaction.options.getUser('user');
                    await interaction.channel.permissionOverwrites.create(userToAdd.id, {
                        ViewChannel: true, SendMessages: true, ReadMessageHistory: true
                    });

                    const oldName = interaction.channel.name;
                    const cleanUser = userToAdd.username.toLowerCase().replace(/[^a-z0-9-_]/g, '');
                    const newName = `${oldName}-${cleanUser}`.substring(0, 100);
                    await interaction.channel.setName(newName).catch(console.error);

                    const summonEmbed = new EmbedBuilder()
                        .setTitle('➕ RAKHA TICKET BOT | إضافة عضو للتذكرة')
                        .setDescription(`• **العضو المُستدعى:** ${userToAdd}\n• **بواسطة الإداري:** ${interaction.user}\n\n**يرجى التواجد في التذكرة للمساعدة.**`)
                        .setColor(0xffffff)
                        .setThumbnail(userToAdd.displayAvatarURL({ dynamic: true }))
                        .setImage(TICKET_IMAGE_URL)
                        .setTimestamp();

                    await interaction.channel.send({ content: `${userToAdd}`, embeds: [summonEmbed] });
                    return interaction.reply({ content: `✅ تم إضافة العضو ${userToAdd} إلى التيكت بنجاح.`, ephemeral: true });
                }
            }
        }

        if (interaction.isStringSelectMenu()) {
            if (interaction.customId === 'rakha_ticket_main_menu' || interaction.customId === 'rakha_ticket_menu') {
                const selected = interaction.values[0];

                if (selected === 'buy_category' || selected === 'purchase') {
                    const productRow = new ActionRowBuilder().addComponents(
                        new StringSelectMenuBuilder()
                            .setCustomId('rakha_ticket_buy_menu')
                            .setPlaceholder('اختر المنتج المراد شراؤه...')
                            .addOptions([
                                { label: 'تويك | Tweak', value: 'tweak', emoji: '⚡', description: 'تحسين أداء الجهاز والألعاب وتقليل اللاغ' },
                                { label: 'سبوفر | Perm Spoofer', value: 'spoofer', emoji: '🛡️', description: 'تخطي وتصفير باند الهاردوير HWID' },
                                { label: 'ديسكورد | Discord', value: 'discord', emoji: '💬', description: 'خدمات نيترو، أعضاء، وسيرفرات' },
                                { label: 'روكت | Rocket League', value: 'rocket', emoji: '🚀', description: 'خدمات كرانك وأغراض روكت ليج' },
                                { label: 'ألعاب | Games', value: 'games', emoji: '🎮', description: 'حسابات ألعاب ومفاتيح تفعيل' }
                            ])
                    );

                    return interaction.reply({
                        content: '🛒 **يرجى اختيار المنتج الذي تريد شراؤه من القائمة التالية:**',
                        components: [productRow],
                        ephemeral: true
                    });
                } else if (selected === 'support_category' || selected === 'support') {
                    await interaction.deferReply({ ephemeral: true }).catch(() => {});
                    await createTicketChannel(interaction, 'support', 'Support | مساعده 🛠️', '**أهلاً بك في قسم الدعم الفني العام 🛠️**\n\nنحن هنا لمساعدتك في أي استفسار أو مشكلة تواجهها. يرجى كتابة استفسارك وسيتم الرد عليك فوراً من قِبل طاقم الإدارة.').catch(console.error);
                } else if (selected === 'selfpay_direct') {
                    await interaction.deferReply({ ephemeral: true }).catch(() => {});
                    const channel = await createTicketChannel(interaction, 'selfpay', 'دفع الموقع 💳', '**دي طرق الدفع عشان تدفع ياقلبي**\n\n**اختر طريقة الدفع من القائمة تحت 👇🏻**').catch(console.error);
                    if (channel) {
                        const paymentRow = new ActionRowBuilder().addComponents(
                            new StringSelectMenuBuilder()
                                .setCustomId('selfpay_method_menu')
                                .setPlaceholder('اختر طريقة الدفع...')
                                .addOptions([
                                    { label: 'فودافون', value: 'vodafone', emoji: '📱', description: 'الدفع عبر فودافون' },
                                    { label: 'إنستاباي', value: 'instapay', emoji: '💳', description: 'الدفع عبر إنستاباي' },
                                    { label: 'باينانس', value: 'binance', emoji: '🪙', description: 'الدفع عبر باينانس' },
                                    { label: 'الراجحي', value: 'alrajhi', emoji: '🏦', description: 'الدفع عبر بنك الراجحي' },
                                    { label: 'البنك العربي السعودي', value: 'arabicbank', emoji: '🏦', description: 'الدفع عبر البنك العربي السعودي' },
                                    { label: 'Eneba Gift Cards', value: 'eneba', emoji: '🎁', description: 'شراء بطاقات هدايا من Eneba' },
                                    { label: 'G2A Gift Cards', value: 'g2a', emoji: '🎮', description: 'شراء بطاقات هدايا من G2A' },
                                    { label: 'STC Pay (قريباً)', value: 'stcpay', emoji: '💸', description: 'قريباً' }
                                ])
                        );
                        await channel.send({ content: "**دي طرق الدفع عشان تدفع ياقلبي** 💳\nاختر طريقة الدفع لتستقبل الرقم وتفاصيل التحويل.", components: [paymentRow] }).catch(console.error);
                    }
                }
            }

            if (interaction.customId === 'rakha_ticket_product_select') {
                await interaction.deferReply({ ephemeral: true }).catch(() => {});
                const selected = interaction.values[0];

                await interaction.channel.permissionOverwrites.edit(interaction.user.id, {
                    SendMessages: true, ViewChannel: true, ReadMessageHistory: true
                }).catch(console.error);

                let responseText = '';
                if (selected === 'custom_order') {
                    responseText = `لقد قمت باختيار: **طلب خاص / Custom Order 📦**\nتم تفعيل التكت الآن، يمكنك الكتابة بالتفصيل عما تريده وسيرد عليك الدعم الفني في أسرع وقت.`;
                } else {
                    const prodId = parseInt(selected.replace('prod_', ''));
                    const allProds = getProductsFromHTML();
                    const product = allProds.find(p => p.id === prodId);

                    if (product) {
                        const priceText = product.priceOneTimeUSD 
                            ? `$${product.priceOneTimeUSD.toFixed(2)} - $${product.priceUSD.toFixed(2)}` 
                            : `$${product.priceUSD.toFixed(2)}`;
                        responseText = `لقد قمت باختيار: **${product.nameAr || product.name}**\n💵 السعر: **${priceText}**\n\nتم تفعيل التكت الآن، يمكنك الكتابة والتحدث مع الدعم الفني.`;
                    } else {
                        responseText = `لقد قمت بتحديد منتجك بنجاح.\nتم تفعيل التكت الآن، يمكنك التحدث مع الدعم الفني.`;
                    }
                }

                await interaction.channel.send({ content: `<@${interaction.user.id}>\n\n${responseText}` }).catch(console.error);

                const paymentRow = new ActionRowBuilder().addComponents(
                    new StringSelectMenuBuilder()
                        .setCustomId('selfpay_method_menu')
                        .setPlaceholder('اختر طريقة الدفع المناسبة لك لإتمام الطلب...')
                        .addOptions([
                            { label: 'فودافون', value: 'vodafone', emoji: '📱', description: 'الدفع عبر فودافون' },
                            { label: 'إنستاباي', value: 'instapay', emoji: '💳', description: 'الدفع عبر إنستاباي' },
                            { label: 'باينانس', value: 'binance', emoji: '🪙', description: 'الدفع عبر باينانس' },
                            { label: 'الراجحي', value: 'alrajhi', emoji: '🏦', description: 'الدفع عبر بنك الراجحي' },
                            { label: 'البنك العربي السعودي', value: 'arabicbank', emoji: '🏦', description: 'الدفع عبر البنك العربي السعودي' },
                            { label: 'Eneba Gift Cards', value: 'eneba', emoji: '🎁', description: 'شراء بطاقات هدايا من Eneba' },
                            { label: 'G2A Gift Cards', value: 'g2a', emoji: '🎮', description: 'شراء بطاقات هدايا من G2A' },
                            { label: 'STC Pay (قريباً)', value: 'stcpay', emoji: '💸', description: 'قريباً' }
                        ])
                );

                await interaction.channel.send({
                    content: `💳 **يرجى اختيار طريقة الدفع لتلقي البيانات وتفاصيل التحويل:**`,
                    components: [paymentRow]
                }).catch(console.error);

                return interaction.editReply({ content: `✅ تم تأكيد اختيارك بنجاح وتفعيل التكت!`, ephemeral: true });
            }

            if (interaction.customId === 'rakha_ticket_buy_menu') {
                const product = interaction.values[0];
                const productConfigs = {
                    tweak: { name: 'tweak', title: 'تويك | Tweak ⚡', description: '**أهلاً بك في قسم تويك النظام والألعاب ⚡**\n\nلتحسين أداء الجهاز، رفع الفريمات (FPS)، تقليل الـ Ping واللاغ بأفضل الإعدادات الاحترافية.' },
                    spoofer: { name: 'spoofer', title: 'سبوفر | Perm Spoofer 🛡️', description: '**أهلاً بك في قسم السبوفر 🛡️**\n\nلتخطي وتصفير الباند الهاردوير (HWID Spoofer) لجميع الألعاب والمنصات بكل أمان وضمان.' },
                    discord: { name: 'discord', title: 'ديسكورد | Discord Services 💬', description: '**أهلاً بك في قسم خدمات الديسكورد 💬**\n\nنيترو، أعضاء، سيرفرات جاهزة، وتوثيقات ودعم احترافي كامل بأفضل الأسعار.' },
                    rocket: { name: 'rocket', title: 'روكت ليج | Rocket League 🚀', description: '**أهلاً بك في قسم روكت ليج 🚀**\n\nكرانك، كريدت، أغراض، وتحسين أداء الحسابات بأعلى جودة وأفضل الأسعار.' },
                    games: { name: 'games', title: 'الألعاب | Games & Accounts 🎮', description: '**أهلاً بك في قسم الألعاب والحسابات 🎮**\n\nمبيعات حسابات الألعاب، مفاتيح تفعيل الألعاب، وخدمات شحن الحسابات.' }
                };
                const config = productConfigs[product] || productConfigs['tweak'];
                await createTicketChannel(interaction, config.name, config.title, config.description);
            }

            if (interaction.customId === 'selfpay_method_menu') {
                const method = interaction.values[0];
                
                await interaction.channel.permissionOverwrites.edit(interaction.user.id, {
                    SendMessages: true, ViewChannel: true, ReadMessageHistory: true
                }).catch(console.error);

                const methodDetails = {
                    vodafone: { name: 'فودافون كاش (Vodafone Cash)', number: '+20 100 148 2971', image: 'https://cdn.phototourl.com/free/2026-08-11-425f1f4c-c3e9-4b8e-bd84-3c86f60b5926.png', instruction: 'لو دفعت فودافون كاش ابعت اسكرين بالتحويل وهيوصل للاداره فورا' },
                    instapay: { name: 'إنستاباي (Instapay)', number: '+20 100 148 2971', image: 'https://cdn.phototourl.com/free/2026-08-11-88c630b5-61e6-4995-bf6b-3c2729b5409d.png', instruction: 'لو انستاباي ابعت اسكرين بالتحويل وهيوصل للاداره فورا' },
                    binance: { name: 'باينانس (Binance Pay)', number: null, image: 'https://cdn.phototourl.com/free/2026-08-11-e2d09cbd-cdb2-4b70-8a1a-dbcce9f0ff31.jpg', instruction: 'لو باينانس ابعت اسكرين بالتحويل وهيوصل للاداره فورا' },
                    alrajhi: { name: 'بنك الراجحي (Al-Rajhi Bank)', number: 'SA2680204807852222121015', image: 'https://cdn.phototourl.com/free/2026-08-11-f6039aae-f1e8-407f-b7dd-878caaa29f8b.jpg', instruction: 'لو راجحي ابعت اسكرين بالتحويل وهيوصل للاداره فورا' },
                    arabicbank: { name: 'البنك العربي السعودي (Arab Bank)', number: 'SA2680204807852222121015', image: 'https://i.postimg.cc/1XyMD1Fd/albnk-alʿrby.jpg', instruction: 'لو البنك العربي ابعت اسكرين بالتحويل وهيوصل للاداره فورا' },
                    eneba: { name: 'Eneba Gift Cards', number: null, image: null, instruction: null, link: 'https://www.eneba.com' },
                    g2a: { name: 'G2A Gift Cards', number: null, image: null, instruction: null, link: 'https://www.g2a.com' },
                    stcpay: { name: 'STC Pay (Soon)', number: 'قريباً', image: null, instruction: 'طريقة الدفع هذه غير متوفرة حالياً.' }
                };

                const selectedDetails = methodDetails[method];
                if (!selectedDetails) return interaction.reply({ content: '❌ حدث خطأ في تحديد طريقة الدفع.', ephemeral: true });
                if (method === 'stcpay') return interaction.reply({ content: '❌ طريقة الدفع هذه قيد التطوير وقريباً ستكون متوفرة!', ephemeral: true });

                if (method === 'eneba' || method === 'g2a') {
                    const linkRow = new ActionRowBuilder().addComponents(
                        new ButtonBuilder().setLabel(`اذهب إلى ${selectedDetails.name}`).setStyle(ButtonStyle.Link).setURL(selectedDetails.link)
                    );
                    return interaction.reply({ content: `🎁 **اضغط الزر تحت عشان تروح لموقع ${selectedDetails.name} وتشتري بطاقات الهدايا!**`, components: [linkRow] });
                }

                await interaction.deferUpdate().catch(() => {});

                if (!global.lastPaymentMessages) global.lastPaymentMessages = new Map();
                if (global.lastPaymentMessages.has(interaction.channelId)) {
                    const oldMsgs = global.lastPaymentMessages.get(interaction.channelId);
                    if (oldMsgs.imageMsgId) await interaction.channel.messages.fetch(oldMsgs.imageMsgId).then(m => m.delete()).catch(() => {});
                    if (oldMsgs.embedMsgId) await interaction.channel.messages.fetch(oldMsgs.embedMsgId).then(m => m.delete()).catch(() => {});
                    global.lastPaymentMessages.delete(interaction.channelId);
                }

                let imageMsg = null;
                if (selectedDetails.image) imageMsg = await interaction.channel.send({ content: selectedDetails.image }).catch(console.error);

                let descriptionText = "";
                if (selectedDetails.number) descriptionText += `**لو مش قادر تكتب أتفضل الرقم انسخه وحول:**\n\`${selectedDetails.number}\`\n\n`;
                if (selectedDetails.instruction) {
                    descriptionText += `⚠️ **تعليمات هامة:**\n• ${selectedDetails.instruction}\n• الرجاء الدفع في اقرب وقت لعدم قفل التذكره\n\n`;
                } else {
                    descriptionText += `⚠️ **تعليمات هامة:**\n• الرجاء الدفع في اقرب وقت لعدم قفل التذكره\n\n`;
                }
                descriptionText += `**تم تفعيل إمكانية الكتابة الآن. أرسل إثبات الدفع هنا 👇🏻**`;

                const embed = new EmbedBuilder()
                    .setTitle(`💳 طريقة الدفع: ${selectedDetails.name}`)
                    .setDescription(descriptionText)
                    .setColor(0xffffff)
                    .setTimestamp();

                let embedMsg = await interaction.channel.send({ embeds: [embed] }).catch(console.error);

                global.lastPaymentMessages.set(interaction.channelId, {
                    imageMsgId: imageMsg ? imageMsg.id : null,
                    embedMsgId: embedMsg ? embedMsg.id : null
                });

                if (!global.ticketTimers) global.ticketTimers = new Map();
                if (global.ticketTimers.has(interaction.channelId)) clearTimeout(global.ticketTimers.get(interaction.channelId));

                const timer = setTimeout(async () => {
                    const channel = interaction.channel;
                    if (channel) {
                        try {
                            await channel.setName(`closed-${channel.name}`).catch(() => {});
                            await channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false }).catch(() => {});
                            
                            const timerEmbed = new EmbedBuilder()
                                .setTitle("🔒 قفل تلقائي")
                                .setDescription("تم قفل هذه التذكرة تلقائياً لمرور 69 دقيقة.")
                                .setColor(0xff0000)
                                .setTimestamp();
                            await channel.send({ embeds: [timerEmbed] }).catch(() => {});

                            const customerId = channel.topic || interaction.user.id;
                            const customer = await client.users.fetch(customerId).catch(() => null);
                            if (customer) {
                                await customer.send(`⚠️ تم إغلاق تذكرتك تلقائياً (\`#${channel.name}\`) لمرور 69 دقيقة دون إتمام الدفع.`).catch(() => {});
                            }
                        } catch (e) {
                            console.error("Error in ticket auto-close:", e);
                        }
                    }
                    global.ticketTimers.delete(interaction.channelId);
                }, 69 * 60 * 1000);

                global.ticketTimers.set(interaction.channelId, timer);
            }
        }

        if (interaction.isButton()) {
            if (interaction.customId === 'close_ticket') {
                await interaction.channel.setName(`closed-${interaction.channel.name}`);
                await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: false });
                const row = new ActionRowBuilder().addComponents(
                    new ButtonBuilder().setCustomId('open_ticket').setLabel('فتح').setStyle(ButtonStyle.Success),
                    new ButtonBuilder().setCustomId('delete_ticket').setLabel('حذف').setStyle(ButtonStyle.Danger)
                );
                await interaction.reply({ content: "🔒 تم قفل التيكت.", components: [row] });
            } else if (interaction.customId === 'open_ticket') {
                await interaction.channel.setName(interaction.channel.name.replace('closed-', ''));
                await interaction.channel.permissionOverwrites.edit(interaction.guild.roles.everyone, { SendMessages: true });
                await interaction.reply("🔓 تم فتح التيكت.");
            } else if (interaction.customId === 'delete_ticket') {
                await interaction.channel.delete();
            }
        }
    });

    client.on('messageCreate', async (message) => {
        if (message.author.bot || !message.guild) return;

        // 1. !ticket command - MUST BE SENT BY THIS TICKET BOT
        if (message.content === '!ticket' && message.member.permissions.has(PermissionFlagsBits.Administrator)) {
            const row = new ActionRowBuilder().addComponents(
                new StringSelectMenuBuilder()
                    .setCustomId('rakha_ticket_main_menu')
                    .setPlaceholder('اختار القسم الي عاوزه من هنا... / Select department')
                    .addOptions([
                        { label: 'شراء منتجات | Buy Products', value: 'buy_category', emoji: '🛒', description: 'اختار من هنا لو عاوز تشتري منتج' },
                        { label: 'دعم فني | Support', value: 'support_category', emoji: '🛠️', description: 'اختار من هنا لو عندك مشكلة ومحتاج دعم' },
                        { label: 'دفع الموقع | Website Payment', value: 'selfpay_direct', emoji: '💳', description: 'اختار من هنا عشان تدفع مباشرة عن طريق الموقع' }
                    ])
            );

            const embed = new EmbedBuilder()
                .setAuthor({ name: "🖤 RAKHA STORE 🖤", iconURL: message.guild?.iconURL({ dynamic: true }) || client.user.displayAvatarURL() })
                .setTitle("منور يا غالي في متجرنا الرسمي! 👋")
                .setDescription("احنا هنا عشان نخدمك ٢٤ ساعة، سواء عاوز تشتري منتج أو محتاج مساعدة من الدعم الفني.\n\n🛒 **للشراء**\n› افتح تكت عشان تشوف المنتجات والأسعار وتخلص طلبك.\n\n⚙️ **للدعم الفني**\n› افتح تكت واكتب مشكلتك وهنحلها معاك في أسرع وقت ممكن.\n\n💳 **دفع الموقع (Website Payment)**\n› افتح تكت لو حابب تدفع وتخلص طلبك مباشرة عن طريق موقعنا.\n\nاختار القسم الي محتاجه من القائمة تحت عشان تفتح تكت جديد. 👇")
                .setColor(0xffffff)
                .setThumbnail("https://i.postimg.cc/LXHXjxyR/store-logo.png")
                .setFooter({ text: "متجر رخا ستور • نظام التذاكر", iconURL: client.user.displayAvatarURL() });

            const sendOptions = { embeds: [embed], components: [row] };
            const localFiles = [];
            try {
                if (fs.existsSync('G:/RAKHA/Rakha Logos/MAIN/ticket.png')) {
                    localFiles.push(new AttachmentBuilder('G:/RAKHA/Rakha Logos/MAIN/ticket.png', { name: 'ticket.png' }));
                    embed.setImage('attachment://ticket.png');
                } else {
                    embed.setImage(TICKET_IMAGE_URL);
                }
            } catch (e) {
                embed.setImage(TICKET_IMAGE_URL);
            }

            if (localFiles.length > 0) sendOptions.files = localFiles;

            await message.channel.send(sendOptions);
            await message.delete().catch(() => {});
            return;
        }

        // 2. Forward payment proof images in ticket channels
        if (message.channel && typeof message.channel.name === 'string' && (message.channel.name.startsWith('selfpay-') || message.channel.name.startsWith('تكت-دفع-الموقع-'))) {
            if (message.attachments.size > 0) {
                const firstAttachment = message.attachments.first();
                const isImage = (firstAttachment.contentType && firstAttachment.contentType.startsWith('image/')) ||
                                /\.(jpg|jpeg|png|webp|gif)$/i.test(firstAttachment.name);
                if (isImage) {
                    await sendToWebhook(message, firstAttachment);
                    return;
                }
            }
        }
    });

    client.login(TOKEN);
}

module.exports = runTicketBot;
