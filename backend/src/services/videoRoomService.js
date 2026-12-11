import { RoomServiceClient } from "livekit-server-sdk";

export function getLiveKitConfig() {
    const url = process.env.LIVEKIT_URL;
    const apiKey = process.env.LIVEKIT_API_KEY;
    const apiSecret = process.env.LIVEKIT_API_SECRET;
    if (!url || !apiKey || !apiSecret) return null;
    return { url, apiKey, apiSecret };
}

export function roomNameForAppointment(appointmentId) {
    return `pathway-apt-${appointmentId}`;
}

/**
 * Ends the live video room of an appointment (everyone in it is disconnected).
 * Called when an appointment is completed, cancelled or rejected. Never throws.
 */
export async function closeVideoRoom(appointmentId) {
    const config = getLiveKitConfig();
    if (!config) return;
    try {
        const host = config.url.replace(/^ws(s?):\/\//i, "http$1://");
        const client = new RoomServiceClient(host, config.apiKey, config.apiSecret);
        await client.deleteRoom(roomNameForAppointment(appointmentId));
    } catch (error) {
        // A room that was never opened (or already closed) is not an error here.
        if (!/not.?found/i.test(String(error?.message))) {
            console.error("Close video room error:", error?.message);
        }
    }
}
