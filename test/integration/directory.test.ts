import { test, before, after } from "node:test";
import assert from "node:assert/strict";

import { newApp, getToken, authHeader } from "../helpers.ts";
import type { FastifyInstance } from "fastify";

let app: FastifyInstance;
let token: string;

before(async () => {
  app = await newApp();
  token = await getToken(app);
});
after(() => app.close());

function get(url: string) {
  return app.inject({ method: "GET", url, headers: authHeader(token) });
}

function search(resource: string, payload: Record<string, unknown>) {
  return app.inject({
    method: "POST",
    url: `/v1/${resource}/search`,
    headers: authHeader(token),
    payload,
  });
}

test("directory routes require a bearer token", async () => {
  const res = await app.inject({ method: "GET", url: "/v1/siren/code-insee:300014784" });
  assert.equal(res.statusCode, 401);
});

test("GET /v1/siren/code-insee:{siren} returns the legal unit", async () => {
  const res = await get("/v1/siren/code-insee:300014784");
  assert.equal(res.statusCode, 200);
  const unit = res.json();
  assert.equal(unit.businessName, "ACME Industries");
  assert.equal(unit.entityType, "Private");
  assert.equal(unit.administrativeStatus, "A");

  const byId = await get(`/v1/siren/id-instance:${unit.idInstance}`);
  assert.deepEqual(byId.json(), unit);
});

test("GET /v1/siren returns 404 for an unknown SIREN and 400 for a bad identifier", async () => {
  const missing = await get("/v1/siren/code-insee:999999999");
  assert.equal(missing.statusCode, 404);
  assert.equal(missing.json().errorCode, "MISSING_RESOURCE");

  for (const ref of ["300014784", "code-insee:12", "id-instance:abc", "foo:300014784"]) {
    const bad = await get(`/v1/siren/${ref}`);
    assert.equal(bad.statusCode, 400, ref);
    assert.equal(bad.json().errorCode, "INVALID_IDENTIFIER");
  }
});

test("POST /v1/siren/search filters on name, case-insensitive", async () => {
  const res = await search("siren", { filters: { businessName: "acme" } });
  assert.equal(res.statusCode, 200);
  const body = res.json();
  assert.equal(body.total, 1);
  assert.equal(body.results[0].siren, "300014784");
});

test("POST /v1/siret/search lists the facilities of a SIREN", async () => {
  const res = await search("siret", { filters: { siren: "300014784" } });
  assert.equal(res.statusCode, 200);
  const sirets = res.json().results.map((f: { siret: string }) => f.siret);
  assert.deepEqual(sirets, ["30001478400015", "30001478400023"]);

  const one = await get("/v1/siret/code-insee:30001478400023");
  assert.equal(one.statusCode, 200);
  assert.equal(one.json().facilityType, "S");
});

test("routing codes are found by SIRET and code", async () => {
  const res = await get("/v1/routing-code/siret:21750003200016/code:SERV-FINANCES");
  assert.equal(res.statusCode, 200);
  assert.equal(res.json().managesLegalCommitment, true);

  const list = await search("routing-code", { filters: { siret: "21750003200016" } });
  assert.equal(list.json().total, 2);

  const bad = await get("/v1/routing-code/code:SERV-FINANCES/siret:21750003200016");
  assert.equal(bad.statusCode, 400);
});

test("directory lines give the recipient platform", async () => {
  const res = await get("/v1/directory-line/code:412568909_41256890900011");
  assert.equal(res.statusCode, 200);
  const line = res.json();
  assert.equal(line.siret, "41256890900011");
  assert.equal(line.platform.registrationNumber, "0000");

  const other = await search("directory-line", { filters: { siren: "521876342" } });
  assert.equal(other.json().results[0].platform.registrationNumber, "0001");

  const closed = await search("directory-line", { filters: { siren: "639241074" } });
  assert.equal(closed.statusCode, 200);
  assert.equal(closed.json().total, 0);
});

test("search paginates with limit and ignore", async () => {
  const all = await search("directory-line", {});
  assert.equal(all.statusCode, 200);
  const total = all.json().total;
  assert.ok(total > 2);

  const page = await search("directory-line", { limit: 2, ignore: 1 });
  const body = page.json();
  assert.equal(body.total, total);
  assert.equal(body.results.length, 2);
  assert.deepEqual(body.results, all.json().results.slice(1, 3));
});

test("search rejects unknown filters and bad paging", async () => {
  const unknown = await search("siren", { filters: { siret: "30001478400015" } });
  assert.equal(unknown.statusCode, 400);
  assert.equal(unknown.json().errorCode, "INVALID_FILTER");

  for (const filters of [[], { siren: ["300014784"] }, { siren: null }]) {
    const bad = await search("siren", { filters });
    assert.equal(bad.statusCode, 400, JSON.stringify(filters));
    assert.equal(bad.json().errorCode, "INVALID_FILTER");
  }

  const extra = await search("siren", { where: { siren: "300014784" } });
  assert.equal(extra.statusCode, 400);
  assert.equal(extra.json().errorCode, "INVALID_PARAMETER");

  const badLimit = await search("siren", { limit: 0 });
  assert.equal(badLimit.statusCode, 400);
  assert.equal(badLimit.json().errorCode, "INVALID_PARAMETER");

  const badIgnore = await search("siren", { ignore: -1 });
  assert.equal(badIgnore.statusCode, 400);
});
