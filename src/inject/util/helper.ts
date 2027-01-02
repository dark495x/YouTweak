import { site } from "../shared/site";
import { activePlayer, currentShortResponse, shortsPlayer } from "../shared/player";

let touchPlayerMoveIndex = 0;

export function bodyClass(className: string) {
	return {
		enable: () => {
			document.body.classList.add(className);
		},
		disable: () => {
			document.body.classList.remove(className);
		},
	};
}

export function getPlaybackChannel(response = shortsPlayer.player ? currentShortResponse() : activePlayer.player?.getPlayerResponse?.()) {
	const owner = response?.microformat?.playerMicroformatRenderer?.ownerProfileUrl;
	let legacyId: string | undefined;
	if (typeof owner === "string" && owner) {
		try {
			const url = new URL(owner, "https://www.youtube.com/");
			if (/^https?:\/\/(?:(?:www|m)\.)?youtube\.com$/.test(url.origin)) {
				// Preserve case and historical /channel/, /user/ and /c/ keys, without query parameters.
				const path = decodeURI(url.pathname.slice(1).replace(/\/+$/, ""));
				if (/^@?[^!@,:;=%]+$/.test(path)) legacyId = path;
			}
		} catch {
			// A malformed legacy profile URL must not block the stable channel ID.
		}
	}
	const id: string = response?.videoDetails?.channelId || legacyId || "";
	return { id, legacyId: id !== legacyId ? legacyId : undefined };
}

export function secToMMDD(time: number, forceShowHours = false): string {
	const hours = Math.floor(time / 3600)
		.toString()
		.padStart(2, "0");
	const minutes = Math.floor((time % 3600) / 60)
		.toString()
		.padStart(2, "0");
	const seconds = Math.floor(time % 60)
		.toString()
		.padStart(2, "0");

	return hours !== "00" || forceShowHours ? `${hours}:${minutes}:${seconds}` : `${minutes}:${seconds}`;
}

export function keepPlayerFocus(event: MouseEvent) {
	if (event.button === 0) event.preventDefault();
}

// Reuse the text node so updating a label doesn't wake subtree insertion observers.
export function setLabelText(label: HTMLElement, text: string) {
	const node = label.firstChild;
	if (!node || node.nodeType !== Node.TEXT_NODE || node.nextSibling) label.textContent = text;
	else if (node.nodeValue !== text) node.nodeValue = text;
}

export function touchPlayer() {
	const player = activePlayer.player;
	if (!player) return false;
	if (site.mobile) return true;

	const rect = player.getBoundingClientRect();
	if (rect.width <= 2 || rect.height <= 2) return false;

	touchPlayerMoveIndex = (touchPlayerMoveIndex + 1) % 4;
	const clientX = Math.min(
		Math.max(Math.round(rect.left + rect.width / 2) + (touchPlayerMoveIndex % 2 === 0 ? -1 : 1), Math.ceil(rect.left + 1)),
		Math.floor(rect.right - 1),
	);
	const clientY = Math.min(
		Math.max(Math.round(rect.top + rect.height * 0.35) + (touchPlayerMoveIndex < 2 ? -1 : 1), Math.ceil(rect.top + 1)),
		Math.floor(rect.bottom - 1),
	);

	player.dispatchEvent(
		new MouseEvent("mousemove", {
			bubbles: true,
			cancelable: false,
			composed: true,
			view: window,
			clientX,
			clientY,
			button: 0,
			buttons: 0,
		}),
	);
	return true;
}
