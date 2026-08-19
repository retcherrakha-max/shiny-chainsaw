const { Client, GatewayIntentBits, EmbedBuilder, REST, Routes, SlashCommandBuilder } = require('discord.js');
const fs = require('fs');
const path = require('path');

function runReviewBot() {
    const TOKEN = process.env.TOKEN_REVIEWS;
    if (!TOKEN) return console.error("❌ TOKEN_REVIEWS is not defined in .env");

    const client = new Client({
        intents: [GatewayIntentBits.Guilds, GatewayIntentBits.GuildMessages]
    });

    const reviewsFile = path.join(__dirname, '../vouches.json');
    const reviewConfig = {
        allowedRoleIds: ['1327651831127474186', '1328818222232899677', '1488958950480154745'],
        vouchChannelId: '1532195725688180857'
    };

    const starEmojis = { 1: '⭐', 2: '⭐⭐', 3: '⭐⭐⭐', 4: '⭐⭐⭐⭐', 5: '⭐⭐⭐⭐⭐' };

    function loadReviews() {
        try {
            if (fs.existsSync(reviewsFile)) {
                return JSON.parse(fs.readFileSync(reviewsFile, 'utf8'));
            }
        } catch (error) {
            console.error('Error loading reviews:', error);
        }
        return [];
    }

    function saveReviews(reviews) {
        try {
            fs.writeFileSync(reviewsFile, JSON.stringify(reviews, null, 2));
            return true;
        } catch (error) {
            console.error('Error saving reviews:', error);
            return false;
        }
    }

    function addReview(reviewData) {
        const reviews = loadReviews();
        reviews.push({ ...reviewData, id: Date.now().toString(), timestamp: Date.now() });
        return saveReviews(reviews);
    }

    function getRecentReviews(limit = 5) {
        const reviews = loadReviews();
        return reviews.slice(-limit).reverse();
    }

    function getReviewStats() {
        const reviews = loadReviews();
        const totalReviews = reviews.length;
        const starStats = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
        reviews.forEach(review => {
            if (review.stars && starStats.hasOwnProperty(review.stars)) {
                starStats[review.stars]++;
            }
        });
        const averageStars = totalReviews > 0
            ? (reviews.reduce((sum, review) => sum + (review.stars || 0), 0) / totalReviews).toFixed(1)
            : 0;
        return {
            total: totalReviews,
            averageStars: parseFloat(averageStars),
            starStats,
            lastReview: reviews.length > 0 ? reviews[reviews.length - 1] : null
        };
    }

    function setBotStatus() {
        try {
            const stats = getReviewStats();
            if (client.user) {
                client.user.setActivity({
                    name: `RAKHA REVIEWS | ⭐${stats.averageStars} (${stats.total} Reviews)`,
                    type: 3
                });
            }
        } catch (error) {
            console.error('Error setting status:', error);
        }
    }

    client.once('ready', async () => {
        const commands = [
            new SlashCommandBuilder()
                .setName('review')
                .setDescription('إرسال تقييم للمتجر')
                .addIntegerOption(o => o.setName('stars').setDescription('التقييم بالنجوم (1-5)').setRequired(true).setMinValue(1).setMaxValue(5))
                .addStringOption(o => o.setName('seller').setDescription('البائع المراد تقييمه').setRequired(true).addChoices({ name: 'Rakha | رخا', value: 'Rakha' }, { name: 'Sharawy | شعراوي', value: 'Sharawy' }))
                .addStringOption(o => o.setName('comment').setDescription('اكتب تعليقك هنا').setRequired(false)),
            new SlashCommandBuilder().setName('review-stats').setDescription('عرض إحصائيات التقييمات'),
            new SlashCommandBuilder()
                .setName('review-list')
                .setDescription('عرض آخر التقييمات')
                .addIntegerOption(o => o.setName('limit').setDescription('عدد التقييمات المراد عرضها (1-10)').setRequired(false).setMinValue(1).setMaxValue(10))
        ];

        const rest = new REST({ version: '10' }).setToken(TOKEN);
        await rest.put(Routes.applicationCommands(client.user.id), { body: commands });
        console.log(`⭐ [Review Bot] Online: ${client.user.tag}`);

        setBotStatus();
        setInterval(setBotStatus, 2 * 60 * 1000);
    });

    client.on('interactionCreate', async (interaction) => {
        if (!interaction.isChatInputCommand()) return;

        const isCoOwner = interaction.member?.id === process.env.CO_OWNER_ID || interaction.member?.roles.cache.has(process.env.CO_OWNER_ID);
        const hasAllowedRole = interaction.member?.roles.cache.has(process.env.ALLOWED_ROLE_ID);
        const hasAccess = isCoOwner || hasAllowedRole;

        if (interaction.commandName === 'review') {
            await interaction.deferReply({ ephemeral: true });
            
            const hasReviewRole = interaction.member.roles.cache.some(r => reviewConfig.allowedRoleIds.includes(r.id)) || hasAccess;
            if (!hasReviewRole) {
                return await interaction.editReply({ content: '❌ لا تملك صلاحية لاستخدام هذا الأمر!' });
            }

            const stars = interaction.options.getInteger('stars');
            const seller = interaction.options.getString('seller');
            const comment = interaction.options.getString('comment');

            const sellerId = seller === 'Rakha' ? '1410876794713800754' : '1096451343687893093';

            const reviewData = {
                seller,
                product: 'Vouch',
                comment: comment || '',
                stars,
                userId: interaction.user.id,
                timestamp: Date.now()
            };
            
            const saved = addReview(reviewData);
            if (!saved) {
                return await interaction.editReply({ content: '❌ حدث خطأ أثناء حفظ التقييم!' });
            }

            setBotStatus();

            const embedDescription = [
                `${starEmojis[stars]}`,
                `**👤 العضو:** <@${interaction.user.id}>`,
                `**🤝 البائع:** <@${sellerId}>`
            ];
            if (comment) embedDescription.push(`**📝 التعليق:**\n\`\`\`\n${comment}\n\`\`\``);

            const reviewEmbed = new EmbedBuilder()
                .setColor(0xffffff)
                .setAuthor({ name: `${interaction.user.username} | RAKHA REVIEWS`, iconURL: interaction.user.displayAvatarURL({ extension: 'png', size: 128 }) })
                .setDescription(embedDescription.join('\n\n'))
                .setImage(interaction.user.displayAvatarURL({ extension: 'png', size: 512 }));

            try {
                const reviewChannel = await client.channels.fetch(reviewConfig.vouchChannelId);
                await reviewChannel.send({ embeds: [reviewEmbed] });
                await interaction.editReply({ content: '✅ تم إنشاء وإرسال التقييم بنجاح!' });
            } catch (error) {
                console.error('Error sending the review:', error);
                await interaction.editReply({ content: '❌ حدث خطأ أثناء إرسال التقييم. يرجى المحاولة لاحقاً.' });
            }
        }

        if (interaction.commandName === 'review-stats') {
            await interaction.deferReply();
            const stats = getReviewStats();
            const lastReviewTextAr = stats.lastReview ? new Date(stats.lastReview.timestamp).toLocaleDateString('ar-EG') : 'لا يوجد';

            const statsEmbed = new EmbedBuilder()
                .setTitle('📊 RAKHA REVIEWS | إحصائيات التقييمات')
                .setColor(0xffffff)
                .addFields(
                    { name: '**📈 إجمالي التقييمات**', value: `\`\`\`${stats.total}\`\`\``, inline: true },
                    { name: '**⭐ متوسط التقييم**', value: `\`\`\`${stats.averageStars}\`\`\``, inline: true },
                    { name: '**📋 توزيع النجوم**', value: `\`\`\`${starEmojis[1]}: ${stats.starStats[1]}\n${starEmojis[2]}: ${stats.starStats[2]}\n${starEmojis[3]}: ${stats.starStats[3]}\n${starEmojis[4]}: ${stats.starStats[4]}\n${starEmojis[5]}: ${stats.starStats[5]}\`\`\``, inline: false }
                )
                .setFooter({ text: `آخر تقييم: ${lastReviewTextAr}` })
                .setTimestamp();

            await interaction.editReply({ embeds: [statsEmbed] });
        }

        if (interaction.commandName === 'review-list') {
            await interaction.deferReply();
            const limit = interaction.options.getInteger('limit') || 5;
            const recentReviews = getRecentReviews(limit);
            
            if (recentReviews.length === 0) {
                return await interaction.editReply({ content: '❌ لم يتم إنشاء أي تقييمات بعد!' });
            }
            
            const reviewsList = recentReviews.map((review, index) => {
                const commentPart = review.comment ? `\n💬 *${review.comment}*` : '';
                return `**${index + 1}. ${review.seller}** - ${starEmojis[review.stars]}\n👤 <@${review.userId}> • <t:${Math.floor(review.timestamp / 1000)}:R>${commentPart}\n`;
            }).join('\n');
            
            const totalReviews = loadReviews().length;
            const listEmbed = new EmbedBuilder()
                .setAuthor({ name: "RAKHA REVIEWS", iconURL: interaction.guild?.iconURL({ dynamic: true }) || client.user.displayAvatarURL() })
                .setTitle(`📝 آخر ${recentReviews.length} تقييمات`)
                .setColor(0xffffff)
                .setDescription(reviewsList)
                .setFooter({ text: `تم حفظ ${totalReviews} تقييم إجمالاً`, iconURL: client.user.displayAvatarURL() })
                .setTimestamp();
            
            await interaction.editReply({ embeds: [listEmbed] });
        }
    });

    client.login(TOKEN);
}

module.exports = runReviewBot;
