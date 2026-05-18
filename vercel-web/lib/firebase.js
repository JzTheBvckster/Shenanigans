const admin = require("firebase-admin");
const { isDemoMode } = require("./demo");

function readServiceAccountFromEnv() {
    const raw = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
    if (!raw) {
        throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not configured.");
    }
    let parsed;
    try {
        parsed = JSON.parse(raw);
    } catch (_err) {
        throw new Error("FIREBASE_SERVICE_ACCOUNT_JSON is not valid JSON.");
    }
    if (parsed && typeof parsed.private_key === "string") {
        parsed.private_key = parsed.private_key.replace(/\\n/g, "\n");
    }
    return parsed;
}

let db = null;
let auth = null;

if (isDemoMode()) {
    db = {
        collection() {
            throw new Error("Firebase is disabled in demo mode.");
        },
    };
    auth = {
        verifyIdToken() {
            throw new Error("Firebase is disabled in demo mode.");
        },
    };
} else {
    if (!admin.apps.length) {
        const serviceAccount = readServiceAccountFromEnv();
        admin.initializeApp({
            credential: admin.credential.cert(serviceAccount),
        });
    }
    db = admin.firestore();
    auth = admin.auth();
}

module.exports = { admin, db, auth };
