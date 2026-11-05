// Runs in Actions. Never print environment values, API response bodies, or credentials.
import { createHash } from "node:crypto";
import { appendFileSync, writeFileSync } from "node:fs";

const team = process.env.VERCEL_ORG_ID;
const token = process.env.VERCEL_TOKEN;
const webProject = process.env.VERCEL_WEB_PROJECT_ID;
const name = "dwell-api";
async function request(path, method = "GET", body) {
  const response = await fetch(
    `https://api.vercel.com${path}${path.includes("?") ? "&" : "?"}teamId=${encodeURIComponent(team)}`,
    {
      method,
      headers: {
        Authorization: `Bearer ${token}`,
        "Content-Type": "application/json",
      },
      ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    },
  );
  if (!response.ok) {
    const failure = await response.json().catch(() => ({}));
    // Project settings contain no credentials. Never print env endpoint responses.
    const detail = path.includes("/env")
      ? failure.error?.code
      : failure.error?.message || failure.error?.code;
    throw new Error(
      `Vercel ${method} ${path.split("?")[0]} failed (${response.status})${detail ? `: ${detail}` : "."}`,
    );
  }
  return response.json();
}
function output(key, value) {
  appendFileSync(process.env.GITHUB_OUTPUT, `${key}=${value}\n`);
}
async function domains(project) {
  const result = await request(`/v9/projects/${project}/domains`);
  return result.domains
    .filter((d) => !d.redirect && !d.gitBranch)
    .map((d) => d.name);
}
async function upsert(project, values, target) {
  await request(
    `/v10/projects/${project}/env?upsert=true`,
    "POST",
    Object.entries(values).map(([key, value]) => ({
      key,
      value,
      type: "encrypted",
      target,
    })),
  );
}
async function checkApi(base) {
  const health = await fetch(`${base}/health`);
  if (!health.ok || !(await health.json()).success)
    throw new Error(
      `API health check failed (HTTP ${health.status}); production promotion stopped.`,
    );
  const login = await fetch(`${base}/auth/login`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({
      email: `deploy-check-${Date.now()}@example.invalid`,
      password: "Not a real account password 2026",
    }),
  });
  const result = await login.json();
  if (login.status !== 401 || result.error?.code !== "INVALID_CREDENTIALS")
    throw new Error(
      "API login/database smoke check failed. Web deployment stopped.",
    );
}
const mode = process.argv[2];
try {
  if (!team || !token || !webProject)
    throw new Error("Missing Vercel deployment secrets.");
  if (mode === "configure") {
    for (const key of [
      "API_DATABASE_URL",
      "API_JWT_ACCESS_SECRET",
      "API_JWT_REFRESH_SECRET",
    ])
      if (!process.env[key]) throw new Error(`Missing GitHub secret: ${key}`);
    const list = await request("/v9/projects?limit=100");
    let project = list.projects.find((p) => p.name === name);
    if (!project) project = await request("/v11/projects", "POST", { name });
    await request(`/v9/projects/${project.id}`, "PATCH", {
      rootDirectory: "apps/api",
      nodeVersion: "22.x",
      buildCommand: "npm run build",
      ssoProtection: null,
    });
    const webDomains = await domains(webProject);
    if (!webDomains.length)
      throw new Error("Web production domain is missing.");
    const webOrigin = `https://${webDomains.find((d) => !d.endsWith(".vercel.app")) || webDomains[0]}`;
    const database = new URL(process.env.API_DATABASE_URL);
    database.searchParams.delete("sslrootcert");
    await upsert(
      project.id,
      {
        DATABASE_URL: database.toString(),
        ...(process.env.API_DATABASE_CA_CERT
          ? { DATABASE_CA_CERT: process.env.API_DATABASE_CA_CERT }
          : {}),
        JWT_ACCESS_SECRET: process.env.API_JWT_ACCESS_SECRET,
        JWT_REFRESH_SECRET: process.env.API_JWT_REFRESH_SECRET,
        PROXY_SHARED_SECRET: createHash("sha256")
          .update("dwell-bff-proxy-v1\0")
          .update(process.env.API_JWT_ACCESS_SECRET)
          .digest("hex"),
        WEB_ORIGINS: webDomains.map((d) => `https://${d}`).join(","),
        HOST: "0.0.0.0",
        NODE_OPTIONS: "--experimental-require-module",
        ...(process.env.API_MAIL_ENABLED
          ? { MAIL_ENABLED: process.env.API_MAIL_ENABLED }
          : process.env.API_REDIS_URL
            ? { MAIL_ENABLED: "true" }
            : {}),
        ...Object.fromEntries(["MEDIA_ENABLED","MEDIA_STORAGE_BUDGET_BYTES","R2_ACCOUNT_ID","R2_ACCESS_KEY_ID","R2_SECRET_ACCESS_KEY","R2_BUCKET","R2_PUBLIC_ORIGIN","MAPBOX_GEOCODING_TOKEN","MAPBOX_PERMANENT_GEOCODING"].filter(key=>process.env[`API_${key}`]).map(key=>[key,process.env[`API_${key}`]])),
        PASSWORD_RESET_WEB_ORIGIN: webOrigin,
        ...(process.env.API_REDIS_URL
          ? { REDIS_URL: process.env.API_REDIS_URL }
          : {}),
        ...(process.env.API_SMTP_HOST
          ? { SMTP_HOST: process.env.API_SMTP_HOST }
          : {}),
        ...(process.env.API_SMTP_PORT
          ? { SMTP_PORT: process.env.API_SMTP_PORT }
          : {}),
        ...(process.env.API_SMTP_SECURE
          ? { SMTP_SECURE: process.env.API_SMTP_SECURE }
          : {}),
        ...(process.env.API_SMTP_USER
          ? { SMTP_USER: process.env.API_SMTP_USER }
          : {}),
        ...(process.env.API_SMTP_PASSWORD
          ? { SMTP_PASSWORD: process.env.API_SMTP_PASSWORD }
          : {}),
        ...(process.env.API_MAIL_FROM
          ? { MAIL_FROM: process.env.API_MAIL_FROM }
          : {}),
      },
      ["production"],
    );
    output("project_id", project.id);
    console.log(
      "API project configured; database TLS enabled; environment synced.",
    );
  } else if (mode === "migration") {
    const database = new URL(
      process.env.API_DIRECT_URL || process.env.API_DATABASE_URL,
    );
    database.searchParams.delete("sslrootcert");
    if (process.env.API_DATABASE_CA_CERT) {
      const path = `${process.env.RUNNER_TEMP}/dwell-database-ca.crt`;
      writeFileSync(path, process.env.API_DATABASE_CA_CERT, { mode: 0o600 });
      database.searchParams.set("sslrootcert", path);
      database.searchParams.set("sslmode", "verify-full");
    }
    // GITHUB_ENV is an Actions command file, not console output.
    appendFileSync(
      process.env.GITHUB_ENV,
      `DIRECT_URL=${database.toString()}\n`,
    );
  } else if (mode === "check-candidate") {
    const candidate = new URL(process.env.CANDIDATE_API_URL);
    if (candidate.protocol !== "https:")
      throw new Error("Candidate URL must use HTTPS.");
    await checkApi(`${candidate.origin}/api/v1`);
    console.log(
      "Candidate startup and database checks passed; eligible for promotion.",
    );
  } else if (mode === "connect-web") {
    const apiDomains = await domains(process.env.VERCEL_API_PROJECT_ID);
    if (!apiDomains.length)
      throw new Error("API production domain is missing.");
    const domain =
      apiDomains.find((d) => !d.endsWith(".vercel.app")) || apiDomains[0];
    const base = `https://${domain}/api/v1`;
    await checkApi(base);
    await upsert(
      webProject,
      {
        API_BASE_URL: base,
        ...(process.env.API_JWT_ACCESS_SECRET
          ? {
              PROXY_SHARED_SECRET: createHash("sha256")
                .update("dwell-bff-proxy-v1\0")
                .update(process.env.API_JWT_ACCESS_SECRET)
                .digest("hex"),
            }
          : {}),
      },
      ["production"],
    );
    output("api_url", base);
    console.log(`Web configured to call ${base}`);
  } else throw new Error("Unknown deployment mode.");
} catch (error) {
  console.error(
    error instanceof Error ? error.message : "Deployment configuration failed.",
  );
  process.exitCode = 1;
}
