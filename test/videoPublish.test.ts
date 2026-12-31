import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { join } from "node:path";
import { test, type TestContext } from "node:test";
import { output } from "../build/videos/config.ts";
import { publish } from "../build/videos/publish.ts";
import grid from "../build/videos/scenes/other-home-video-per-row.ts";

function mediaFixture(t: TestContext) {
	mkdirSync(output, { recursive: true });
	const dir = mkdtempSync(join(output, ".test-"));
	t.after(() => rmSync(dir, { recursive: true, force: true }));
	mkdirSync(join(dir, grid.id));
	const data = Buffer.from("1a45dfa31234", "hex");
	const sha = createHash("sha1").update("blob 6\0").update(data).digest("hex");
	const folder = "functions/" + grid.id + "/";
	for (const file of ["en-US.webm", "ja-JP.webm", "zh-CN.webm", "en-US.mp4", "preview.png"])
		writeFileSync(join(dir, grid.id, file), data);
	const readme = "## Feature demos\n\n| Feature | English | Chinese | Japanese |\n| --- | --- | --- | --- |\n\nKeep this footer.\n";
	const tree = [
		{ path: "README.md", type: "blob", sha: "readme" },
		{ path: folder + "en-US.webm", type: "blob", sha },
	];
	const writes: { route: string; body: object; method: string }[] = [];
	function api(route: string, body?: object, method = "POST") {
		if (body) {
			writes.push({ route, body, method });
			return { sha: route === "git/blobs" ? sha : route };
		}
		switch (route) {
			case "git/ref/heads/main":
				return { object: { sha: "head" } };
			case "git/commits/head":
				return { tree: { sha: "base" } };
			case "git/trees/base?recursive=1":
				return { tree };
			case "git/blobs/readme":
				return { content: Buffer.from(readme).toString("base64") };
			default:
				throw Error(route);
		}
	}
	return { api, dir, writes, folder, sha, tree };
}

test("publishing a dry run or an incomplete selection never writes to GitHub", (t) => {
	const { api, dir, writes } = mediaFixture(t);
	publish([grid], ["ja-JP"], true, api, dir);
	writeFileSync(join(dir, grid.id, "zh-CN.webm"), "");
	assert.throws(() => publish([grid], ["ja-JP", "zh-CN"], false, api, dir), /Invalid WebM/);
	assert.deepEqual(writes, []);
});

test("one commit includes only the changed WebM and an index preserving other languages", (t) => {
	const { api, dir, writes, folder, sha, tree } = mediaFixture(t);
	tree.push({ path: folder + "ja-JP.webm", type: "blob", sha: "previous" });
	publish([grid], ["en-US", "ja-JP"], false, api, dir);
	assert.deepEqual(
		writes.map((w) => w.route),
		["git/blobs", "git/trees", "git/commits", "git/refs/heads/main"],
	);
	const change = writes[1].body as { base_tree: string; tree: { path: string; sha?: string; content?: string }[] };
	assert.equal(change.base_tree, "base");
	assert.deepEqual(
		change.tree.map((f) => f.path),
		[folder + "ja-JP.webm", "README.md"],
	);
	assert.equal(change.tree[0].sha, sha);
	const index = change.tree[1].content!;
	assert.ok(index.includes(folder + "en-US.webm") && index.includes(folder + "ja-JP.webm"));
	assert.ok(!index.includes("zh-CN.webm") && index.endsWith("Keep this footer.\n"));
	assert.deepEqual((writes[2].body as { parents: string[] }).parents, ["head"]);
	assert.deepEqual(writes[3], { route: "git/refs/heads/main", method: "PATCH", body: { sha: "git/commits", force: false } });
});

test("a concurrent remote update stops publication without retrying the ref", (t) => {
	const { api, dir, writes } = mediaFixture(t);
	assert.throws(
		() =>
			publish(
				[grid],
				["ja-JP"],
				false,
				(route, body, method) => {
					if (method === "PATCH") throw Error("Non-fast-forward");
					return api(route, body, method);
				},
				dir,
			),
		/Non-fast-forward/,
	);
	assert.equal(writes.filter((w) => w.route === "git/commits").length, 1);
});
