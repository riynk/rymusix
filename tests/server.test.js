import test from "node:test";
import assert from "node:assert/strict";
import { createAppServer } from "../server/app.js";

async function withServer(options, run) {
  const server = createAppServer(options);
  await new Promise((resolve) => server.listen(0, "127.0.0.1", resolve));
  const address = server.address();
  try {
    await run(`http://127.0.0.1:${address.port}`);
  } finally {
    await new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()));
  }
}

test("health endpoint describes supported integration boundaries", async () => {
  await withServer({}, async (base) => {
    const response = await fetch(`${base}/api/health`);
    assert.equal(response.status, 200);
    const body = await response.json();
    assert.equal(body.status, "ok");
    assert.equal(body.catalog, "YouTube Music");
    assert.deepEqual(body.supportedSearchTypes, ["song", "album", "artist", "playlist"]);
    assert.equal(body.accountLinking, false);
  });
});

test("search validates input, isolates category caches and returns typed results", async () => {
  const calls = [];
  const searchCatalog = async (query, type) => {
    calls.push([query, type]);
    return [{ id: "dQw4w9WgXcQ", kind: type, title: `${query} ${type}` }];
  };
  await withServer({ searchCatalog }, async (base) => {
    assert.equal((await fetch(`${base}/api/search?q=`)).status, 400);
    assert.equal((await fetch(`${base}/api/search?q=${"x".repeat(101)}`)).status, 400);
    assert.equal((await fetch(`${base}/api/search?q=hello&type=video`)).status, 400);

    const first = await fetch(`${base}/api/search?q=hello&type=song`);
    assert.equal(first.status, 200);
    const songBody = await first.json();
    assert.equal(songBody.cached, false);
    assert.equal(songBody.results[0].kind, "song");

    const second = await fetch(`${base}/api/search?q=HELLO&type=song`);
    assert.equal((await second.json()).cached, true);

    const album = await fetch(`${base}/api/search?q=hello&type=album`);
    assert.equal((await album.json()).results[0].kind, "album");
    assert.deepEqual(calls, [["hello", "song"], ["hello", "album"]]);
  });
});

test("catalogue failure hides upstream details", async () => {
  await withServer({ searchCatalog: async () => { throw new Error("upstream secret"); } }, async (base) => {
    const response = await fetch(`${base}/api/search?q=hello`);
    assert.equal(response.status, 502);
    assert.deepEqual(await response.json(), {
      error: "Katalog YouTube Music sedang tidak merespons. Coba lagi sebentar.",
    });
  });
});

test("serves shell, HEAD and API 404", async () => {
  await withServer({}, async (base) => {
    const page = await fetch(base);
    assert.equal(page.status, 200);
    assert.match(page.headers.get("content-type"), /text\/html/);
    assert.match(await page.text(), /RYMUSIX/);
    assert.equal((await fetch(`${base}/api/missing`)).status, 404);
    const head = await fetch(`${base}/api/health`, { method: "HEAD" });
    assert.equal(head.status, 200);
    assert.equal(await head.text(), "");
  });
});
