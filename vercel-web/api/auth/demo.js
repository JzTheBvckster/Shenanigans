const { withSecurity } = require("../../lib/security");
const { createSession, setSessionCookie } = require("../../lib/session");
const {
    buildDemoUser,
    getDemoRedirect,
    isDemoMode,
    listDemoRoles,
    normalizeDemoRole,
} = require("../../lib/demo");

module.exports = withSecurity(async function handler(req, res) {
    if (req.method !== "POST") {
        res.setHeader("Allow", "POST");
        return res.status(405).json({ ok: false, error: "Method not allowed." });
    }

    if (!isDemoMode()) {
        return res.status(403).json({ ok: false, error: "Demo mode is disabled." });
    }

    const requestedRole = normalizeDemoRole(req.body && req.body.role);
    const demoUser = buildDemoUser(requestedRole);
    const sessionId = await createSession(demoUser, "", "");
    setSessionCookie(res, sessionId);

    return res.status(200).json({
        ok: true,
        data: {
            user: demoUser,
            redirect: getDemoRedirect(requestedRole),
            demo: true,
            availableRoles: listDemoRoles(),
        },
    });
}, { maxRequests: 20 });
