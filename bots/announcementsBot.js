const { Client, GatewayIntentBits, EmbedBuilder, REST, Routes, SlashCommandBuilder, PermissionFlagsBits } = require('discord.js');

function runAnnouncementsBot() {
    const TOKEN = process.env.TOKEN_MASSAGER;
    if (!TOKEN) return console.error("❌ TOKEN_MASSAGER is not defined in .env");

    const client = new Client({
        intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]
    });

    const OWNER_ID = process.env.OWNER_ID;

    client.once('ready', async () => {
        const commands = [
            new SlashCommandBuilder().setName('perm').setDescription('إرسال عرض بيرم سبوفر في قناته (مالك السيرفر فقط)'),
            new SlashCommandBuilder().setName('tweaks').setDescription('إرسال عرض RAKHA TWEAKS في قناته (مالك السيرفر فقط)'),
            new SlashCommandBuilder().setName('games').setDescription('إرسال عرض ألعاب البيسي في قناته (مالك السيرفر فقط)'),
            new SlashCommandBuilder().setName('disacc').setDescription('إرسال عرض حسابات ديسكورد في قناته (مالك السيرفر فقط)'),
            new SlashCommandBuilder().setName('nitro').setDescription('إرسال عرض ديسكورد نايترو في قناته (مالك السيرفر فقط)'),
            new SlashCommandBuilder().setName('lite').setDescription('إرسال عرض ويندوز مخفف في قناته (مالك السيرفر فقط)'),
            new SlashCommandBuilder().setName('website').setDescription('إرسال رابط الموقع في القناة المخصصة (مسؤول فقط)'),
            new SlashCommandBuilder().setName('web').setDescription('إرسال رابط الموقع المختصر في القناة المخصصة (مسؤول فقط)')
        ];

        const rest = new REST({ version: '10' }).setToken(TOKEN);
        await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
        console.log(`📢 [Massager / Product Announcements Bot] Online: ${client.user.tag}`);
    });

    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isChatInputCommand()) return;

        const productCommands = {
            'perm': {
                channelId: '1532190130264211543',
                title: '🔒 بيرم سبوفر | Perm Spoofer',
                description: [
                    'بيرم سبوفر يفكلك ألعاب زي فورت، فالو، كود', '',
                    'وحرفيا بضغطة زر واحده كل شي بينفعل', '',
                    'وكمان لو حصل اي مشكله وما انفك بترجع لك الفلوس كامله', '',
                    'والسريلات تتثبت بعد الريستارت', '',
                    'والباند مستحيل يرجع لو بعد مليون فورمات', '',
                    'السعر', 'life time = 15 $', '',
                    '📌 للطلب', 'https://discord.com/channels/1327651831060369519/1532183322015305728'
                ].join('\n'),
                mention: '@everyone @here'
            },
            'tweaks': {
                channelId: '1535468655700213770',
                title: '⚡ RAKHA TWEAKS | برنامج الأوبتيمايزر',
                description: [
                    'برنامج الـ **PC Optimizer** هو برنامج خاص بـ **RAKHA STORE** يضبط على ويندوز ١١/١٠ وكمان ما يخرب الجهاز أو يسوي أي مشاكل', '',
                    '**المميزات:**', '١ - ما تأخذ دقايق ويخلص', '٢ - مافي أي تدخل منك، احنا بنسويلك كل شي حرفيا',
                    '٣ - بنصلح لك أي مشاكل تواجهك سواء قبل تركيب التويك أو بعد', '٤ - في شرح للتويك بالتفصيل وايش الخدمات وايش يسوي؟', '',
                    '## 📌 للطلب', '<#1532183322015305728>', '<#1536525348894937221>'
                ].join('\n'),
                mention: '@everyone @here'
            },
            'games': {
                channelId: '1532191072783175872',
                title: '🎮 ألعاب البيسي | PC Games',
                description: [
                    'بيجيلك حساب فاضي مافيه غير اللعبه الي انت طالبها', 'وكل الحسابات فل اكسس ومستحيل تنسحب، في حال السحب يتم التعويض', '',
                    'المميزات:', '١ - سعر غير أي متجر 💸', '',
                    '━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━', '📌 عشان تطلب', 'https://discord.com/channels/1327651831060369519/1532183322015305728', '',
                    'GTA V=14', 'FC 26=6', 'FC 27=36', 'A WAY OUT =7', 'Forza Horizon 6=$38.00', 'Red Dead Redemption 2=$15.00',
                    'Minecraft Java and Bedrock=$12.00', 'RUST=$10.00', 'Arc Raiders=$24.00', 'Battlefield™ V=5',
                    'Euro Truck Simulator 2 + American Truck Simulator=7', 'Assetto Corsa=$5.00', 'Call of Duty®: Black Ops 7=25',
                    'Battlefield 6=23', 'Assassin\'s Creed® Origins=3', 'Call of Duty®: Modern Warfare® II=8'
                ].join('\n'),
                mention: '@everyone @here'
            },
            'disacc': {
                channelId: '1532182999930507436',
                title: '🗝️ حسابات ديسكورد | Discord Accounts',
                description: [
                    'حسابات ديسكورد **آمنه وفل اكسس** وفي ضمان', '',
                    '**الأوقات المتوفره:**', '٢٠١٥ - ٢٠٢٠', '',
                    '**المميزات:**', '١ - فل اكسس', '٢ - ضمان مدى', '٣ - ممكن يجيك مافي شاتات بس ممكن يكون في أشياء نوتي <:Disco:1427722668337266688>', '',
                    '## 📌 للطلب أو الاستفسار', '<#1532183322015305728>', '<#1536525348894937221>'
                ].join('\n'),
                mention: '@everyone @here'
            },
            'nitro': {
                channelId: '1532183236153704549',
                title: '🖤 ديسكورد نايترو | Discord Nitro',
                description: [
                    'ديسكورد **نايترو** 🎉', '',
                    'ممكن تختار ياما قفت أو ندخل حسابك نفعله أو موقع', '',
                    '**في بعض الأشياء لازم تعرفها:**', '١ - النايترو التلت شهور يكون موقع ولازم انك مب مسوي نياترو قبل كذا', '',
                    '## 📌 للطلب أو الاستفسار', '<#1532183322015305728>', '<#1536525348894937221>'
                ].join('\n'),
                mention: '@everyone @here'
            },
            'lite': {
                channelId: '1536636013449838603',
                title: '🪟 ويندوز مخفف | Windows Lite',
                description: [
                    'الويندوز ذا عباره عن في أشياء احنا قفلناها انت ما تعرف وش هي فبالتالي يأخذ من الأداء والفريمات', '',
                    'طيب وش بستفاد؟', '١ - فريمات أعلى 📈', '٢ - أخف بروسيس', '٣ - ديلاي أقل', '',
                    'طبعا الخدمه تشمل برنامج الـ Optimizer وذا عرض لفتره', '',
                    '📌 السعر والطلب أو الاستفسار', 'https://discord.com/channels/1327651831060369519/1532183322015305728',
                    'normal lite = 5 $', 'Extreme windows : coming soon'
                ].join('\n'),
                mention: '@everyone @here'
            }
        };

        if (productCommands[interaction.commandName]) {
            if (interaction.user.id !== OWNER_ID) {
                return interaction.reply({ content: '❌ هذا الأمر للمالك فقط!', flags: 64 });
            }

            const cmd = productCommands[interaction.commandName];
            const targetChannel = await client.channels.fetch(cmd.channelId).catch(() => null);
            if (!targetChannel) {
                return interaction.reply({ content: `❌ ما قدرت أوصل للقناة \`${cmd.channelId}\``, flags: 64 });
            }

            const embed = new EmbedBuilder()
                .setTitle(cmd.title)
                .setDescription(cmd.description)
                .setColor(0xffffff)
                .setFooter({ text: 'RAKHA STORE • رخا ستور', iconURL: interaction.guild.iconURL() })
                .setTimestamp();

            await targetChannel.send({ content: cmd.mention, embeds: [embed] });
            return interaction.reply({ content: `✅ تم إرسال العرض إلى <#${cmd.channelId}>`, flags: 64 });
        }

        if (interaction.commandName === 'website' || interaction.commandName === 'web') {
            if (!interaction.member.permissions.has(PermissionFlagsBits.Administrator) && interaction.user.id !== OWNER_ID) {
                return interaction.reply({ content: "❌ لا تملك صلاحية استخدام هذا الأمر!", flags: 64 });
            }
            
            const targetChannel = await client.channels.fetch('1536525348894937221').catch(() => null);
            const msgContent = `**ده هو الموقع بتاعنا الأساسي الي هتلاقي عليه كل المنتجات الرقميه \n\nhttps://rfakhatweaks.vercel.app/#\n\nومش تنسو ان ده مجرد موقع عشان نسهل عليك  انك تختار المنتج وانت ينفع تتواصل معانا من هنا  \n\nhttps://discord.com/channels/1327651831060369519/1532183322015305728\n\nكمان لو انت موبايل لازم الشراء والدفع من التكت وهتلاقي الاسعار في اقسام التكتات**\n\n||@everyone @here||`;
            
            if (targetChannel) {
                await targetChannel.send({ content: msgContent });
                return interaction.reply({ content: `✅ تم إرسال الرسالة بنجاح إلى <#1536525348894937221>`, flags: 64 });
            } else {
                return interaction.reply({ content: `❌ تعذر العثور على القناة المحددة!`, flags: 64 });
            }
        }
    });

    client.login(TOKEN);
}

module.exports = runAnnouncementsBot;
