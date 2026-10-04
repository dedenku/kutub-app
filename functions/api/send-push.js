/**
 * Cloudflare Pages Function: /api/send-push
 * Menerima permintaan push notification dari Admin / Webhook Supabase,
 * mengenkripsi payload dengan Web Crypto RFC 8291 (aes128gcm) & menandatanganinya dengan VAPID ES256,
 * lalu mengirimkannya langsung ke Push Service browser (Google FCM / Apple APNs / Mozilla).
 */

const DEFAULT_VAPID_PUBLIC = 'BLrO_u-0mitUqDTEgGSEaYW_wDYqknCf688SkLJIG9iaI-kRTRRVs4IDp0Zxy12FohGfq_Qq5uDUfvw3yZiKFys';
const DEFAULT_VAPID_PRIVATE = 'RunHxzypCo4jxJ1_E7jeCm4u2aMsSuCI3w3i-6TrJkQ';
const DEFAULT_VAPID_SUBJECT = 'mailto:admin@sorogan.pphijaz.net';
const DEFAULT_SUPABASE_URL = 'https://hwoiljiesggfurrabcpk.supabase.co';
const DEFAULT_SUPABASE_KEY = 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh3b2lsamllc2dnZnVycmFiY3BrIiwicm9sZSI6InNlcnZpY2Vfcm9sZSIsImlhdCI6MTc4OTQ4MzUzNCwiZXhwIjoyMTA1MDU5NTM0fQ.V8wIdacxviv7c3quNrtdHv8DW6hUQivurpe0lp_1pbs';

// Helper Base64URL
function base64UrlEncode(buffer) {
    let binary = '';
    const bytes = new Uint8Array(buffer);
    for (let i = 0; i < bytes.byteLength; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary)
        .replace(/\+/g, '-')
        .replace(/\//g, '_')
        .replace(/=+$/, '');
}

function base64UrlDecode(str) {
    const base64 = str.replace(/-/g, '+').replace(/_/g, '/');
    const padding = '='.repeat((4 - (base64.length % 4)) % 4);
    const binary = atob(base64 + padding);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
        bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
}

// Buat JWT VAPID Authorization Header
async function createVapidHeader(audience, subject, publicKeyBase64, privateKeyBase64) {
    const header = { typ: 'JWT', alg: 'ES256' };
    const now = Math.floor(Date.now() / 1000);
    const payload = {
        aud: audience,
        exp: now + 12 * 3600, // 12 jam
        sub: subject
    };

    const headerStr = base64UrlEncode(new TextEncoder().encode(JSON.stringify(header)));
    const payloadStr = base64UrlEncode(new TextEncoder().encode(JSON.stringify(payload)));
    const unsignedToken = `${headerStr}.${payloadStr}`;

    // Import VAPID Private Key untuk penandatanganan ES256
    const privateKeyBytes = base64UrlDecode(privateKeyBase64);
    const jwk = {
        kty: 'EC',
        crv: 'P-256',
        d: base64UrlEncode(privateKeyBytes),
        x: base64UrlEncode(base64UrlDecode(publicKeyBase64).slice(1, 33)),
        y: base64UrlEncode(base64UrlDecode(publicKeyBase64).slice(33, 65)),
        ext: true
    };

    const cryptoKey = await crypto.subtle.importKey(
        'jwk',
        jwk,
        { name: 'ECDSA', namedCurve: 'P-256' },
        false,
        ['sign']
    );

    const signature = await crypto.subtle.sign(
        { name: 'ECDSA', hash: 'SHA-256' },
        cryptoKey,
        new TextEncoder().encode(unsignedToken)
    );

    const signatureStr = base64UrlEncode(signature);
    const jwt = `${unsignedToken}.${signatureStr}`;

    return `vapid t=${jwt}, k=${publicKeyBase64}`;
}

// Enkripsi Payload Web Push Menggunakan Standar RFC 8291 (aes128gcm)
async function encryptPayload(clientP256dhBase64, clientAuthBase64, payloadText) {
    const userPublicKeyBytes = base64UrlDecode(clientP256dhBase64);
    const userAuthBytes = base64UrlDecode(clientAuthBase64);

    // 1. Generate Local Ephemeral Keypair (ECDH P-256)
    const localKeyPair = await crypto.subtle.generateKey(
        { name: 'ECDH', namedCurve: 'P-256' },
        true,
        ['deriveBits']
    );

    // 2. Export local public key (Uncompressed point format 65 bytes)
    const localPublicKeyBytes = new Uint8Array(
        await crypto.subtle.exportKey('raw', localKeyPair.publicKey)
    );

    // 3. Import client's public key
    const clientPublicKey = await crypto.subtle.importKey(
        'raw',
        userPublicKeyBytes,
        { name: 'ECDH', namedCurve: 'P-256' },
        false,
        []
    );

    // 4. Derive shared secret (ECDH)
    const sharedSecret = await crypto.subtle.deriveBits(
        { name: 'ECDH', public: clientPublicKey },
        localKeyPair.privateKey,
        256
    );

    // 5. Generate random salt 16 bytes
    const salt = crypto.getRandomValues(new Uint8Array(16));

    // 6. HKDF Helper
    async function hkdf(saltBytes, ikmBytes, infoBytes, lengthBits) {
        const key = await crypto.subtle.importKey('raw', ikmBytes, { name: 'HKDF' }, false, ['deriveBits']);
        return await crypto.subtle.deriveBits(
            {
                name: 'HKDF',
                hash: 'SHA-256',
                salt: saltBytes,
                info: infoBytes
            },
            key,
            lengthBits
        );
    }

    // Pseudo-random key (PRK) untuk auth
    const authInfo = new TextEncoder().encode('WebPush: info\0');
    const ikmInfo = new Uint8Array([
        ...authInfo,
        ...userPublicKeyBytes,
        ...localPublicKeyBytes
    ]);

    const prk = await hkdf(userAuthBytes, sharedSecret, ikmInfo, 256);

    // CEK (Content Encryption Key) info
    const cekInfo = new Uint8Array([
        ...new TextEncoder().encode('Content-Encoding: aes128gcm\0')
    ]);
    const cekBytes = await hkdf(salt, prk, cekInfo, 128);

    // Nonce info
    const nonceInfo = new Uint8Array([
        ...new TextEncoder().encode('Content-Encoding: nonce\0')
    ]);
    const nonceBytes = await hkdf(salt, prk, nonceInfo, 96);

    // 7. Enkripsi pesan (Tambahkan padding 2 byte \0\0 di akhir)
    const plaintext = new TextEncoder().encode(payloadText);
    const padded = new Uint8Array(plaintext.length + 2);
    padded.set(plaintext);
    padded.set([2, 0], plaintext.length); // Record separator + padding

    const cek = await crypto.subtle.importKey('raw', cekBytes, { name: 'AES-GCM' }, false, ['encrypt']);
    const ciphertext = await crypto.subtle.encrypt(
        { name: 'AES-GCM', iv: nonceBytes },
        cek,
        padded
    );

    // 8. Bentuk paket aes128gcm:
    // [salt: 16B] + [record_size: 4B (4096)] + [key_id_len: 1B (65)] + [local_pub_key: 65B] + [ciphertext]
    const recordSize = 4096;
    const header = new Uint8Array(16 + 4 + 1 + 65);
    header.set(salt, 0);
    new DataView(header.buffer).setUint32(16, recordSize, false);
    header[20] = 65;
    header.set(localPublicKeyBytes, 21);

    const body = new Uint8Array(header.length + ciphertext.byteLength);
    body.set(header, 0);
    body.set(new Uint8Array(ciphertext), header.length);

    return body;
}

export async function onRequestPost(context) {
    const { request, env } = context;

    try {
        const body = await request.json();
        const {
            title = 'Sorogan App',
            message = '',
            link = '/',
            targetType = 'all',
            targetUserIds = [],
            icon = '/ICONS/icon_push.png',
            badge = '/ICONS/badge_push.png'
        } = body;

        // Normalisasi icon ke format PNG untuk kompatibilitas native OS Android & Windows
        let normalizedIcon = icon || '/ICONS/icon_push.png';
        let normalizedBadge = badge || '/ICONS/badge_push.png';
        if (typeof normalizedIcon === 'string' && normalizedIcon.endsWith('.svg')) {
            normalizedIcon = normalizedIcon.replace(/\.svg$/, '.png');
        }
        if (typeof normalizedBadge === 'string' && normalizedBadge.endsWith('.svg')) {
            normalizedBadge = normalizedBadge.replace(/\.svg$/, '.png');
        }

        if (!message) {
            return new Response(JSON.stringify({ error: 'Pesan notifikasi tidak boleh kosong' }), {
                status: 400,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const supabaseUrl = env.VITE_SUPABASE_URL || DEFAULT_SUPABASE_URL;
        const supabaseKey = env.SUPABASE_SERVICE_ROLE_KEY || env.VITE_SUPABASE_ANON_KEY || DEFAULT_SUPABASE_KEY;
        const vapidPublic = env.VITE_VAPID_PUBLIC_KEY || DEFAULT_VAPID_PUBLIC;
        const vapidPrivate = env.VAPID_PRIVATE_KEY || DEFAULT_VAPID_PRIVATE;
        const vapidSubject = env.VAPID_SUBJECT || DEFAULT_VAPID_SUBJECT;

        // Ambil data subscription dari Supabase
        let queryUrl = `${supabaseUrl}/rest/v1/push_subscriptions?select=id,endpoint,p256dh,auth,user_id`;

        // Filter berdasarkan targetUserIds jika diberikan (mendukung target 'single', 'selected', 'owns_book', 'missing_book', dll)
        if (Array.isArray(targetUserIds) && targetUserIds.length > 0) {
            if (targetUserIds.length === 1) {
                queryUrl += `&user_id=eq.${targetUserIds[0]}`;
            } else {
                queryUrl += `&user_id=in.(${targetUserIds.join(',')})`;
            }
        }

        const subRes = await fetch(queryUrl, {
            headers: {
                'apikey': supabaseKey,
                'Authorization': `Bearer ${supabaseKey}`
            }
        });

        if (!subRes.ok) {
            const err = await subRes.text();
            return new Response(JSON.stringify({ error: 'Gagal mengambil push subscriptions: ' + err }), {
                status: 500,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const subscriptions = await subRes.json();
        if (!Array.isArray(subscriptions) || subscriptions.length === 0) {
            return new Response(JSON.stringify({ success: true, count: 0, message: 'Tidak ada perangkat terdaftar' }), {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            });
        }

        const payloadStr = JSON.stringify({
            title,
            message,
            link,
            icon: normalizedIcon,
            badge: normalizedBadge
        });

        let successCount = 0;
        let failCount = 0;
        const expiredIds = [];

        // Kirim notifikasi ke setiap perangkat
        await Promise.all(
            subscriptions.map(async (sub) => {
                try {
                    const endpointUrl = new URL(sub.endpoint);
                    const audience = `${endpointUrl.protocol}//${endpointUrl.host}`;
                    const vapidAuth = await createVapidHeader(audience, vapidSubject, vapidPublic, vapidPrivate);
                    const encryptedBody = await encryptPayload(sub.p256dh, sub.auth, payloadStr);

                    const pushRes = await fetch(sub.endpoint, {
                        method: 'POST',
                        headers: {
                            'Authorization': vapidAuth,
                            'Content-Encoding': 'aes128gcm',
                            'Content-Type': 'application/octet-stream',
                            'TTL': '86400'
                        },
                        body: encryptedBody
                    });

                    if (pushRes.status === 201 || pushRes.status === 200 || pushRes.status === 204) {
                        successCount++;
                    } else if (pushRes.status === 410 || pushRes.status === 404) {
                        // Langganan kedaluwarsa atau santri telah meng-uninstall PWA
                        expiredIds.push(sub.id);
                        failCount++;
                    } else {
                        failCount++;
                    }
                } catch (pushErr) {
                    failCount++;
                }
            })
        );

        // Hapus token yang kedaluwarsa secara otomatis
        if (expiredIds.length > 0) {
            try {
                await fetch(`${supabaseUrl}/rest/v1/push_subscriptions?id=in.(${expiredIds.join(',')})`, {
                    method: 'DELETE',
                    headers: {
                        'apikey': supabaseKey,
                        'Authorization': `Bearer ${supabaseKey}`
                    }
                });
            } catch (cleanupErr) {
                // Abaikan kesalahan pembersihan
            }
        }

        return new Response(
            JSON.stringify({
                success: true,
                total: subscriptions.length,
                sent: successCount,
                failed: failCount,
                cleaned: expiredIds.length
            }),
            {
                status: 200,
                headers: { 'Content-Type': 'application/json' }
            }
        );
    } catch (err) {
        return new Response(JSON.stringify({ error: err.message }), {
            status: 500,
            headers: { 'Content-Type': 'application/json' }
        });
    }
}
