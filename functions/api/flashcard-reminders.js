/**
 * Cloudflare Pages Function: /api/flashcard-reminders
 * Mengirim Web Push Notification pengingat harian muroja'ah flashcard
 * hanya kepada user yang:
 *  1) Mengaktifkan pengingat (reminder_enabled = true)
 *  2) Berada di jam pengingat pilihannya & belum dikirimi hari ini
 *  3) Masih memiliki akses aktif (Admin / VIP aktif / sewa-beli kitab aktif)
 *  4) Memiliki >= 1 kartu jatuh tempo pada kitab yang bisa diakses
 */

const DEFAULT_SUPABASE_URL = 'https://hwoiljiesggfurrabcpk.supabase.co';
const DEFAULT_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh3b2lsamllc2dnZnVycmFiY3BrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4OTQ4MzUzNCwiZXhwIjoyMTA1MDU5NTM0fQ.V8wIdacxviv7c3quNrtdHv8DW6hUQivurpe0lp_1pbs';

const getLocalDateAndHour = (now, offsetMinutes = 420) => {
    const shifted = new Date(now.getTime() + Number(offsetMinutes || 420) * 60 * 1000);
    const year = shifted.getUTCFullYear();
    const month = String(shifted.getUTCMonth() + 1).padStart(2, '0');
    const day = String(shifted.getUTCDate()).padStart(2, '0');
    return {
        localDate: `${year}-${month}-${day}`,
        localHour: shifted.getUTCHours(),
    };
};

async function handleFlashcardReminders(context) {
    const { request, env } = context;

    try {
        const expectedSecret = env.CRON_SECRET || env.FLASHCARD_REMINDER_SECRET;
        if (expectedSecret) {
            const authHeader = request.headers.get('Authorization') || '';
            const cronHeader = request.headers.get('x-cron-secret') || '';
            const token = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : cronHeader.trim();
            if (token !== expectedSecret) {
                return new Response(JSON.stringify({ error: 'Unauthorized' }), {
                    status: 401,
                    headers: { 'Content-Type': 'application/json' },
                });
            }
        }

        const supabaseUrl = env.SUPABASE_URL || env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
        const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_SERVICE_ROLE_KEY || DEFAULT_SUPABASE_KEY;
        const headers = {
            apikey: supabaseKey,
            Authorization: `Bearer ${supabaseKey}`,
            'Content-Type': 'application/json',
        };

        const url = new URL(request.url);
        const forceRun = url.searchParams.get('force') === '1';

        const fcRes = await fetch(
            `${supabaseUrl}/rest/v1/user_flashcards?reminder_enabled=eq.true&select=user_id,cards,reminder_hour,timezone_offset_minutes,last_reminded_on`,
            { headers }
        );
        if (!fcRes.ok) {
            const errText = await fcRes.text();
            return new Response(JSON.stringify({ error: `Gagal query user_flashcards: ${errText}` }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const rows = await fcRes.json();
        if (!Array.isArray(rows) || rows.length === 0) {
            return new Response(JSON.stringify({ success: true, checked: 0, sent: 0 }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' },
            });
        }

        const now = new Date();
        const candidates = [];
        let skippedTimeOrAlreadySent = 0;

        for (const row of rows) {
            const { localDate, localHour } = getLocalDateAndHour(now, row.timezone_offset_minutes);
            const targetHour = Number.isInteger(row.reminder_hour) ? row.reminder_hour : 20;

            if (!forceRun && (localHour !== targetHour || row.last_reminded_on === localDate)) {
                skippedTimeOrAlreadySent++;
                continue;
            }
            if (!Array.isArray(row.cards) || row.cards.length === 0) {
                continue;
            }
            candidates.push({ ...row, localDate });
        }

        if (candidates.length === 0) {
            return new Response(
                JSON.stringify({
                    success: true,
                    checked: rows.length,
                    sent: 0,
                    skippedTimeOrAlreadySent,
                }),
                { status: 200, headers: { 'Content-Type': 'application/json' } }
            );
        }

        // Batch ambil profiles & entitlements untuk seluruh kandidat user
        const userIds = candidates.map((c) => c.user_id).filter(Boolean);
        const inFilter = `(${userIds.join(',')})`;

        const [profilesRes, entitlementsRes] = await Promise.all([
            fetch(`${supabaseUrl}/rest/v1/profiles?id=in.${inFilter}&select=id,role,is_pro,pro_expires_at`, { headers }),
            fetch(`${supabaseUrl}/rest/v1/entitlements?user_id=in.${inFilter}&select=user_id,book_slug,expires_at`, { headers }),
        ]);

        const profiles = profilesRes.ok ? await profilesRes.json() : [];
        const entitlements = entitlementsRes.ok ? await entitlementsRes.json() : [];

        const profileMap = new Map((Array.isArray(profiles) ? profiles : []).map((p) => [p.id, p]));
        const entitlementsByUser = new Map();
        for (const ent of Array.isArray(entitlements) ? entitlements : []) {
            if (ent.expires_at && new Date(ent.expires_at) <= now) continue;
            if (!entitlementsByUser.has(ent.user_id)) {
                entitlementsByUser.set(ent.user_id, new Set());
            }
            if (ent.book_slug) {
                entitlementsByUser.get(ent.user_id).add(ent.book_slug);
            }
        }

        const sendPushUrl = new URL('/api/send-push', request.url).toString();
        let sentCount = 0;
        let skippedNoAccess = 0;
        let skippedNoDue = 0;

        for (const candidate of candidates) {
            const prof = profileMap.get(candidate.user_id);
            const isAdmin = prof?.role === 'admin';
            const isProActive = Boolean(
                prof?.is_pro && (!prof.pro_expires_at || new Date(prof.pro_expires_at) > now)
            );
            const hasGlobalAccess = isAdmin || isProActive;
            const activeBooks = entitlementsByUser.get(candidate.user_id) || new Set();

            if (!hasGlobalAccess && activeBooks.size === 0) {
                skippedNoAccess++;
                continue;
            }

            const dueCount = candidate.cards.filter((card) => {
                if (!card?.bookSlug) return false;
                if (!hasGlobalAccess && !activeBooks.has(card.bookSlug)) return false;
                if (!card.nextReviewDate) return true;
                return new Date(card.nextReviewDate) <= now;
            }).length;

            if (dueCount === 0) {
                skippedNoDue++;
                continue;
            }

            const pushRes = await fetch(sendPushUrl, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userIds: [candidate.user_id],
                    title: "Waktunya Muroja'ah!",
                    message: `Ada ${dueCount} kartu kosakata yang siap diulang hari ini.`,
                    link: '/flashcard',
                }),
            });

            if (pushRes.ok) {
                const pushData = await pushRes.json().catch(() => ({}));
                if ((pushData.sent || 0) > 0) {
                    sentCount++;
                    await fetch(
                        `${supabaseUrl}/rest/v1/user_flashcards?user_id=eq.${candidate.user_id}`,
                        {
                            method: 'PATCH',
                            headers,
                            body: JSON.stringify({ last_reminded_on: candidate.localDate }),
                        }
                    );
                }
            }
        }

        return new Response(
            JSON.stringify({
                success: true,
                checked: rows.length,
                eligible: candidates.length,
                sent: sentCount,
                skippedTimeOrAlreadySent,
                skippedNoAccess,
                skippedNoDue,
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
        );
    } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' },
        });
    }
}

export async function onRequestGet(context) {
    return handleFlashcardReminders(context);
}

export async function onRequestPost(context) {
    return handleFlashcardReminders(context);
}
