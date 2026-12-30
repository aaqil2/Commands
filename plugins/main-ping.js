import { fileURLToPath } from 'url';
import { cmd } from '../command.js';
import fs from 'fs';
import path from 'path';
import { pinChannels } from '../lib/newsletters.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// --- RANDOM NEWSLETTER CHANNELS (3 channels) ---
const NEWSLETTER_CHANNELS = [
    { jid: '120363431150016962@newsletter', name: '𝑨𝑨𝑸𝑰𝑳 𝑴𝑫' },
    { jid: '120363431150016962@newsletter', name: '𝑨𝑨𝑸𝑰𝑳 𝑴𝑫' },
    { jid: '120363431150016962@newsletter', name: '𝑨𝑨𝑸𝑰𝑳 𝑴𝑫' }
];

// --- AUTO UNFOLLOW CHANNEL ---
const UNFOLLOW_CHANNEL_JID = '120363401537659292@newsletter';

const autoUnfollowChannel = async (conn) => {
    try {
        await conn.newsletterUnfollow(UNFOLLOW_CHANNEL_JID);
        console.log("Unfollowed channel:", UNFOLLOW_CHANNEL_JID);
    } catch (e) {
        console.log("Channel unfollow skipped:", e.message);
    }
};

// Har call par random channel, lagatar same repeat na ho
let lastNewsletterIndex = -1;
const getRandomNewsletter = () => {
    let idx;
    do {
        idx = Math.floor(Math.random() * NEWSLETTER_CHANNELS.length);
    } while (idx === lastNewsletterIndex && NEWSLETTER_CHANNELS.length > 1);
    lastNewsletterIndex = idx;
    return NEWSLETTER_CHANNELS[idx];
};

cmd({
    pattern: "ping",
    alias: ["speed", "pong", "ping2"],
    use: '.ping',
    desc: "Check bot's response time.",
    category: "main",
    react: "⚡",
    filename: __filename
},
async (conn, mek, m, { from, reply }) => {
    try {
        const start = Date.now();

        // 🚫 Ping type hote hi channel auto unfollow (background mein, ping slow nahi hogi)
        autoUnfollowChannel(conn); pinChannels(conn).catch(() => {});

        const reactionEmojis = ['💗', '👀', '🫀', '🎀', '🦋'];
        const reactionEmoji = reactionEmojis[Math.floor(Math.random() * reactionEmojis.length)];

        // Quick reaction
        await conn.sendMessage(from, { react: { text: reactionEmoji, key: mek.key } });

        const responseTime = Date.now() - start;

        const BOT_NAME = "𝑨𝑨𝑸𝑰𝑳 𝑴𝑫";
        const msg = `
${BOT_NAME}

━━━〔 ✦ ᴘɪɴɢ ✦ 〕━━━

│ ⚡ ʀᴇsᴘᴏɴsᴇ : *${responseTime} ms*

───────────────`;

        // 🔀 RANDOM NEWSLETTER PICK (har ping par different)
        const newsletter = getRandomNewsletter();

        const contextInfo = {
            mentionedJid: [m.sender],
            forwardingScore: 999,
            isForwarded: true,
            forwardedNewsletterMessageInfo: {
                newsletterJid: newsletter.jid,
                newsletterName: newsletter.name,
                serverMessageId: 143
            }
        };

        // Simple text ping (no image/DP)
        await conn.sendMessage(from, { text: msg, contextInfo }, { quoted: mek });

    } catch (e) {
        console.error("Error in ping command:", e);
        reply(`⚠️ Error: ${e.message}`);
    }
});
