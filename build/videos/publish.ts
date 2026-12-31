import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { output, type Locale, type Scene } from "./config.ts";

function github(path: string, body?: object, method = "POST") {
	const args = ["api", "--hostname", "github.com", "repos/dark495x/YouTweak-Media/" + path];
	if (body) args.push("--method", method, "--input", "-");
	return JSON.parse(
		execFileSync("gh", args, {
			input: JSON.stringify(body),
			encoding: "utf8",
			maxBuffer: 16 * 1024 * 1024,
			windowsHide: true,
		}),
	);
}

function demoTitle(id: string) {
	const folder = new URL("../../docs/functions/en/", import.meta.url);
	for (const name of readdirSync(folder)) {
		if (!name.endsWith(".md")) continue;
		const doc = readFileSync(new URL(name, folder), "utf8");
		for (const [, scene, title] of doc.matchAll(/^<video src="[^"]+\/functions\/([\w-]+)\/en-US\.webm" [^>]*aria-label="([^"]+)"/gm))
			if (scene === id) return title;
	}
}

export function publish(scenes: Scene[], languages: Locale[], dryRun: boolean, api = github, dir = output) {
	const head = api("git/ref/heads/main").object.sha;
	const base = api("git/commits/" + head).tree.sha;
	const remote = api("git/trees/" + base + "?recursive=1");
	if (remote.truncated) throw Error("Incomplete media repository tree");
	const files = new Map<string, string>();
	for (const entry of remote.tree) if (entry.type === "blob") files.set(entry.path, entry.sha);
	const changes: { path: string; file: string; sha: string }[] = [];
	for (const { id } of scenes) {
		for (const lang of languages) {
			const file = join(dir, id, lang + ".webm");
			const data = readFileSync(file);
			if (data.length < 4 || data.readUInt32BE() !== 0x1a45dfa3) throw Error("Invalid WebM header in " + file);
			const path = "functions/" + id + "/" + lang + ".webm";
			const sha = createHash("sha1")
				.update("blob " + data.length + "\0")
				.update(data)
				.digest("hex");
			if (files.get(path) === sha) continue;
			console.log(files.has(path) ? "Update" : "Add", path);
			changes.push({ file, path, sha });
			files.set(path, sha);
		}
	}

	const readmeSha = files.get("README.md");
	if (!readmeSha) throw Error("Missing README.md in the media repository");
	const blob = api("git/blobs/" + readmeSha);
	const original = Buffer.from(blob.content, "base64").toString("utf8");
	const lines = original.split("\n");
	const header = lines.indexOf("## Feature demos");
	const divider = lines.indexOf("| --- | --- | --- | --- |", header);
	if (header < 0 || divider < 0) throw Error("Cannot locate the media README table");
	for (const { id } of scenes) {
		const folder = "functions/" + id + "/";
		let end = divider + 1;
		while (lines[end]?.startsWith("|")) end++;
		const row = lines.findIndex((line, i) => i > divider && i < end && line.includes("](" + folder));
		const title = row >= 0 ? lines[row].split("|")[1].trim() : demoTitle(id);
		if (!title || title.includes("|")) throw Error("Invalid guide title for " + id);
		const links = ["en-US", "zh-CN", "ja-JP"].map((lang) => {
			const path = folder + lang + ".webm";
			return files.has(path) ? "[" + lang + "](" + path + ")" : "—";
		});
		const line = "| " + title + " | " + links.join(" | ") + " |";
		if (row < 0) lines.splice(end, 0, line);
		else lines[row] = line;
	}
	const readme = lines.join("\n");
	if (readme !== original) console.log("Update README.md");
	if (!changes.length && readme === original) return console.log("Media repository is up to date.");
	if (dryRun) return console.log("Dry run complete. No files uploaded.");

	const tree = changes.map(({ file, path, sha }) => {
		const blob = api("git/blobs", { content: readFileSync(file, "base64"), encoding: "base64" });
		if (blob.sha !== sha) throw Error("File changed during publication: " + path);
		return { path, type: "blob", mode: "100644", sha };
	});
	const updated = api("git/trees", {
		base_tree: base,
		tree: readme === original ? tree : [...tree, { path: "README.md", type: "blob", mode: "100644", content: readme }],
	});
	const commit = api("git/commits", {
		message: "Update YouTweak feature demos" + (scenes.length === 1 ? " for " + scenes[0].id : ""),
		tree: updated.sha,
		parents: [head],
	});
	api("git/refs/heads/main", { sha: commit.sha, force: false }, "PATCH");
	console.log("Published", commit.sha);
}
