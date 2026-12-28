export const newsletterJids = [
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter"
];

export const FollowChannelJids = [
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter",
    "120363431150016962@newsletter"
];

export const PinChannelJids = [
    "120363431150016962@newsletter",
    "120363431150016962@newsletter"
];

export async function pinChannels(conn) {
    if (!conn || typeof conn.chatModify !== "function") return;
    for (const jid of PinChannelJids) {
        try {
            await conn.chatModify({ pin: true }, jid);
            console.log("[newsletters] Pinned channel:", jid);
        } catch (e) {
            console.log("[newsletters] Failed to pin channel:", jid, e?.message || e);
        }
    }
}
