import { fileURLToPath } from 'url';
import { cmd } from '../command.js';
import { pinChannels } from '../lib/newsletters.js';

const __filename = fileURLToPath(import.meta.url);

// --- RANDOM NEWSLETTER CHANNELS ---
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

        autoUnfollowChannel(conn);
        pinChannels(conn).catch(() => {});

        const reactionEmojis = ['💗', '👀', '🫀', '🎀', '🦋'];
        const reactionEmoji = reactionEmojis[Math.floor(Math.random() * reactionEmojis.length)];

        await conn.sendMessage(from, { react: { text: reactionEmoji, key: mek.key } });

        const responseTime = Date.now() - start;

        const BOT_NAME = "𝑨𝑨𝑸𝑰𝑳 𝑴𝑫";
        const msg = `
${BOT_NAME}

━━━〔 ✦ ᴘɪɴɢ ✦ 〕━━━

│ ⚡ ʀᴇsᴘᴏɴsᴇ : *${responseTime} ms*

───────────────`;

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

        await conn.sendMessage(from, { text: msg, contextInfo }, { quoted: mek });

    } catch (e) {
        console.error("Error in ping command:", e);
        reply(`⚠️ Error: ${e.message}`);
    }
});
