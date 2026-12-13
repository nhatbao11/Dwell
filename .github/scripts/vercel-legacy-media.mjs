// Credentials stay in memory and are sent only to Vercel's encrypted env API.
const currentTeam = process.env.VERCEL_ORG_ID;
const keys = ["R2_ACCOUNT_ID", "R2_ACCESS_KEY_ID", "R2_SECRET_ACCESS_KEY", "R2_BUCKET", "R2_PUBLIC_ORIGIN"];
async function request(token, path, team, method = "GET", body) {
  const url = new URL(path, "https://api.vercel.com");
  if (team) url.searchParams.set("teamId", team);
  const r = await fetch(url, {
    method,
    headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json" },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
    signal: AbortSignal.timeout(15000),
  });
  if (!r.ok) throw new Error(`Vercel ${method} ${url.pathname}: HTTP ${r.status}`);
  return r.json();
}
async function values(token, team, project) {
  const {envs} = await request(token, `/v9/projects/${project}/env`, team);
  const result = {};
  console.log("Production env names", project, envs.filter(e => e.target?.includes("production")).map(e => e.key));
  for (const key of keys) {
    const e = envs.find(e => e.key === key && e.target?.includes("production"));
    if (e) {
      const value = await request(token, `/v1/projects/${project}/env/${e.id}`, team);
      if (value.decrypted !== true) throw new Error(`Cannot decrypt ${key}`);
      result[key] = value.value;
    }
  }
  return result;
}
const currentToken = process.env.VERCEL_TOKEN;
const current = await request(currentToken, "/v9/projects/dwell-api", currentTeam);
const target = await values(currentToken, currentTeam, current.id);
let found = false;
for (const token of new Set([process.env.LEGACY_DWELL_TOKEN, process.env.LEGACY_VERCEL_TOKEN].filter(Boolean))) {
  let teams;
  try { teams = (await request(token, "/v2/teams?limit=100")).teams; }
  catch (e) { console.log("Legacy token unavailable:", e.message); continue; }
  for (const team of [undefined, ...teams.map(t => t.id)].filter(t => t !== currentTeam)) {
    let projects;
    try { projects = (await request(token, "/v9/projects?limit=100", team)).projects; }
    catch (e) { console.log("Legacy project listing unavailable:", e.message); continue; }
    console.log("Legacy projects", projects.map(p => ({id:p.id,name:p.name,root:p.rootDirectory})));
    const project = projects.find(p => p.name === "dwell-api" || p.rootDirectory === "apps/api");
    if (!project) continue;
    found = true;
    const source = await values(token, team, project.id);
    for (const key of keys) console.log("Legacy comparison", key, {present: !!source[key], same: source[key] === target[key]});
    if (!keys.every(key => source[key])) throw new Error("Legacy API media configuration is incomplete; no changes made.");
    if (keys.some(key => source[key] !== target[key])) {
      await request(currentToken, `/v10/projects/${current.id}/env?upsert=true`, currentTeam, "POST", keys.map(key => ({key,value:source[key],target:["production"],type:"encrypted"})));
      console.log("Recovered legacy R2 configuration into encrypted production environment. Redeploy required.");
    } else console.log("Legacy and current R2 configuration are identical. No changes made.");
    break;
  }
  if (found) break;
}
if (!found) throw new Error("Could not access the legacy API project with the retained tokens.");
