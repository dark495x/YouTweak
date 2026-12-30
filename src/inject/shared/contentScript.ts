// FUCK WebKit, FUCK Safari.
// One content script, two matching host grants, two executions.
// On Safari 26.5.2, granting both *.youtube.com and m.youtube.com ran the same script twice
// in one frame. Two MutationObservers kept moving their translations ahead of each other,
// freezing the page. Mark each entry before the first await so only one copy initializes.
// Old per-grant loop: https://github.com/WebKit/WebKit/blob/1b6d01676f1b9105f5b0ed848fdb25810f729822/Source/WebKit/UIProcess/Extensions/Cocoa/WebExtensionContextCocoa.mm#L4373-L4415
// Upstream per-document, per-world deduplication: https://github.com/WebKit/WebKit/commit/3ad5e937eb1a397e50cb0079286fddc900f3c386

export function isEnabled(name: "mainWorld" | "isolatedWorld" | "metronome") {
	window.__YT_TWEAK__ ??= {};
	const enabled: Record<string, boolean> = (window.__YT_TWEAK__.enabled ??= {});
	if (enabled[name]) return true;
	enabled[name] = true;
	return false;
}
