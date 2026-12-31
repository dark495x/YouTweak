import { marked, Renderer } from "marked";
import { readSource } from "./documents.ts";
import { icon } from "./icons.ts";
import { content, repo } from "./content.ts";
import { siteUrl, type Language } from "./seo/metadata.ts";
import published from "./demos.json" with { type: "json" };
import translations from "./guide.json" with { type: "json" };

const locales = { en: "en-US", "zh-CN": "zh-CN", ja: "ja-JP" };
const anchors = (text: string) => Array.from(text.matchAll(/<a name="([\w-]+)"><\/a>/g), (m) => m[1]);
const escape = (text: string) => text.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;");

function parseFeature(lang: Language, id: string, source: string, file: string) {
	const labels = translations[lang];
	// Only link to demos available in the selected language.
	source = source.replace(/<video [^\n]+<\/video>\n\n\[.+\]\(https:\/\/raw\.githubusercontent\.com\/.*\.webm\)\n*/g, "");
	const available = new Set<string>(published[lang]);
	source = source
		.split(/\n\n(?=<a name=")/)
		.map((part) => {
			const scenes = anchors(part).filter((key) => available.has(key));
			if (!scenes.length) return part;
			const title = part.match(/^#{1,3} (.+)$/m)?.[1] ?? id;
			const demos = scenes
				.map((key) => {
					const url =
						"https://raw.githubusercontent.com/dark495x/YouTweak-Media/main/functions/" + key + "/" + locales[lang] + ".webm";
					return `<video src="${url}" controls playsinline preload="metadata" aria-label="${escape(title)}"></video>\n\n[${labels.fallback}](${url})`;
				})
				.join("\n\n");
			const table = part.match(/^\|.*\n\|.*\n\|.*$/m);
			if (!table) return part.replace(/^(#{2,3} .+\n\n[^\n]+)/m, (intro) => intro + "\n\n" + demos);
			return part.replace(table[0], () => table[0] + "\n\n" + demos);
		})
		.join("\n\n");
	const start = source.search(/^# /m);
	const aliases = anchors(source);
	const top = anchors(source.slice(0, start));
	const parts = source.slice(start).split(/\n\n(?=<a name="[\w-]+"><\/a>)/);
	const [title, intro] = marked.lexer(parts[0]).filter((t) => t.type !== "space");
	if (!top.includes(id) || title?.type !== "heading" || title.depth !== 1 || intro?.type !== "paragraph")
		throw Error("Invalid guide introduction: " + id);
	const renderer = new Renderer();
	renderer.link = (token) => {
		const link = token.href.match(/^([\w-]+)\.md(#.*)?$/);
		if (link) token.href = "../" + (link[1] === "README" ? "" : link[1] + "/") + file + (link[2] ?? "");
		else if (token.href.startsWith("../../" + lang.toLowerCase() + "/help/"))
			token.href = repo + "/blob/main/docs/" + token.href.slice(6);
		else if (!/^(https?:\/\/|mailto:|#)/.test(token.href)) throw Error("Invalid guide link: " + token.href);
		return Renderer.prototype.link.call(renderer, token);
	};
	renderer.html = () => "";
	const lead = marked.parseInline(intro.text, { renderer, async: false });
	const description = lead
		.replace(/<[^>]*>/g, "")
		.replaceAll("&amp;", "&")
		.replaceAll("&quot;", '"');
	const sections: string[][] = [];
	const paths = new Set<string>();
	const keywords: Record<string, string> = {};
	let video = false;
	let previousPath = "";
	renderer.table = (token) => {
		if (token.header.length !== 4 || token.rows.length !== 1 || !token.rows[0][0].text.includes(" → "))
			return Renderer.prototype.table.call(renderer, token);
		const [path, value, version, date] = token.rows[0].map((cell) => escape(cell.text.replace(/^_?`|`_?$/g, "")));
		const [pathLabel, valueLabel, versionLabel, dateLabel] = token.header.map((cell) => escape(cell.text));
		const showPath = previousPath !== path;
		previousPath = path;
		paths.add(path);
		return `<dl>
		${showPath ? `<div><dt>${icon("sliders")}${pathLabel}</dt><dd>${path}</dd></div>` : ""}
		<div><dt>${icon("columns")}${valueLabel}</dt><dd>${value}</dd></div>
		<div><dt>${icon("rollback")}${versionLabel}</dt><dd>${version} <span aria-label="${dateLabel}">${date}</span></dd></div>
		</dl>`;
	};
	const body = parts
		.map((part, index) => {
			const keys = index ? anchors(part) : top;
			const key = index ? keys.at(-1)! : id;
			const text = part
				.split("\n\n")
				.slice(index ? 1 : 2)
				.join("\n\n");
			const heading = text.match(/^(#{2,3}) (.+)$/m);
			if (index) {
				if (!heading) throw Error("Missing section title: " + key);
				if (heading[1] === "##") sections.push([]);
				if (!sections.length) throw Error("Missing parent section: " + key);
				sections.at(-1)!.push(`<a href="#${key}">${escape(heading[2])}</a>`);
			}
			keywords[index ? key : ""] = [
				heading?.[2] ?? "",
				...Array.from(
					text.split(/\n## /, 1)[0].matchAll(/\*\*([^*\n]+)\*\*|[「“]([^」”\n]+)[」”]|aria-label="([^"]+)"/g),
					(m) => m[1] || m[2] || m[3],
				),
			].join(" ");
			renderer.html = (token) => {
				const url = token.text.match(/^<video src="([^"]+)"/)?.[1];
				if (!url) return "";
				const scene = url.split("/").at(-2)!;
				if (
					!keys.includes(scene) ||
					url !==
						"https://raw.githubusercontent.com/dark495x/YouTweak-Media/main/functions/" + scene + "/" + locales[lang] + ".webm"
				)
					throw Error("Invalid demo: " + url);
				video = true;
				return `<video muted playsinline controls loop preload="metadata" aria-label="${escape(heading?.[2] ?? title.text)}"><source type="video/webm" src="${url}"></video>
			<a class="guide-fallback" hidden href="${url}">${labels.fallback}${icon("out")}</a>`;
			};
			const html = marked.parse(
				text.replace(/^(<video .*<\/video>)\n\n\[.+\]\(https:\/\/raw\.githubusercontent\.com\/.*\.webm\)/gm, "$1"),
				{ renderer, async: false },
			);
			if (!index) return html;
			return html.replace(
				/^<h([23])>/,
				`<h$1 id="${key}">${keys
					.slice(0, -1)
					.map((k) => `<span id="${k}"></span>`)
					.join("")}`,
			);
		})
		.join("");
	if (!paths.size) throw Error("Missing guide metadata: " + id);
	const toc =
		sections.length > 1 || sections[0]?.length > 1
			? `<nav class="guide-toc" aria-label="${labels.onPage}">${sections.map((links) => `<div>${links.join("")}</div>`).join("")}</nav>`
			: "";
	const html = `<h1>${top.map((k) => `<span id="${k}"></span>`).join("")}${escape(title.text)}</h1>
	<p class="guide-lead">${lead}</p>${toc}
	<div class="guide-body">${body}</div>`;
	return {
		id,
		title: title.text,
		description,
		aliases,
		video,
		html,
		source,
		path: [...paths].join(" "),
		topics: escape(JSON.stringify(keywords)),
	};
}

export function renderGuides(lang: Language) {
	const labels = translations[lang];
	const folder = "docs/functions/" + lang.toLowerCase() + "/";
	const file = content[lang].file || "index.html";
	const index = readSource(folder + "README.md")
		.replaceAll("\r", "")
		.replaceAll("- ▶ [", "- [");
	const groups: { title: string; id: string; sections: { title: string; ids: string[]; pages: ReturnType<typeof parseFeature>[] }[] }[] =
		[];
	let pending: string[] = [];
	for (const line of index.split("\n")) {
		if (line.startsWith("<a name=")) pending.push(...anchors(line));
		if (line.startsWith("# ")) pending = [];
		if (line.startsWith("## ")) {
			groups.push({ title: escape(line.slice(3)), id: pending.pop()!, sections: [] });
			pending = [];
		}
		const group = groups.at(-1);
		if (!group) continue;
		if (line.startsWith("### ")) {
			group.sections.push({ title: escape(line.slice(4)), ids: pending, pages: [] });
			pending = [];
		}
		const id = line.match(/^- (?:▶ )?\[.+?\]\(([\w-]+)\.md\)$/)?.[1];
		if (!id) continue;
		if (!group.sections.length) group.sections.push({ title: "", ids: [], pages: [] });
		const feature = parseFeature(lang, id, readSource(folder + id + ".md").replaceAll("\r", ""), file);
		group.sections.at(-1)!.pages.push(feature);
	}
	const entries = groups.flatMap((g) => g.sections.flatMap((s) => s.pages));
	const ids = entries.map((p) => p.id);
	const allAnchors = [...anchors(index), ...entries.flatMap((p) => p.aliases)];
	if (!entries.length || new Set(allAnchors).size !== allAnchors.length) throw Error("Empty or ambiguous feature index for " + lang);
	const filters = groups.map((g) => `<button type="button" data-group="${g.id}" aria-pressed="false">${g.title}</button>`).join("");
	const cards = groups
		.map(
			(g) => `<section id="${g.id}" class="guide-category">
		<h2>${g.title}</h2>
		${g.sections
			.map(
				(s) => `<div class="guide-group">
			${s.ids.map((key) => `<span id="${key}"></span>`).join("")}
			${s.title ? `<h3>${s.title}</h3>` : ""}
			<div class="guide-grid">${s.pages
				.map(
					(p) => `<a href="./${p.id}/${file}" data-path="${p.path}" class="guide-card" data-topics="${p.topics}">
				${p.aliases.map((key) => `<span id="${key}"></span>`).join("")}
				<strong>${escape(p.title)}${p.video ? `<i title="${labels.demo}" aria-label="${labels.demo}">${icon("player")}</i>` : ""}</strong>
				<p>${escape(p.description)}</p>${icon("right")}</a>`,
				)
				.join("")}</div>
		</div>`,
			)
			.join("")}
	</section>`,
		)
		.join("");
	// Keep old settings bookmarks at the top of the index without listing retired pages.
	const retired = ["settings", "settings-mobile", "settings-navigation", "settings-preview", "settings-window"]
		.filter((key) => !allAnchors.includes(key))
		.map((key) => `<span id="${key}"></span>`)
		.join("");
	const html = `<main class="guide-index wrap" id="functions">
	${retired}
	<h1>${labels.title}</h1>
	<div class="guide-filters">
		<label>${icon("search")}<input type="search" placeholder="${labels.search}" aria-label="${labels.search}"></label>
		<nav aria-label="${labels.contents}"><button type="button" data-group="" aria-pressed="true">${labels.all}</button>${filters}</nav>
		${entries.some((page) => page.video) ? `<label><input type="checkbox" role="switch">${labels.video}</label>` : ""}
	</div>
	<div hidden role="status">${labels.empty} <button type="button">${labels.reset}</button></div>
	${cards}</main>`;

	const pages = entries.map((page, current) => {
		const group = groups.find((g) => g.sections.some((s) => s.pages.includes(page)))!;
		const section = group.sections.find((s) => s.pages.includes(page))!;
		const sidebar = groups
			.map(
				(g) => `<details${g === group ? " open" : ""}>
			<summary>${g.title}${icon("down")}</summary>
			${g.sections.map((s) => `<div>${s.title ? `<small>${s.title}</small>` : ""}${s.pages.map((p) => `<a href="${p === page ? "#top" : "../" + p.id + "/" + file}"${p === page ? ' aria-current="page"' : ""} data-path="${s.title} ${p.path}" data-topics="${p.topics}">${escape(p.title)}</a>`).join("")}</div>`).join("")}
		</details>`,
			)
			.join("");
		const steps = [current - 1, current + 1]
			.map((i) =>
				entries[i]
					? `<a rel="${i < current ? "prev" : "next"}" href="../${entries[i].id}/${file}"><small>${i < current ? labels.previous : labels.next}</small>${escape(entries[i].title)}</a>`
					: "",
			)
			.join("");
		return {
			...page,
			html: `<main class="guide wrap">
			<aside class="guide-menu">
				<button type="button" aria-controls="guide-list" aria-expanded="false">${icon("menu")}${labels.contents}${icon("down")}</button>
				<div id="guide-list">
					<a href="../${file}">${labels.index}</a>
					<label>${icon("search")}<input type="search" aria-label="${labels.search}" placeholder="${labels.search}"></label>
					<div class="guide-scroll"><nav aria-label="${labels.index}"><div>${sidebar}</div></nav></div>
					<p hidden role="status">${labels.empty}</p>
				</div>
			</aside>
			<article>
				<nav class="guide-trail"><a href="../${file}">${labels.index}</a>${icon("right")}<a href="../${file}#${group.id}">${group.title}</a>${section.title ? icon("right") + `<a href="../${file}#${section.ids.at(-1)}"><span>${section.title}</span></a>` : ""}</nav>
				${page.html}
				<nav class="guide-steps">${steps}</nav>
			</article>
		</main>`,
		};
	});
	const markdown = (source: string) =>
		source
			.replace(/\]\((?:\.\.\/(en|ja|zh-cn)\/)?([\w-]+)\.md(#[\w-]+)?\)/g, (_, code: string, id: string, hash = "") => {
				const target = code ? content[code === "zh-cn" ? "zh-CN" : (code as Language)].file || "index.html" : file;
				const path = id === "README" ? "" : id + "/";
				return `](${siteUrl}functions/${path}${target.replace(".html", ".md")}${hash})`;
			})
			.replaceAll("](../../" + lang.toLowerCase() + "/help/", "](" + repo + "/blob/main/docs/" + lang.toLowerCase() + "/help/");
	const docs: Record<string, string> = {};
	const name = file.replace(".html", ".md");
	docs["functions/" + name] = markdown(index);
	for (const page of pages) docs["functions/" + page.id + "/" + name] = markdown(page.source);
	return { html, pages, ids, docs };
}
