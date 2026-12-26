import wirelessRedstone from "../wirelessRedstone";

const storageKey = "YTTweak-plugin-ForceDesktop";
let checked = false;

export default function initForceDesktop() {
	if (window !== window.top || location.host !== "m.youtube.com" || localStorage.getItem(storageKey) !== "1") return;

	// www cannot clear m's cache. Confirm it once the main-world bridge is ready.
	queueMicrotask(() => {
		wirelessRedstone.send("getConfig", ["settings"], ({ settings }) => {
			applyForceDesktop(settings["other.forceDesktop"]);
		});
	});
}

export function applyForceDesktop(enabled: boolean) {
	if (checked || window !== window.top || location.host !== "m.youtube.com") return;
	checked = true;
	if (!enabled) {
		localStorage.removeItem(storageKey);
		return;
	}
	localStorage.setItem(storageKey, "1");

	const url = new URL(location.href);
	// Stop if YouTube sends a desktop request back to the mobile site.
	if (url.searchParams.get("app") === "desktop") return;
	url.hostname = "www.youtube.com";
	url.searchParams.delete("persist_app");
	url.searchParams.set("app", "desktop");
	location.replace(url.href);
}
