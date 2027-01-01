import { watchMetadataSelector } from "../shared/plugins";
import { site } from "../shared/site";
import { watchVideoId } from "../../util/watchVideoId";
import { metadata as playerMetadata, videoPlayer } from "../shared/player";
import type { Plugin } from "../types";
import {
	createTextSegment,
	decodeHtmlEntities,
	escapeTextForTranslate,
	getImageSrc,
	getImageSrcset,
	getTargetLanguage,
	googleTranslate,
	shouldSkipAutoTranslation,
	translatedHtmlToText,
	type TextSegment,
} from "../util/translate";

const NON_TRANSLATABLE_SELECTOR = "a, img, picture, svg, yt-icon, button, input, textarea, select, video, audio, canvas, iframe";
const mobile = site.mobile;
const music = site.music;
const titleSelector = music
	? "yt-formatted-string.title"
	: mobile
		? ":is(.ytVideoMetadataViewModelTitle, .ytVideoTitleHeaderViewModelTitle, .ytShortsVideoTitleViewModelShortsVideoTitle) > span.ytAttributedStringHost"
		: "#title h1 yt-formatted-string";
const titleStyle = music ? "yttweak-video-list-title" : "yttweak-video-title";
const listTitles = music
	? [
			"ytmusic-two-row-item-renderer yt-formatted-string.title",
			"ytmusic-responsive-list-item-renderer yt-formatted-string.title",
			"ytmusic-responsive-header-renderer h1 yt-formatted-string.title",
			"ytmusic-player-queue-item yt-formatted-string.song-title",
		]
	: [
			"yt-lockup-view-model .ytLockupViewModelMetadata .ytLockupMetadataViewModelTextContainer h3 a .ytAttributedStringWhiteSpacePreWrap",
			// With an inline Shorts title the outside heading contains the channel name.
			"ytm-shorts-lockup-view-model h3.shortsLockupViewModelHostMetadataTitle:not(.shortsLockupViewModelHostOutsideMetadataTitleHasInlineMetadata) span.ytAttributedStringWhiteSpacePreWrap:not(.cbCustomTitle)",
			...(mobile
				? [
						"ytm-playlist-panel-video-renderer .YtmCompactMediaItemHeadline > .ytAttributedStringHost:not(.cbCustomTitle)",
						"ytm-media-item .media-item-headline",
					]
				: [
						"ytd-video-renderer .text-wrapper #title-wrapper a#video-title yt-formatted-string",
						".ytp-modern-videowall-still .ytp-modern-videowall-still-info .ytp-modern-videowall-still-info-title",
						"ytd-playlist-panel-video-renderer #meta span#video-title",
					]),
		];
// Each selector starts with the renderer that owns one title.
const titleCards = listTitles.map((selector) => selector.split(" ", 1)[0]).join(",");
const listTitleSelector = listTitles.join(",");
let descriptionNavigating = false;
let descriptionGeneration = 0;
const snippetObservers = new WeakMap<Element, ResizeObserver>();
let summaryObserver: MutationObserver | undefined;

function refreshMetadata(update: (metadata: HTMLElement, signal: AbortSignal) => void, signal: AbortSignal) {
	for (const element of document.querySelectorAll<HTMLElement>(watchMetadataSelector)) update(element, signal);
}

function translationPlugin(start: (signal: AbortSignal) => void, update?: (metadata: HTMLElement, signal: AbortSignal) => void): Plugin {
	let controller: AbortController | undefined;
	return {
		enable() {
			controller?.abort();
			controller = new AbortController();
			start(controller.signal);
			if (update && (!music || !document.hidden)) refreshMetadata(update, controller.signal);
		},
		disable() {
			controller?.abort();
			controller = undefined;
		},
		configUpdate(previous, next) {
			return (
				previous["comment.targetLanguage"] !== next["comment.targetLanguage"] ||
				previous["comment.neverTranslateLanguages"] !== next["comment.neverTranslateLanguages"]
			);
		},
		initWatchMetadata(metadata, setUpdateListener) {
			if (!update) return;
			const refresh = () => {
				if (controller && metadata.isConnected) update(metadata, controller.signal);
			};
			setUpdateListener((records) => {
				// Description and summary updates share this host but have independent sources.
				const title = update === translateVideoTitle && metadataTitles.get(metadata);
				if (!title || !metadata.contains(title) || records.some((record) => affectsTitle(record, title, titleSelector))) refresh();
			});
			refresh();
		},
	};
}

async function translatePlainText(source: string, targetLanguage: string, signal: AbortSignal) {
	const [translations, detectedLanguages] = await googleTranslate(source, "auto", targetLanguage, true, signal);
	const translation = decodeHtmlEntities(translations[0] ?? "").trim();
	if (!translation || translation === source || shouldSkipAutoTranslation(detectedLanguages[0], targetLanguage)) return;
	return translation;
}

// A renderer may move the original node without its translated sibling.
const renderedText = new WeakMap<HTMLElement, HTMLElement>();

// Ignore changes elsewhere in the renderer, including our own translated sibling.
function affectsTitle({ type, target, addedNodes }: MutationRecord, title: HTMLElement, selector: string) {
	if (type === "attributes") return target.contains(title) && !title.matches(selector);
	if (title.contains(target)) return true;
	if (target !== title.parentNode) return false;
	const translated = renderedText.get(title);
	if (translated && title.nextElementSibling !== translated) return true;
	// A renderer may prepend a replacement before removing the previous title.
	return Array.from(addedNodes).some((node) => node !== translated && node instanceof Element && node.matches(selector));
}

function placeTranslation(element: HTMLElement, translation: HTMLElement, translationClass: string) {
	const next = element.nextElementSibling;
	if (next === translation) return;
	// Never fight another observer for the same slot. Keep our node for reuse if the slot opens up.
	if (next?.classList.contains(translationClass)) translation.remove();
	else element.after(translation);
}

async function translateTextElement(element: HTMLElement, translationClass: string, signal: AbortSignal) {
	const source = element.textContent?.trim() ?? "";
	const currentTranslation = renderedText.get(element);
	if (!source) {
		currentTranslation?.remove();
		renderedText.delete(element);
		delete element.dataset.yttweakTranslation;
		return;
	}
	const targetLanguage = getTargetLanguage();
	const key = `${targetLanguage}\n${source}`;
	if (element.dataset.yttweakTranslation === key) {
		if (currentTranslation) placeTranslation(element, currentTranslation, translationClass);
		return;
	}

	element.dataset.yttweakTranslation = key;
	currentTranslation?.remove();
	renderedText.delete(element);

	try {
		const translatedText = await translatePlainText(source, targetLanguage, signal);
		if (
			signal.aborted ||
			element.dataset.yttweakTranslation !== key ||
			element.textContent?.trim() !== source ||
			!element.isConnected ||
			!translatedText
		)
			return;

		const translation = document.createElement("span");
		translation.className = translationClass;
		translation.textContent = translatedText;
		renderedText.set(element, translation);
		placeTranslation(element, translation, translationClass);
	} catch {
		if (!signal.aborted && element.dataset.yttweakTranslation === key) delete element.dataset.yttweakTranslation;
	}
}

const metadataTitles = new WeakMap<HTMLElement, HTMLElement>();

async function translateVideoTitle(metadata: HTMLElement, signal: AbortSignal) {
	const old = metadataTitles.get(metadata);
	const title = metadata.querySelector<HTMLElement>(titleSelector);
	if (old && old !== title) {
		clearTitle(old, titleStyle);
		metadataTitles.delete(metadata);
	}
	if (!title) return;
	metadataTitles.set(metadata, title);
	await translateTextElement(title, titleStyle + "-translate", signal);
	if (signal.aborted || metadataTitles.get(metadata) !== title) return;
	title.parentElement?.classList.toggle(titleStyle + "-translated", renderedText.has(title));
}

function clearTitle(title: HTMLElement, style: string) {
	delete title.dataset.yttweakTranslationHooked;
	delete title.dataset.yttweakTranslation;
	const translation = renderedText.get(title);
	const parent = translation?.parentElement ?? title.parentElement;
	translation?.remove();
	renderedText.delete(title);
	parent?.classList.remove(style + "-translated");
	parent?.closest("h3")?.classList.remove(style + "-translated");
}

function watchTitles(signal: AbortSignal) {
	const tracked = new Map<HTMLElement, HTMLElement>();
	const containers = new WeakSet<Element>();
	const style = "yttweak-video-list-title";
	async function update(card: HTMLElement) {
		const old = tracked.get(card);
		const title = card.isConnected ? card.querySelector<HTMLElement>(listTitleSelector) : null;
		if (old && old !== title) {
			clearTitle(old, style);
			tracked.delete(card);
		}
		if (!card.isConnected) return;
		// Class changes can make a reused node eligible before or after the text arrives.
		observer.observe(card, { subtree: true, characterData: true, attributeFilter: ["class", "id"] });
		if (!title) return;
		// A reused card may have moved. Remember its path without retaining detached wrappers.
		for (let node = card.parentElement; node; node = node.parentElement) containers.add(node);
		if (old !== title) {
			tracked.set(card, title);
			title.dataset.yttweakTranslationHooked = "true";
			delete title.dataset.yttweakTranslation;
		}
		await translateTextElement(title, style + "-translate", signal);
		if (signal.aborted || tracked.get(card) !== title) return;
		const translated = renderedText.has(title);
		title.parentElement?.classList.toggle(style + "-translated", translated);
		title.closest("h3")?.classList.toggle(style + "-translated", translated);
	}

	const observer = new MutationObserver((records) => {
		const dirty = new Set<HTMLElement>();
		const roots = new Set<HTMLElement>();
		for (const record of records) {
			const { target, addedNodes, removedNodes } = record;
			const parent = target instanceof Element ? target : target.parentElement;
			const card = parent instanceof HTMLElement && tracked.has(parent) ? parent : parent?.closest<HTMLElement>(titleCards);
			if (card) {
				const title = tracked.get(card);
				if (!title || !card.contains(title) || affectsTitle(record, title, listTitleSelector)) dirty.add(card);
				continue;
			}
			for (const node of removedNodes) {
				if (!(node instanceof HTMLElement) || node.isConnected) continue;
				if (tracked.has(node)) dirty.add(node);
				else if (containers.has(node)) roots.add(node);
			}
			// A shared scan is only cheaper when the whole container is new.
			if (addedNodes.length > 1 && parent instanceof HTMLElement && parent.childNodes.length === addedNodes.length) {
				roots.add(parent);
				continue;
			}
			for (const node of addedNodes) {
				if (!(node instanceof HTMLElement) || !node.isConnected) continue;
				if (node.matches(titleCards)) dirty.add(node);
				else if (node.childElementCount) roots.add(node);
			}
		}
		for (const root of roots) {
			let parent = root.parentElement;
			while (parent && !roots.has(parent)) parent = parent.parentElement;
			if (!parent) root.querySelectorAll<HTMLElement>(titleCards).forEach((card) => dirty.add(card));
		}
		dirty.forEach(update);
	});

	function syncVisibility() {
		observer.disconnect();
		if (document.hidden) return;
		observer.observe(document.body, { subtree: true, childList: true });
		for (const card of tracked.keys()) if (!card.isConnected) void update(card);
		document.querySelectorAll<HTMLElement>(titleCards).forEach(update);
	}
	document.addEventListener("visibilitychange", syncVisibility, { signal });
	syncVisibility();
	signal.addEventListener(
		"abort",
		() => {
			observer.disconnect();
			tracked.forEach((title) => clearTitle(title, style));
			tracked.clear();
		},
		{ once: true },
	);
}

async function translateVideoSummary(metadata: HTMLElement, signal: AbortSignal) {
	if (mobile) {
		const paragraph = metadata.querySelector<HTMLElement>(".videoSummaryContentViewModelParagraphContainer");
		if (paragraph) await translateTextElement(paragraph, "yttweak-video-summary-translate-expanded", signal);
		return;
	}
	const summary = metadata
		.querySelector(".videoSummaryContentViewModelParagraphContainer")
		?.closest<HTMLElement>("#video-summary, ytd-expandable-metadata-renderer");
	const content = summary?.querySelector<HTMLElement>("#content");
	const collapsedTitle = summary?.querySelector<HTMLElement>("#collapsed-title");
	const source = content?.querySelector<HTMLElement>(".videoSummaryContentViewModelParagraphContainer");
	const sourceText = source?.innerText.trim();
	if (!summary || !content || !collapsedTitle || !source || !sourceText) return;

	if (!content.dataset.yttweakTranslationHooked) {
		content.dataset.yttweakTranslationHooked = "true";
		summaryObserver?.disconnect();
		summaryObserver = new MutationObserver(() => {
			const translation = summary.querySelector<HTMLElement>(".yttweak-video-summary-translate-collapsed");
			if (translation) translation.hidden = !content.hidden;
		});
		summaryObserver.observe(content, {
			attributes: true,
			attributeFilter: ["hidden"],
		});
	}

	const targetLanguage = getTargetLanguage();
	const key = `${targetLanguage}\n${sourceText}`;
	const currentExpandedTranslation = summary.querySelector(".yttweak-video-summary-translate-expanded");
	const currentCollapsedTranslation = summary.querySelector<HTMLElement>(".yttweak-video-summary-translate-collapsed");
	if (source.dataset.yttweakTranslation === key) {
		if (currentCollapsedTranslation) currentCollapsedTranslation.hidden = !content.hidden;
		return;
	}

	source.dataset.yttweakTranslation = key;
	currentExpandedTranslation?.remove();
	currentCollapsedTranslation?.remove();

	try {
		const translatedText = await translatePlainText(sourceText, targetLanguage, signal);
		if (
			signal.aborted ||
			source.dataset.yttweakTranslation !== key ||
			source.innerText.trim() !== sourceText ||
			!source.isConnected ||
			!translatedText
		) {
			return;
		}

		const expandedTranslation = document.createElement("span");
		expandedTranslation.className = "yttweak-video-description-translate yttweak-video-summary-translate-expanded";
		expandedTranslation.textContent = translatedText;
		source.after(expandedTranslation);

		const collapsedTranslation = document.createElement("span");
		collapsedTranslation.className = "yttweak-video-summary-translate-collapsed";
		collapsedTranslation.textContent = translatedText;
		collapsedTranslation.hidden = !content.hidden;
		collapsedTitle.after(collapsedTranslation);
	} catch {
		if (!signal.aborted && source.dataset.yttweakTranslation === key) delete source.dataset.yttweakTranslation;
	}
}

async function createRichTextTranslation(source: HTMLElement, targetLanguage: string, signal: AbortSignal) {
	const translation = source.cloneNode(true) as HTMLElement;
	translation.removeAttribute("id");
	translation.removeAttribute("data-yttweak-translation");
	translation.querySelectorAll("[id]").forEach((element) => element.removeAttribute("id"));

	const segments: Array<[Text, TextSegment]> = [];
	const walker = document.createTreeWalker(translation, NodeFilter.SHOW_TEXT);
	while (walker.nextNode()) {
		const node = walker.currentNode as Text;
		const segment = createTextSegment(node.data);
		if (segment.source && !node.parentElement?.closest(NON_TRANSLATABLE_SELECTOR)) segments.push([node, segment]);
	}
	if (segments.length === 0) return null;

	const [translations, detectedLanguages] = await googleTranslate(
		segments.map(([, segment]) => escapeTextForTranslate(segment.source)),
		"auto",
		targetLanguage,
		true,
		signal,
	);

	let changed = false;
	segments.forEach(([node, segment], index) => {
		const translatedText = translatedHtmlToText(translations[index] ?? "").trim();
		if (!translatedText || translatedText === segment.source || shouldSkipAutoTranslation(detectedLanguages[index], targetLanguage))
			return;

		node.data = segment.leading + translatedText + segment.trailing;
		changed = true;
	});

	return changed ? translation : null;
}

function syncRichTextImages(source: HTMLElement, translation: HTMLElement) {
	const sourceImages = source.querySelectorAll<HTMLImageElement>("img");
	translation.querySelectorAll<HTMLImageElement>("img").forEach((image, index) => {
		const syncImage = () => {
			const src = getImageSrc(sourceImages[index]);
			const srcset = getImageSrcset(sourceImages[index]);
			if (src) image.src = src;
			if (srcset) image.srcset = srcset;
			if (!src && !srcset) return false;

			image.loading = "eager";
			image.classList.add("ytCoreImageLoaded");
			return true;
		};
		if (!syncImage()) sourceImages[index]?.addEventListener("load", syncImage, { once: true });
	});
}

function hasEmptyDescription() {
	const id = watchVideoId(location.href);
	if (!id) return false;
	let details = playerMetadata.video?.videoDetails;
	if (details?.videoId !== id) details = videoPlayer.player?.getPlayerResponse?.()?.videoDetails;
	return details?.videoId === id && typeof details.shortDescription === "string" && !details.shortDescription.trim();
}

async function translateDescriptionSource(
	expander: HTMLElement,
	source: HTMLElement | null,
	branchName: "snippet" | "expanded",
	signal: AbortSignal,
) {
	const translationClass = `yttweak-video-description-translate-${branchName}`;
	// Hover can replace the snippet source without removing the mounted translation.
	if (expander.querySelector(`.${translationClass}`)) return;
	if (!source || source.dataset.yttweakTranslation || !source.textContent?.trim()) return;
	source.dataset.yttweakTranslation = "true";
	const generation = descriptionGeneration;

	try {
		const translation = await createRichTextTranslation(source, getTargetLanguage(), signal);
		if (signal.aborted || generation !== descriptionGeneration || !source.isConnected) return;
		if (hasEmptyDescription()) {
			clearDescription(expander);
			return;
		}
		if (!translation) return;

		translation.classList.add("ytd-text-inline-expander", "yttweak-video-description-translate", translationClass);
		syncRichTextImages(source, translation);
		expander.querySelector(`.${translationClass}`)?.remove();
		if (branchName === "snippet") {
			expander.querySelector("#expand")?.after(translation);
			const snippet = expander.querySelector<HTMLElement>("#snippet");
			if (snippet) {
				// Soft wraps change the visible line count without adding newlines.
				const updateHeight = () => {
					const lineHeight = parseFloat(getComputedStyle(snippet).lineHeight);
					if (snippet.clientHeight && lineHeight > 0)
						translation.style.maxHeight = Math.max(1, Math.round(snippet.clientHeight / lineHeight)) + "lh";
				};
				updateHeight();
				const observer = new ResizeObserver(updateHeight);
				observer.observe(snippet);
				snippetObservers.set(translation, observer);
			}
		} else {
			(mobile ? expander : source.closest("#expanded"))?.append(translation);
		}
	} catch {
		if (!signal.aborted && generation === descriptionGeneration) delete source.dataset.yttweakTranslation;
	}
}

function translateDescription(metadata: HTMLElement, signal: AbortSignal) {
	if (descriptionNavigating) return;
	if (mobile) {
		const container = metadata.querySelector<HTMLElement>(
			"ytm-expandable-video-description-body-renderer .expandable-video-description-container",
		);
		if (!container) return;
		const source = container.querySelector<HTMLElement>("collapsible-string span.ytAttributedStringHost");
		void translateDescriptionSource(container, source, "expanded", signal);
		return;
	}
	const expander = metadata.querySelector<HTMLElement>("#description #description-inline-expander");
	if (!expander) return;
	const snippet = expander.querySelector<HTMLElement>(
		":scope > #snippet > #snippet-text > #attributed-snippet-text > span.ytAttributedStringHost",
	);
	const expanded = expander.querySelector<HTMLElement>(":scope > #expanded > yt-attributed-string > span.ytAttributedStringHost");
	// Hover briefly detaches the snippet while the expanded text may not have rendered yet.
	const hasSource = Boolean(snippet || expanded);
	if (hasEmptyDescription() || (hasSource && !snippet?.textContent?.trim() && !expanded?.textContent?.trim())) {
		if (expander.querySelector(".yttweak-video-description-translate, [data-yttweak-translation], [data-yttweak-original-height]"))
			clearDescription(expander);
		return;
	}
	if (!hasSource || !metadata.querySelector<HTMLElement>("#title h1 yt-formatted-string")?.textContent?.trim()) return;

	void translateDescriptionSource(expander, snippet, "snippet", signal);
	void translateDescriptionSource(expander, expanded, "expanded", signal);
}

function clearDescription(root: ParentNode = document) {
	descriptionGeneration++;
	root.querySelectorAll<HTMLElement>(
		mobile
			? "ytm-expandable-video-description-body-renderer [data-yttweak-translation]"
			: "#description-inline-expander span.ytAttributedStringHost[data-yttweak-translation]",
	).forEach((source) => {
		delete source.dataset.yttweakTranslation;
	});
	root.querySelectorAll(".yttweak-video-description-translate-snippet, .yttweak-video-description-translate-expanded").forEach((el) => {
		snippetObservers.get(el)?.disconnect();
		snippetObservers.delete(el);
		el.remove();
	});
}

export default {
	"translate.enable.videoTitle": translationPlugin((signal) => {
		signal.addEventListener(
			"abort",
			() => {
				document.querySelectorAll<HTMLElement>(watchMetadataSelector).forEach((metadata) => {
					const title = metadataTitles.get(metadata);
					if (title) clearTitle(title, titleStyle);
					metadataTitles.delete(metadata);
				});
			},
			{ once: true },
		);
	}, translateVideoTitle),
	"translate.enable.videoListTitle": translationPlugin(watchTitles),
	"translate.enable.videoDescription": translationPlugin((signal) => {
		document.body.classList.add("yttweak-translate-video-description");
		window.addEventListener(
			"yt-navigate-start",
			() => {
				descriptionNavigating = true;
				clearDescription();
			},
			{ signal },
		);
		window.addEventListener(
			"yt-page-data-updated",
			() => {
				descriptionNavigating = false;
				refreshMetadata(translateDescription, signal);
			},
			{ signal },
		);
		signal.addEventListener(
			"abort",
			() => {
				descriptionNavigating = false;
				clearDescription();
				document.body.classList.remove("yttweak-translate-video-description");
			},
			{ once: true },
		);
	}, translateDescription),
	"translate.enable.videoSummary": translationPlugin((signal) => {
		signal.addEventListener(
			"abort",
			() => {
				summaryObserver?.disconnect();
				summaryObserver = undefined;
				document
					.querySelectorAll(".yttweak-video-summary-translate-expanded, .yttweak-video-summary-translate-collapsed")
					.forEach((el) => el.remove());
				document
					.querySelectorAll<HTMLElement>(
						"#content[data-yttweak-translation-hooked], .videoSummaryContentViewModelParagraphContainer",
					)
					.forEach((el) => {
						delete el.dataset.yttweakTranslation;
						delete el.dataset.yttweakTranslationHooked;
					});
			},
			{ once: true },
		);
	}, translateVideoSummary),
} satisfies Record<string, Plugin>;
