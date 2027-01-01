import { test } from "node:test";
import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { output, web } from "../build/videos/config.ts";

import { panels } from "../src/entrypoints/popup/pages/index.ts";

const root = new URL("../docs/functions/", import.meta.url);
const languages = { "zh-cn": "zh-CN", en: "en-US", ja: "ja-JP" };

test("guide navigation follows localized popup categories and panel order", async () => {
	for (const [lang, locale] of Object.entries(languages)) {
		const strings = JSON.parse(await readFile(new URL("../../src/assets/i18n/" + locale + ".json", root), "utf8"));
		const label = (key: string) => key.split(".").reduce((value, part) => value[part], strings);
		const index = await readFile(new URL(lang + "/README.md", root), "utf8");
		for (const [tab, items] of Object.entries(panels)) {
			const chapter = index.split('<a name="' + tab + '"></a>')[1].split(/\n## /)[1];
			const actual = [...chapter.matchAll(/^(?:### (.+)|- (?:▶ )?\[([^\]]+)\])/gm)].map((m) => m[1] || m[2]);
			const expected = items.flatMap((item) =>
				("groupTitle" in item && item.groupTitle ? [label(item.groupTitle)] : []).concat(label(item.title)),
			);
			assert.deepEqual(actual, expected, lang + " " + tab);
		}
	}
});

test("localized guides preserve index links, settings paths and release metadata", async () => {
	const releases = new Map<string, string[]>();
	const pages = new Map<string, string[]>();
	const base = (await readdir(new URL("zh-cn/", root))).filter((name) => name.endsWith(".md") && name !== "README.md").sort();
	assert.ok(base.length > 0);
	for (const lang of Object.keys(languages)) {
		const files = (await readdir(new URL(lang + "/", root))).filter((name) => name.endsWith(".md") && name !== "README.md");
		assert.deepEqual(files.sort(), base, lang);
		const index = await readFile(new URL(lang + "/README.md", root), "utf8");
		const groups = Array.from(index.matchAll(/<a name="([^"]+)"><\/a>/g), (m) => m[1]);
		assert.equal(new Set(groups).size, groups.length, lang);
		for (const [, target] of index.matchAll(/\]\(#([\w-]+)\)/g)) assert.ok(groups.includes(target), lang + " -> " + target);
		const linked = Array.from(index.matchAll(/\]\(([\w-]+\.md)\)/g), (m) => m[1]);
		assert.deepEqual([...linked].sort(), base, lang);
		for (const [key, values] of Object.entries({ groups, linked })) {
			if (pages.has(key)) assert.deepEqual(values, pages.get(key), lang + " " + key);
			else pages.set(key, values);
		}
		const headers = new Set<string>();
		const ids = new Set(groups);
		for (const name of ["README.md", ...files]) {
			const path = lang + "/" + name;
			const doc = name === "README.md" ? index : await readFile(new URL(path, root), "utf8");
			for (const other of Object.keys(languages)) {
				if (lang !== other) assert.ok(doc.includes("](../" + other + "/" + name + ")"), path);
			}
			assert.equal(doc.match(/^# /gm)?.length, 1, path);
			if (name === "README.md") continue;
			const id = name.slice(0, -3);
			assert.ok(doc.includes('<a name="' + id + '"></a>'), path);
			const group = doc.match(/\]\(README\.md#([\w-]+)\)/)?.[1];
			assert.ok(group && groups.includes(group), path);
			const section = index.slice(0, index.indexOf("](" + name + ")"));
			assert.equal(Array.from(section.matchAll(/<a name="([^"]+)"><\/a>/g)).at(-1)?.[1], group, path);
			const anchors = Array.from(doc.matchAll(/<a name="([^"]+)"><\/a>/g), (m) => m[1]);
			for (const key of anchors) {
				assert.ok(!ids.has(key), path + " duplicate " + key);
				ids.add(key);
			}
			if (pages.has(name)) assert.deepEqual(anchors, pages.get(name), path);
			else pages.set(name, anchors);
			for (const [, link, hash] of doc.matchAll(/\]\(([\w-]+\.md)?(?:#([\w-]+))?\)/g)) {
				const target = link || name;
				assert.ok(target === "README.md" || files.includes(target), path + " -> " + target);
				if (hash)
					assert.ok(
						(await readFile(new URL(lang + "/" + target, root), "utf8")).includes('<a name="' + hash + '"></a>'),
						path + " -> " + target + "#" + hash,
					);
			}
			const tables = doc
				.trim()
				.split(/\r?\n\r?\n/)
				.filter((block) => block.startsWith("|") && block.includes(" → "));
			assert.ok(tables.length, path);
			const metadata = tables.map((table) => {
				const rows = table.split(/\r?\n/).map((line) => {
					assert.match(line, /^\|(?:[^|]*\|){4}$/, path);
					return line
						.slice(1, -1)
						.split("|")
						.map((cell) => cell.trim());
				});
				assert.equal(rows.length, 3, path);
				const [header, divider, [settingsPath, value, version, date]] = rows;
				assert.ok(header.every(Boolean), path);
				headers.add(header.join("|"));
				for (const cell of divider) assert.match(cell, /^-{3,}$/, path);
				assert.match(settingsPath, /^`[^`→]+(?: → [^`→]+)+`$/, path);
				assert.match(value, /^`[^`]+`$/, path);
				if (version === "_`Unreleased`_") assert.equal(date, "", path);
				else {
					assert.match(version, /^`v\d+\.\d+\.\d+`$/, path);
					assert.match(date, /^`\d{4}-\d{2}-\d{2}`$/, path);
				}
				return version + " " + date;
			});
			if (releases.has(id)) assert.deepEqual(metadata, releases.get(id), path);
			else releases.set(id, metadata);
		}
		assert.equal(headers.size, 1, lang);
		const legacy = await readFile(new URL(lang === "en" ? "../../FUNCTIONS.md" : "../" + lang + "/FUNCTIONS.md", root), "utf8");
		for (const [, anchor] of legacy.matchAll(/<a name="([^"]+)"><\/a>/g))
			if (!/^settings(?:-|$)/.test(anchor)) assert.ok(ids.has(anchor), lang + " " + anchor);
	}
});

test("each localized demo embeds a 60 fps video and links the same file for GitHub", async () => {
	assert.equal(output, join(process.cwd(), ".output/videos"));
	assert.equal(web.fps, 60);
	const scenes = (await readdir(new URL("../build/videos/scenes/", import.meta.url))).filter((f) => f.endsWith(".ts"));
	let published: string[] | undefined;
	for (const [lang, locale] of Object.entries(languages)) {
		const index = await readFile(new URL(lang + "/README.md", root), "utf8");
		const demos: string[] = [];
		const anchors = new Set<string>();
		for (const [, marker, name] of index.matchAll(/^- (▶ )?\[.+?\]\(([\w-]+\.md)\)/gm)) {
			const doc = await readFile(new URL(lang + "/" + name, root), "utf8");
			for (const [, anchor] of doc.matchAll(/<a name="([\w-]+)"><\/a>/g)) anchors.add(anchor);
			const videos = [...doc.matchAll(/^<video src="([^"]+)"[^>]*><\/video>/gm)];
			assert.equal(!!marker, videos.length > 0, name);
			const links = Array.from(doc.matchAll(/^\[[^\]\r\n]+\]\(([^)\r\n]+\.webm)\)$/gm), (m) => m[1]);
			assert.deepEqual(
				links,
				videos.map((m) => m[1]),
				name,
			);
			for (const [player, url] of videos) {
				const scene = url.split("/").at(-2)!;
				assert.ok(doc.includes('<a name="' + scene + '"></a>'), scene);
				assert.equal(
					url,
					"https://raw.githubusercontent.com/dark495x/YouTweak-Media/main/functions/" + scene + "/" + locale + ".webm",
				);
				assert.match(player, /\bcontrols\b/);
				assert.match(player, /aria-label="[^"]+"/);
				demos.push(scene + ".ts");
			}
		}
		for (const file of scenes) assert.ok(anchors.has(file.slice(0, -3)), lang + " " + file);
		for (const file of demos) assert.ok(scenes.includes(file), file);
		assert.equal(new Set(demos).size, demos.length);
		published ??= demos.sort();
		assert.deepEqual(demos.sort(), published);
	}
});
