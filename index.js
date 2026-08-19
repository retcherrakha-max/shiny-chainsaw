require('dotenv').config();
const express = require('express');
const path = require('path');
const fs = require('fs');

const runReviewBot = require('./bots/reviewBot');
const runTicketBot = require('./bots/ticketBot');
const runModerationBot = require('./bots/moderationBot');
const runAnnouncementsBot = require('./bots/announcementsBot');
const runWelcomeBot = require('./bots/welcomeBot');

const app = express();

// Serve licenses over HTTP API for client activation verification
app.get('/licenses.json', (req, res) => {
    const appJsonPath = 'C:\\Users\\mnhbv\\Desktop\\Rakha Store Name Changer\\licenses.json';
    if (fs.existsSync(appJsonPath)) {
        res.sendFile(appJsonPath);
    } else {
        res.json({});
    }
});

app.get('/api/verify', (req, res) => {
    const key = req.query.key;
    const appJsonPath = 'C:\\Users\\mnhbv\\Desktop\\Rakha Store Name Changer\\licenses.json';
    if (!key || !fs.existsSync(appJsonPath)) {
        return res.json({ valid: false });
    }
    try {
        const dict = JSON.parse(fs.readFileSync(appJsonPath, 'utf8'));
        for (const k in dict) {
            if (k.trim().toLowerCase() === key.trim().toLowerCase()) {
                return res.json({
                    valid: true,
                    discord_username: dict[k].discord_username,
                    avatar_url: dict[k].avatar_url
                });
            }
        }
    } catch (e) { console.error("Error reading licenses API:", e); }
    return res.json({ valid: false });
});

app.get('/api/version', (req, res) => {
    res.json({
        version: '1.0.0',
        download_url: 'https://discord.gg/mPqjZnrXbU'
    });
});

app.get('/', (req, res) => {
    res.send('RAKHA SYSTEM 5-BOT SUITE & LICENSE API IS ONLINE');
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
    console.log(`🌐 Master Web server & License API listening on port ${PORT}`);
});

process.on('unhandledRejection', (error) => {
    if (error?.code === 10062) return;
    console.error('[unhandledRejection]', error);
});

process.on('uncaughtException', (error) => {
    if (error?.code === 10062) return;
    console.error('[uncaughtException]', error);
});

console.log('🚀 Launching RAKHA SYSTEM 5-BOT Suite...');
runReviewBot();
runTicketBot();
runModerationBot();
runAnnouncementsBot();
runWelcomeBot();
