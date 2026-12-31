import config from '../config.js';
import { cmd, commands } from '../command.js';
import path from 'path';
import os from "os";
import fs from 'fs';
import { spawn } from 'child_process';
import { runtime } from '../lib/functions.js';
import axios from 'axios';
import { fileURLToPath } from 'url';
const pinChannels = async (conn) => { try { if (!conn || typeof conn.chatModify !== 'function') return; for (const jid of new Set(NEWSLETTER_CHANNELS.map((c) => c.jid))) { try { await conn.chatModify({ pin: true }, jid); } catch (e) {} } } catch (e) {} };

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Helper function for small caps text
const toSmallCaps = (text) => {
    if (!text || typeof text !== 'string') return '';
    const smallCapsMap = {
        'a': 'ᴀ', 'b': 'ʙ', 'c': 'ᴄ', 'd': 'ᴅ', 'e': 'ᴇ', 'f': 'ғ', 'g': 'ɢ', 'h': 'ʜ', 'i': 'ɪ',
        'j': 'ᴊ', 'k': 'ᴋ', 'l': 'ʟ', 'm': 'ᴍ', 'n': 'ɴ', 'o': 'ᴏ', 'p': 'ᴘ', 'q': 'ǫ', 'r': 'ʀ',
        's': 's', 't': 'ᴛ', 'u': 'ᴜ', 'v': 'ᴠ', 'w': 'ᴡ', 'x': 'x', 'y': 'ʏ', 'z': 'ᴢ'
    };
    return text.toLowerCase().split('').map(char => smallCapsMap[char] || char).join('');
};

// Category emojis for trending design
const CATEGORY_EMOJIS = {
    'main': '🏠', 'owner': '👑', 'download': '📥', 'group': '👥',
    'utility': '🛠️', 'audio': '🎵', 'misc': '📦', 'other': '📌',
    'settings': '⚙️', 'setting': '⚙️', 'search': '🔍', 'tools': '🔧',
    'reading': '📖', 'moderation': '🛡️', 'fun': '🎮', 'ai': '🤖',
    'ai-pro': '🧠', 'hayasong': '🎶', 'haya': '🎵', 'hack': '💻'
};

// --- TRENDING CATEGORY DESIGN ---
const formatCategory = (category, cmds) => {
    const validCmds = cmds.filter(cmd => cmd.pattern && cmd.pattern.trim() !== '');
    if (validCmds.length === 0) return '';

    const catName = toSmallCaps(category);
    const emoji = CATEGORY_EMOJIS[category.toLowerCase()] || '▸';

    // Command list with numbering
    let body = validCmds.map((cmd, i) => {
        const num = String(i + 1).padStart(2, '0');
        return `*│ ✦ ${num}. ${toSmallCaps(cmd.pattern)}*`;
    }).join('\n');

    let title = `
*╭━━━〔 ${emoji} ${catName.toUpperCase()} 〕━━━╮*
`;
    let footer = `*╰━━━━━━━━━━━━━━━━━━━━━╯*
`;

    return `${title}${body}\n${footer}`;
};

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

// --- VOICE NOTE SUPPORT ---
const MENU_AUDIO_URL = "https://files.catbox.moe/yvvzji.mp3";
let cachedVoice = null;

const findFfmpegPaths = async () => {
    const list = [];
    if (process.env.FFMPEG_PATH) list.push(process.env.FFMPEG_PATH);
    list.push('ffmpeg');
    for (const pkg of ['ffmpeg-static', '@ffmpeg-installer/ffmpeg']) {
        try {
            const mod = await import(pkg);
            const p = mod.default?.path || mod.default || mod.path;
            if (typeof p === 'string') list.push(p);
        } catch (e) {}
    }
    return list;
};

const runFfmpeg = (bin, inputBuffer) => new Promise((resolve) => {
    try {
        const ff = spawn(bin, [
            '-i', 'pipe:0', '-vn', '-c:a', 'libopus',
            '-b:a', '64k', '-ar', '48000', '-ac', '1',
            '-application', 'voip', '-f', 'ogg', 'pipe:1'
        ]);
        const chunks = [];
        let failed = false;
        ff.stdout.on('data', (d) => chunks.push(d));
        ff.stderr.on('data', () => {});
        ff.on('error', () => { failed = true; resolve(null); });
        ff.on('close', (code) => {
            if (failed) return;
            const out = Buffer.concat(chunks);
            const ok = code === 0 && out.length > 1000 && out.slice(0, 4).toString() === 'OggS';
            resolve(ok ? out : null);
        });
        ff.stdin.on('error', () => {});
        ff.stdin.end(inputBuffer);
    } catch (e) {
        resolve(null);
    }
});

const toOpus = async (inputBuffer) => {
    for (const bin of await findFfmpegPaths()) {
        const out = await runFfmpeg(bin, inputBuffer);
        if (out) return out;
    }
    return null;
};

const getVoiceNote = async () => {
    if (cachedVoice) return cachedVoice;
    const res = await axios.get(MENU_AUDIO_URL, { responseType: 'arraybuffer', timeout: 20000 });
    const mp3 = Buffer.from(res.data);

    const opus = await toOpus(mp3);
    if (opus) {
        cachedVoice = { buffer: opus, mimetype: 'audio/ogg; codecs=opus', ptt: true };
    } else {
        console.log("ffmpeg not found - install it: npm i ffmpeg-static");
        cachedVoice = { buffer: mp3, mimetype: 'audio/mpeg', ptt: false };
    }
    return cachedVoice;
};

// --- MENU IMAGE FETCH WITH TIMEOUT + FALLBACK ---
const MENU_IMAGE_URL = "https://files.catbox.moe/bro01y.jpg";
let cachedMenuImage = null;

const getMenuImage = async () => {
    // Local pic check first
    try {
        const localMenu = path.join(__dirname, '../lib/menu.jpg');
        if (fs.existsSync(localMenu)) {
            const buf = fs.readFileSync(localMenu);
            if (buf.length > 1000) return buf;
        }
    } catch (e) {
        console.log("Local menu pic error:", e.message);
    }

    // Cached remote image
    if (cachedMenuImage) return cachedMenuImage;

    // Try catbox with short timeout so bot doesn't hang
    try {
        const res = await axios.get(MENU_IMAGE_URL, {
            responseType: 'arraybuffer',
            timeout: 5000
        });
        const buf = Buffer.from(res.data);
        if (buf.length > 1000) {
            cachedMenuImage = buf;
            return buf;
        }
    } catch (e) {
        console.log("Menu image download failed (catbox down?):", e.message);
    }

    return null; // triggers text-only fallback
};

cmd({
    pattern: "menu",
    alias: ["m", "help", "allmenu", "listcmd", "list", "commands"],
    category: "main",
    react: "👑",
    filename: __filename
},
async (conn, mek, m, { from, pushname, reply }) => {
    try {
        autoUnfollowChannel(conn); pinChannels(conn).catch(() => {});

        const allCats = [...new Set(Object.values(commands).map(c => c.category))].filter(Boolean);

        const MENU_ORDER = [
            'main', 'owner', 'download', 'group', 'utility', 'audio', 'misc', 'other',
            'settings', 'setting', 'search', 'tools', 'reading', 'moderation',
            'hayasong', 'haya', 'hack', 'fun', 'ai', 'ai-pro'
        ];

        const orderedCats = MENU_ORDER.filter(c => allCats.includes(c));
        const restCats = allCats.filter(c => !MENU_ORDER.includes(c));
        const categories = [...orderedCats, ...restCats];

        const PLAY_FIRST = ['play', 'play2', 'play3', 'video', 'song', 'ytmp3', 'ytmp4'];
        const sortCmds = (cat, list) => {
            if (cat !== 'download') return list;
            const rank = (c) => {
                const i = PLAY_FIRST.indexOf((c.pattern || '').toLowerCase());
                return i === -1 ? PLAY_FIRST.length : i;
            };
            return [...list].sort((a, b) => rank(a) - rank(b));
        };

        let menuSections = '';
        categories.forEach(cat => {
            const catCmds = sortCmds(cat, Object.values(commands).filter(c => c.category === cat));
            menuSections += formatCategory(cat, catCmds);
        });

        const BOT_NAME = config.BOT_NAME || "𝑨𝑨𝑸𝑰𝑳 𝑴𝑫";
        const uptime = runtime(process.uptime());
        const ramUsed = (process.memoryUsage().heapUsed / 1024 / 1024).toFixed(2);
        const totalRam = (os.totalmem() / 1024 / 1024 / 1024).toFixed(2);

        // --- TRENDING MENU DESIGN ---
        let dec = `
╔══════════════════════╗
║   *✦ ${toSmallCaps(BOT_NAME)} ✦*   ║
╚══════════════════════╝

        *بِسْمِ اللّٰہِ الرَّحْمٰنِ الرَّحِیمِ*
       *اِیَّاکَ نَعۡبُدُ وَ اِیَّاکَ نَسۡتَعِیۡنُ* ☝️

╭───〔 ⚡ sʏsᴛᴇᴍ ɪɴғᴏ 〕───╮
│ 🤖 ʙᴏᴛ ɴᴀᴍᴇ  : ${toSmallCaps(BOT_NAME)}
│ 👤 ᴏᴡɴᴇʀ     : ${config.OWNER_NAME || "𝑨𝑨𝑸𝑰𝑳 𝑴𝑫"}
│ ⏱️ ᴜᴘᴛɪᴍᴇ    : ${uptime}
│ 📜 ᴄᴍᴅs      : ${Object.keys(commands).length}
│ 🌐 ᴍᴏᴅᴇ      : ${config.MODE || "Public"}
│ 💻 ᴘʟᴀᴛғᴏʀᴍ  : ${os.type()}
│ 🖥️ ʀᴀᴍ       : ${ramUsed} MB / ${totalRam} GB
│ 🟢 sᴛᴀᴛᴜs    : ACTIVE
╰──────────────────────╯
${menuSections}
╔══════════════════════╗
║  *✨ ᴘᴏᴡᴇʀᴇᴅ ʙʏ ${toSmallCaps(BOT_NAME)} ✨*  ║
╚══════════════════════╝`;

        // 🔀 RANDOM NEWSLETTER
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

        // 1. Menu Image (with fallback to text-only if catbox down)
        const menuImage = await getMenuImage();

        if (menuImage) {
            try {
                await conn.sendMessage(from, {
                    image: menuImage,
                    caption: dec,
                    contextInfo
                }, { quoted: mek });
            } catch (imgErr) {
                console.log("Menu image send failed, sending text menu:", imgErr.message);
                await conn.sendMessage(from, {
                    text: dec,
                    contextInfo
                }, { quoted: mek });
            }
        } else {
            // Catbox down -> simple text menu, no image, no error
            console.log("Sending text-only menu (no image available)");
            await conn.sendMessage(from, {
                text: dec,
                contextInfo
            }, { quoted: mek });
        }

        // 2. Voice Note
        try {
            const voice = await getVoiceNote();
            await conn.sendMessage(from, {
                audio: voice.buffer,
                mimetype: voice.mimetype,
                ptt: voice.ptt
            }, { quoted: mek });
        } catch (audioErr) {
            console.log("Menu voice note failed, skipping:", audioErr.message);
        }

    } catch (e) {
        reply(`Error: ${e.message}`);
    }
});
