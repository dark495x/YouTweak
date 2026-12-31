import "./styles/index.scss";
import { launchDemo } from "./demo.ts";
import { initFeed, matchBrowser } from "./home.ts";
import { loadChangelog } from "./changelog.ts";

if (document.location?.pathname.endsWith("/index.html") && /^https?:$/.test(location.protocol)) {
	history.replaceState(history.state, "", "./" + location.search + location.hash);
}

const theme = document.querySelector<HTMLButtonElement>("#theme")!;
const menu = document.querySelector<HTMLButtonElement>("#menu")!;
const language = document.querySelector<HTMLDetailsElement>(".language")!;

function setDarkMode(dark: boolean) {
	document.documentElement.classList.toggle("dark", dark);
	theme.setAttribute("aria-pressed", String(dark));
}

const hint = document.querySelector<HTMLElement>(".language-hint")!;
let dismissed = false;
try {
	setDarkMode(localStorage.getItem("ytt-theme") === "dark");
	dismissed = localStorage.getItem("ytt-language-dismissed") === "1";
} catch {
	// Local files and private windows may not have storage.
}

const guide = document.querySelector<HTMLElement>(".guide");
if (typeof navigator !== "undefined" && navigator.language) {
	const links = document.querySelectorAll<HTMLAnchorElement>("a[hreflang]");
	function syncLanguageLinks() {
		for (const link of links) {
			link.search = location.search;
			link.hash = location.hash;
		}
	}
	syncLanguageLinks();
	window.addEventListener("hashchange", syncLanguageLinks);

	if (!dismissed) {
		const preferred = (navigator.languages?.length ? navigator.languages : [navigator.language])
			.map((tag) => tag.toLowerCase().split("-")[0])
			.find((code) => ["en", "zh", "ja"].includes(code));
		const target = preferred && hint.querySelector<HTMLAnchorElement>(`a[hreflang|="${preferred}"]`);
		if (target) {
			target.hidden = false;
			hint.hidden = false;
			hint.querySelector("button")!.onclick = () => {
				hint.hidden = true;
				try {
					localStorage.setItem("ytt-language-dismissed", "1");
				} catch {
					// Dismiss for this page even if storage is blocked.
				}
			};
		}
	}
}

theme.onclick = () => {
	setDarkMode(!document.documentElement.classList.contains("dark"));
	try {
		localStorage.setItem("ytt-theme", document.documentElement.classList.contains("dark") ? "dark" : "light");
	} catch {
		// Keep the in-page choice even when it cannot be persisted.
	}
};

menu.onclick = () => menu.setAttribute("aria-expanded", String(menu.getAttribute("aria-expanded") !== "true"));
document.addEventListener("click", (event) => {
	if (!language.contains(event.target as Node)) language.open = false;
	if (!menu.contains(event.target as Node)) menu.setAttribute("aria-expanded", "false");
});
document.addEventListener("keydown", (event) => {
	if (event.key !== "Escape") return;
	if (language.open) {
		language.open = false;
		language.querySelector("summary")!.focus();
	}
	if (menu.getAttribute("aria-expanded") === "true") {
		menu.setAttribute("aria-expanded", "false");
		menu.focus();
	}
});

const historyPage = document.querySelector<HTMLElement>(".history");
if (historyPage) loadChangelog(historyPage);

const install = document.querySelector<HTMLAnchorElement>(".hero [data-add]");
if (install) matchBrowser(install);

const regionNotice = document.querySelector<HTMLDialogElement>("#safari-region");
if (regionNotice?.showModal && /^zh(?:-|$)/i.test(navigator.languages?.[0] || navigator.language)) {
	const proceed = regionNotice.querySelector("a")!;
	for (const link of document.querySelectorAll<HTMLAnchorElement>("main a[href]")) {
		if (link.href !== proceed.href) continue;
		link.addEventListener("click", (event) => {
			event.preventDefault();
			regionNotice.showModal();
		});
	}
	proceed.onclick = () => regionNotice.close();
}

const feed = document.querySelector<HTMLElement>(".feed");
if (feed) initFeed(feed);

const launch = document.querySelector<HTMLButtonElement>("#demo button");
if (launch) launch.onclick = () => launchDemo(launch);

function attachScrollbar(scroller: HTMLElement, content: HTMLElement) {
	const root = scroller === document.documentElement;
	const rail = document.createElement("div");
	rail.className = "guide-rail";
	rail.setAttribute("aria-hidden", "true");
	const thumb = rail.appendChild(document.createElement("span"));
	(root ? document.body : scroller.parentElement!).append(rail);
	scroller.classList.add("guide-scrollable");
	let travel = 0;
	let range = 0;
	let offset = 0;

	function sync() {
		thumb.style.transform = "translateY(" + (range ? (travel * scroller.scrollTop) / range : 0) + "px)";
	}
	function resize() {
		range = scroller.scrollHeight - scroller.clientHeight;
		rail.hidden = range <= 0 || !scroller.clientHeight;
		const height = rail.clientHeight;
		const size = Math.min(height, Math.max(36, (height * scroller.clientHeight) / (scroller.scrollHeight || 1)));
		thumb.style.height = size + "px";
		travel = height - size;
		sync();
	}
	const observer = new ResizeObserver(resize);
	observer.observe(content);
	observer.observe(scroller);
	window.addEventListener("resize", resize);
	(root ? document : scroller).addEventListener("scroll", sync, { passive: true });
	resize();

	function drag(event: PointerEvent) {
		if (!rail.hasPointerCapture(event.pointerId) || !travel) return;
		const position = event.clientY - rail.getBoundingClientRect().top - offset;
		scroller.scrollTo({ top: (position * range) / travel, behavior: "instant" });
	}
	rail.onpointerdown = (event) => {
		if (!event.isPrimary || event.button !== 0) return;
		event.preventDefault();
		rail.setPointerCapture(event.pointerId);
		const rect = thumb.getBoundingClientRect();
		offset = event.target === thumb ? event.clientY - rect.top : rect.height / 2;
		drag(event);
	};
	rail.onpointermove = drag;
	if (!root)
		rail.onwheel = (event) => {
			if (event.ctrlKey) return;
			event.preventDefault();
			scroller.scrollTop += event.deltaY * (event.deltaMode === 1 ? 16 : 1);
		};
}

function matchTopic(link: HTMLAnchorElement, query: string) {
	const topics: Record<string, string> = query ? JSON.parse(link.dataset.topics!) : {};
	const key = Object.keys(topics).find((k) => topics[k].toLowerCase().includes(query));
	if (!link.dataset.original) link.dataset.original = link.getAttribute("href")!;
	const original = link.dataset.original;
	link.setAttribute("href", key ? original.split("#")[0] + "#" + key : original);
	return key !== undefined;
}

const directory = document.querySelector<HTMLElement>(".guide-index");
if (directory || guide) attachScrollbar(document.documentElement, document.body);
if (directory) {
	const search = directory.querySelector<HTMLInputElement>('input[type="search"]')!;
	const demos = directory.querySelector<HTMLInputElement>('input[type="checkbox"]');
	const filters = [...directory.querySelectorAll<HTMLButtonElement>("[data-group]")];
	const categories = [...directory.querySelectorAll<HTMLElement>(".guide-category")];
	const empty = directory.querySelector<HTMLElement>('[role="status"]')!;
	let category = "";
	function filter() {
		const query = search.value.trim().toLowerCase();
		for (const button of filters) button.setAttribute("aria-pressed", String(button.dataset.group === category));
		for (const section of categories) {
			for (const group of section.querySelectorAll<HTMLElement>(".guide-group")) {
				const headings = section.querySelector("h2")!.textContent + " " + (group.querySelector("h3")?.textContent ?? "");
				for (const card of group.querySelectorAll<HTMLAnchorElement>(".guide-card")) {
					const text = headings + " " + card.dataset.path + " " + card.textContent;
					card.hidden =
						(demos?.checked && !card.querySelector(".player")) ||
						(!matchTopic(card, query) && !text.toLowerCase().includes(query));
				}
				group.hidden = !group.querySelector(".guide-card:not([hidden])");
			}
			section.hidden = (!!category && category !== section.id) || !section.querySelector(".guide-group:not([hidden])");
		}
		empty.hidden = categories.some((section) => !section.hidden);
	}
	function reset() {
		search.value = "";
		if (demos) demos.checked = false;
		category = "";
		filter();
	}
	for (const button of filters)
		button.onclick = () => {
			category = button.dataset.group!;
			filter();
		};
	empty.querySelector("button")!.onclick = reset;
	search.oninput = filter;
	if (demos) demos.onchange = filter;
	function followAnchor() {
		const target = document.getElementById(location.hash.slice(1));
		if (!target || !directory?.contains(target)) return;
		const card = target.closest<HTMLAnchorElement>(".guide-card");
		if (card) {
			const destination = new URL(card.href);
			destination.search = location.search;
			destination.hash = target.id;
			location.replace(destination.href);
		} else {
			reset();
			target.scrollIntoView({ behavior: "instant" });
		}
	}
	window.addEventListener("hashchange", followAnchor);
	window.addEventListener("pageshow", filter);
	followAnchor();
}

if (guide) {
	const nav = guide.querySelector<HTMLElement>(".guide-scroll nav")!;
	attachScrollbar(nav, nav.querySelector("div")!);
	const toggle = guide.querySelector("button")!;
	const search = guide.querySelector("input")!;
	const sections = [...guide.querySelectorAll("details")];
	nav.addEventListener("click", (event) => {
		if (event.target instanceof HTMLAnchorElement) toggle.setAttribute("aria-expanded", "false");
	});
	const active = guide.querySelector('[aria-current="page"]')!.closest("details");
	function showCurrent() {
		const link = nav.querySelector<HTMLElement>('[aria-current="page"]')!;
		const distance = link.getBoundingClientRect().top - nav.getBoundingClientRect().top;
		if (distance < 0 || distance + link.offsetHeight > nav.clientHeight) nav.scrollTop += distance - nav.clientHeight / 2;
	}
	showCurrent();
	toggle.onclick = () => {
		toggle.setAttribute("aria-expanded", String(toggle.getAttribute("aria-expanded") !== "true"));
		if (!search.value) showCurrent();
	};
	search.oninput = () => {
		const query = search.value.trim().toLowerCase();
		for (const section of sections) {
			const match = section.querySelector("summary")!.textContent!.toLowerCase().includes(query);
			for (const link of section.querySelectorAll("a"))
				link.hidden =
					!matchTopic(link, query) && !match && !(link.dataset.path + " " + link.textContent).toLowerCase().includes(query);
			section.hidden = !section.querySelector("a:not([hidden])");
			section.open = query ? !section.hidden : section === active;
		}
		guide.querySelector<HTMLElement>('[role="status"]')!.hidden = sections.some((section) => !section.hidden);
		if (!query) showCurrent();
	};
}
for (const video of guide?.querySelectorAll("video") ?? []) {
	const fallback = video.nextElementSibling as HTMLAnchorElement;
	const fail = () => {
		video.hidden = true;
		fallback.hidden = false;
	};
	video.querySelector("source")!.onerror = fail;
	video.onerror = fail;
	// The browser can report NETWORK_NO_SOURCE while it is still selecting the source.
	video.onloadedmetadata = () => {
		video.hidden = false;
		fallback.hidden = true;
	};
	if (video.error) fail();
	else if (video.networkState === video.NETWORK_NO_SOURCE && video.readyState === 0) video.load();
	let resume = !matchMedia("(prefers-reduced-motion: reduce)").matches;
	new IntersectionObserver(
		([entry]) => {
			if (entry.intersectionRatio >= 0.15) {
				if (resume) void video.play().catch(() => {});
			} else if (video.currentTime > 0 || !video.paused) {
				resume = !video.paused;
				video.pause();
			}
		},
		{ threshold: 0.15 },
	).observe(video);
}
