import { site } from "../shared/site";
import type { Plugin } from "../types";

type Dropdown = HTMLElement & { close: (...args: unknown[]) => void };
type Row = HTMLElement & {
	data?: {
		initialState?: { isToggled?: boolean };
		defaultListItem?: any;
		toggledListItem?: any;
	};
};

let controller: AbortController | undefined;

// MWEB checks the hash in a microtask before going back to dismiss the picker.
// Keep the current history entry and let the native button perform its own edit.
function keepMobilePickerOpen(signal: AbortSignal) {
	document.addEventListener(
		"click",
		(event) => {
			if (!(event.target instanceof Element) || location.hash !== "#bottom-sheet" || location.pathname !== "/watch") return;
			const sheet = event.target
				.closest("ytm-playlist-add-to-option-renderer button.playlist-add-to-option")
				?.closest("bottom-sheet-container");
			if (!sheet) return;
			const url = location.href;
			const page = url.slice(0, -location.hash.length);
			history.replaceState(history.state, "", page);
			setTimeout(() => {
				if (sheet.isConnected && !sheet.hasAttribute("hidden") && location.href === page)
					history.replaceState(history.state, "", url);
			}, 0);
		},
		{ capture: true, signal },
	);
}

// Only suppress the automatic dismissal of this sheet. Leave Escape, outside clicks and creation alone.
function enable() {
	if (controller) return;
	controller = new AbortController();
	const { signal } = controller;
	if (site.mobile) return keepMobilePickerOpen(signal);
	let release: (() => void) | undefined;
	const restore = () => release?.();
	document.addEventListener("pointerdown", restore, { capture: true, signal });
	document.addEventListener("keydown", restore, { capture: true, signal });
	document.addEventListener("yt-navigate-start", restore, { signal });
	signal.addEventListener("abort", () => {
		restore();
		document.querySelectorAll("[data-yttweak-saved]").forEach((row) => row.removeAttribute("data-yttweak-saved"));
	});
	document.addEventListener(
		"click",
		(event) => {
			restore();
			if (!(event.target instanceof Element)) return;
			const row = event.target.closest<Row>("toggleable-list-item-view-model");
			const popup = row?.closest<Dropdown>("tp-yt-iron-dropdown");
			const data = row?.data;
			if (!row || !data || !popup || typeof popup.close !== "function") return;
			const initial = data.initialState?.isToggled;
			if (typeof initial !== "boolean") return;
			const add = data.defaultListItem?.listItemViewModel?.rendererContext?.commandContext?.onTap?.parallelCommand?.commands;
			const remove = data.toggledListItem?.listItemViewModel?.rendererContext?.commandContext?.onTap?.parallelCommand?.commands;
			const addEndpoint = add?.[0]?.innertubeCommand?.playlistEditEndpoint;
			const removeEndpoint = remove?.[0]?.innertubeCommand?.playlistEditEndpoint;
			if (
				!addEndpoint?.playlistId ||
				addEndpoint.playlistId !== removeEndpoint?.playlistId ||
				addEndpoint.actions?.[0]?.action !== "ACTION_ADD_VIDEO" ||
				removeEndpoint.actions?.[0]?.action !== "ACTION_REMOVE_VIDEO_BY_VIDEO_ID"
			)
				return;

			// YouTube reuses the original onTap even after a successful edit.
			const saved = row.dataset.yttweakSaved === undefined ? initial : row.dataset.yttweakSaved === "true";
			const endpoint = initial ? removeEndpoint : addEndpoint;
			const original = endpoint.actions;
			const descriptor = Object.getOwnPropertyDescriptor(popup, "close");
			Object.defineProperty(popup, "close", { configurable: true, value: () => {} });
			const notice = (initial ? remove : add)[1]?.serialCommand?.commands?.[1]?.innertubeCommand;
			const originalNotice = notice?.showSnackbarCommand;
			if (saved !== initial) {
				endpoint.actions = (saved ? removeEndpoint : addEndpoint).actions;
				// Keep YouTube's own notification and buttons in sync with the reversed action.
				const opposite = (saved ? remove : add)[1]?.serialCommand?.commands?.[1]?.innertubeCommand?.showSnackbarCommand;
				if (originalNotice && opposite) notice.showSnackbarCommand = opposite;
			}
			row.dataset.yttweakSaved = String(!saved);
			const timer = window.setTimeout(restore, 450);
			release = () => {
				release = undefined;
				window.clearTimeout(timer);
				if (descriptor) Object.defineProperty(popup, "close", descriptor);
				else Reflect.deleteProperty(popup, "close");
				if (saved !== initial) endpoint.actions = original;
				if (saved !== initial && originalNotice) notice.showSnackbarCommand = originalNotice;
			};
		},
		{ capture: true, signal },
	);
}

export default {
	"other.multiSave": {
		enable,
		disable() {
			controller?.abort();
			controller = undefined;
		},
	},
} satisfies Record<string, Plugin>;
