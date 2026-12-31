import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { test } from "node:test";
import { runInNewContext } from "node:vm";
import { setImmediate } from "node:timers/promises";

const published = JSON.parse(readFileSync("src/demos.json", "utf8"));
const script = readFileSync("dist/assets/script/main.js", "utf8");

for (const [file, lang, locale] of [
	["zh.html", "zh-CN", "zh-CN"],
	["index.html", "en", "en-US"],
	["ja.html", "ja", "ja-JP"],
]) {
	test(file + " renders Markdown with working contents and historic help anchors", () => {
		for (const section of ["functions", "privacy"]) {
			const html = readFileSync("dist/" + section + "/" + file, "utf8");
			assert.ok(html.includes('<html lang="' + lang + '"'));
			assert.equal(html.match(/<h1\b/g)?.length, 1);
			const paged = html.includes('class="guide-index wrap"');
			if (!paged) assert.ok(html.includes("<article>"));
			const ids = [...html.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
			assert.equal(ids.length, new Set(ids).size);
			for (const [, id] of html.matchAll(/href="#([^"]+)"/g)) assert.ok(ids.includes(id), id);
			if (section === "functions") {
				if (paged) {
					const cards = [
						...html.matchAll(/<a href="\.\/([\w-]+)\/[^"]+" data-path="[^"]+" class="guide-card" data-topics="[^"]*">/g),
					];
					assert.ok(cards.length > 0);
					const folders = readdirSync("dist/functions", { withFileTypes: true })
						.filter((entry) => entry.isDirectory())
						.map((entry) => entry.name);
					assert.deepEqual(cards.map(([, id]) => id).sort(), folders.sort());
					if (process.env.YTT_SOURCE_DIR) {
						const folder = lang === "en" ? "" : "docs/" + lang.toLowerCase();
						const legacy = readFileSync(join(process.env.YTT_SOURCE_DIR, folder, "FUNCTIONS.md"), "utf8");
						for (const [, anchor] of legacy.matchAll(/<a name="([\w-]+)"><\/a>/g)) assert.ok(ids.includes(anchor), anchor);
					}
					assert.ok(!html.includes("<video"));
					assert.equal(html.includes('role="switch"'), Boolean(published[lang].length));
					const demos = [];
					for (const [, id] of cards) {
						const page = readFileSync("dist/functions/" + id + "/" + file, "utf8");
						assert.ok(page.includes('<html lang="' + lang + '"'), id);
						assert.equal(page.match(/<h1\b/g)?.length, 1, id);
						assert.ok(page.includes("<dl>") && page.includes('class="guide-body"'), id);
						assert.doesNotMatch(page, /href="(?:\.\.?\/)?[\w-]+\.md"/, id);
						for (const [, target] of page.matchAll(/href="\.\.\/([\w-]+)\/(?:index|ja|zh)\.html"/g))
							assert.ok(ids.includes(target), target);
						const intro = page.match(/<p class="guide-lead">(.+?)<\/p>/)?.[1];
						assert.ok(intro && !page.split('class="guide-body"')[1].includes("<p>" + intro + "</p>"), id);
						const headings = [...page.matchAll(/ id="([^"]+)"/g)].map((m) => m[1]);
						assert.equal(new Set(headings).size, headings.length, id);
						const card = html.split('<a href="./' + id + "/" + file + '"')[1].split("</a>")[0];
						for (const [, anchor] of card.matchAll(/<span id="([\w-]+)"/g)) assert.ok(headings.includes(anchor), anchor);
						for (const [, url, scene] of page.matchAll(
							/<source type="video\/webm" src="(https:\/\/raw\.githubusercontent\.com\/dark495x\/YouTweak-Media\/main\/functions\/([\w-]+)\/[^"]+)"/g,
						)) {
							demos.push(scene);
							assert.ok(
								headings.includes(scene) && url.endsWith("/" + locale + ".webm") && page.includes('href="' + url + '"'),
								id,
							);
						}
						assert.equal(page.includes("<video"), card.includes('class="icon player"'), id);
					}
					assert.deepEqual(demos.sort(), [...published[lang]].sort());
				} else assert.ok(html.includes("<table>"));
				assert.ok(ids.includes("player-speed-button") && ids.includes("player-speed-button-save"));
			} else {
				assert.ok(html.includes('<a href="mailto:privacy@youtweak.org">privacy@youtweak.org</a>'));
			}
		}
	});

	test(file + " retries GitHub and paginates the localized archive locally", async () => {
		const html = readFileSync("dist/changelog/" + file, "utf8");
		assert.ok(html.includes('<div id="releases">'));
		const requests = [];
		const element = () => ({
			children: [],
			append(...nodes) {
				this.children.push(...nodes);
			},
		});
		const list = element();
		const status = {};
		const button = {};
		const version = process.env.YTT_RELEASE || JSON.parse(readFileSync("package.json", "utf8")).version;
		assert.ok(html.includes('data-version="' + version + '"'));
		const page = { dataset: { version }, querySelector: (s) => (s === "#releases" ? list : s === "button" ? button : status) };
		const document = {
			documentElement: { lang },
			addEventListener() {},
			querySelector: (s) => (s === ".history" ? page : s === "#theme" || s === "#menu" ? {} : null),
			createElement: element,
			createDocumentFragment: element,
		};
		runInNewContext(script, {
			document,
			URL,
			AbortSignal,
			async fetch(url, options) {
				requests.push({ url, options });
				if (requests.length === 1) return { ok: false, status: 503 };
				return {
					ok: true,
					json: async () => ({
						releases: Array.from({ length: 6 }, (_, i) => ({
							version: String(6 - i),
							changes: { [lang]: { added: [{ text: "<literal>" + locale }] } },
						})),
					}),
				};
			},
		});
		await setImmediate();
		assert.ok(status.textContent && !button.hidden);
		assert.equal(requests.length, 1);
		await button.onclick();
		assert.equal(list.children[0].children.length, 5);
		assert.ok(JSON.stringify(list).includes("<literal>" + locale));
		assert.ok(!button.hidden);
		await button.onclick();
		assert.equal(list.children[1].children.length, 1);
		assert.ok(button.hidden);
		assert.equal(requests.length, 2);
		for (const request of requests) {
			assert.equal(
				String(request.url),
				"https://raw.githubusercontent.com/dark495x/YouTweak/refs/tags/v" + version + "/changelog.json",
			);
			assert.equal(request.options.credentials, "omit");
		}
	});
}
