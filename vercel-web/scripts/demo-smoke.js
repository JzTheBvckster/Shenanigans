const BASE_URL = String(process.env.BASE_URL || "http://localhost:3000").replace(/\/+$/, "");

const ROLE_CHECKS = [
  {
    role: "MANAGING_DIRECTOR",
    redirect: "/app",
    checks: [
      ["summary", "/api/dashboard/summary"],
      ["projects", "/api/projects"],
      ["employees", "/api/employees"],
      ["invoices", "/api/finance/invoices"],
      ["tasks", "/api/workspace/tasks"],
    ],
  },
  {
    role: "PROJECT_MANAGER",
    redirect: "/pm-workspace",
    checks: [
      ["summary", "/api/dashboard/summary"],
      ["projects", "/api/projects"],
      ["employees", "/api/employees?includeManagedTeam=true"],
      ["tasks", "/api/workspace/tasks"],
    ],
  },
  {
    role: "EMPLOYEE",
    redirect: "/workspace",
    checks: [
      ["summary", "/api/dashboard/summary"],
      ["projects", "/api/projects"],
      ["tasks", "/api/workspace/tasks"],
      ["notifications", "/api/workspace/notifications"],
    ],
  },
];

function assert(condition, message) {
  if (!condition) {
    throw new Error(message);
  }
}

async function readJson(response, label) {
  const text = await response.text();
  try {
    return JSON.parse(text);
  } catch (err) {
    throw new Error(`${label} returned non-JSON (${response.status}): ${text.slice(0, 180)}`);
  }
}

function sessionCookieFrom(response) {
  const raw = response.headers.get("set-cookie") || "";
  return raw.split(";")[0];
}

async function request(path, options = {}) {
  const response = await fetch(`${BASE_URL}${path}`, options);
  const body = await readJson(response, path);
  return { response, body };
}

async function expectStatus(label, path, expectedStatus, options = {}) {
  const result = await request(path, options);
  assert(
    result.response.status === expectedStatus,
    `${label} expected ${expectedStatus}, got ${result.response.status}`,
  );
  return result;
}

async function runRoleSmoke(config) {
  const login = await request("/api/auth/demo", {
    method: "POST",
    headers: { "content-type": "application/json" },
    body: JSON.stringify({ role: config.role }),
  });
  assert(login.response.status === 200, `${config.role} demo login failed with ${login.response.status}`);
  assert(login.body.ok, `${config.role} demo login was not ok`);
  assert(login.body.data.redirect === config.redirect, `${config.role} redirect mismatch`);

  const cookie = sessionCookieFrom(login.response);
  assert(cookie, `${config.role} demo login did not set a session cookie`);

  const session = await request("/api/auth/session", {
    headers: { cookie },
  });
  assert(session.response.status === 200 && session.body.ok, `${config.role} session check failed`);
  assert(session.body.data.authenticated === true, `${config.role} session is not authenticated`);
  assert(session.body.data.user.role === config.role, `${config.role} session role mismatch`);

  for (const [label, path] of config.checks) {
    const result = await request(path, {
      headers: { cookie },
    });
    assert(result.response.status === 200, `${config.role} ${label} failed with ${result.response.status}`);
    assert(result.body.ok, `${config.role} ${label} was not ok`);
    assert(result.body.data !== undefined, `${config.role} ${label} returned no data`);
  }

  if (config.role !== "MANAGING_DIRECTOR") {
    const finance = await expectStatus(
      `${config.role} finance boundary`,
      "/api/finance/invoices",
      403,
      { headers: { cookie } },
    );
    assert(finance.body.ok === false, `${config.role} finance boundary should not be ok`);
  }

  if (config.role === "EMPLOYEE") {
    const projectWrite = await expectStatus(
      "EMPLOYEE project write boundary",
      "/api/projects",
      403,
      {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ name: "Employee should not create this" }),
      },
    );
    assert(projectWrite.body.ok === false, "EMPLOYEE project write boundary should not be ok");

    const employeeWrite = await expectStatus(
      "EMPLOYEE employee write boundary",
      "/api/employees",
      403,
      {
        method: "POST",
        headers: { cookie, "content-type": "application/json" },
        body: JSON.stringify({ firstName: "Nope" }),
      },
    );
    assert(employeeWrite.body.ok === false, "EMPLOYEE employee write boundary should not be ok");
  }
}

async function main() {
  console.log(`Demo smoke target: ${BASE_URL}`);

  const anonymous = await expectStatus("anonymous projects boundary", "/api/projects", 401);
  assert(anonymous.body.ok === false, "anonymous projects boundary should not be ok");

  const forgedCookie = "SHENANIGANS_SESSION=not-a-real-demo-session";
  const forgedSession = await expectStatus("forged demo session", "/api/auth/session", 200, {
    headers: { cookie: forgedCookie },
  });
  assert(
    forgedSession.body.data && forgedSession.body.data.authenticated === false,
    "forged demo session should not authenticate",
  );

  const forgedFinance = await expectStatus("forged finance boundary", "/api/finance/invoices", 401, {
    headers: { cookie: forgedCookie },
  });
  assert(forgedFinance.body.ok === false, "forged finance boundary should not be ok");

  for (const config of ROLE_CHECKS) {
    await runRoleSmoke(config);
    console.log(`ok ${config.role}`);
  }
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
