import { site } from "../shared/site";
import { canAdjustVolume } from "../../util/canAdjustVolume";
import { functionButtons } from "../../util/functionButtons";
import config from "../config";
import { i18n } from "../i18n";
import { videoPlayer } from "../shared/player";
import type { Plugin } from "../types";
import { getButtonTrackWidth, watchPlayerControlLayout, shouldCollapsePlayerControls } from "../util/playerControlCollapse";
import { bindFullscreenPull } from "../util/mobileGestures";
import { closeMobilePanel, toggleMobilePanel } from "../util/mobilePanels";
import { createBox, updateFunctionButtons, yttBtnBox } from "./player-function-buttons";
import { mountInPageFullscreenButton } from "./player-inPageFullscreen";
import { applySpeedButtonCollapseState, mountSpeedButtonStrip } from "./player-speedButton";

let layout: MutationObserver | undefined;
let barHost: Element | null = null;

// A descendant :has() on the entire watch page invalidates styles on unrelated player mutations.
function setBarHost(watch: Element | null) {
	if (watch === barHost) return;
	barHost?.classList.remove("yttweak-has-button-bar");
	barHost = watch;
	barHost?.classList.add("yttweak-has-button-bar");
}

// The watch content can paint before the player has matching metadata and accepts controls.
async function reserveMobileRow() {
	if (!site.mobile) return;
	const settings = config.getAll();
	const enabled =
		settings["player.ui.enableSpeedButtons"] ||
		settings["player.ui.inPageFullscreen"] ||
		functionButtons.some(({ icon, key }) => icon !== "volume-booster" && settings[key]) ||
		(settings["mobile.volume"] && (await canAdjustVolume()));
	if (settings === config.getAll()) document.body.classList.toggle("yttweak-mobile-bar", enabled);
}

function bindMobileLayout(bar: HTMLDivElement, signal: AbortSignal) {
	const toggle = document.createElement("button");
	toggle.type = "button";
	toggle.className = "yttweak-mobile-speed-toggle";
	toggle.title = i18n.music_speed;
	toggle.setAttribute("aria-label", toggle.title);
	toggle.setAttribute("aria-controls", "yttweak-mobile-speeds");
	toggle.ariaExpanded = "false";
	// Start with a single row even when all 14 presets are enabled. Expand only once measured.
	toggle.hidden = !config.get("player.ui.enableSpeedButtons");
	bar.classList.toggle("compact", !toggle.hidden);
	toggle.onclick = () => {
		const speeds = bar.querySelector<HTMLElement>(".yttweak-speed-buttons");
		if (speeds) toggleMobilePanel("speed", toggle, speeds);
	};
	bar.insertBefore(toggle, bar.querySelector(".yttweak-speed-buttons, .yttweak-in-page-fullscreen-button"));
	const functions = bar.querySelector<HTMLElement>(".yttweak-player-function-buttons");

	function fitsOneRow() {
		const speeds = bar.querySelector<HTMLElement>(".yttweak-speed-buttons");
		if (!speeds || !document.body.hasAttribute("yttweak-enable-speed-button")) return true;
		const fullscreen = bar.querySelector<HTMLElement>(".yttweak-in-page-fullscreen-button");
		const gap = parseFloat(getComputedStyle(bar).columnGap) || 0;
		// Measure the full row even while the speed strip is hidden or the function strip is scrolling.
		let required = getButtonTrackWidth(speeds, config.get("player.ui.collapseSpeedButtons"));
		if (functions?.offsetWidth)
			required += gap + getButtonTrackWidth(functions, config.get("player.ui.functionButtons.collapseButtons"));
		if (fullscreen?.offsetWidth) required += gap + fullscreen.offsetWidth;
		return required <= width;
	}

	let width = 0;
	let height: number | undefined;
	// MWEB can replace #player-container-id while the toolbar stays fullscreen.
	// Inherit the height from their stable parent only for the duration of fullscreen.
	function reserveSpace() {
		if (bar.parentElement === document.body && height !== undefined)
			document.body.style.setProperty("--yttweak-mobile-bar-height", height + "px");
		else document.body.style.removeProperty("--yttweak-mobile-bar-height");
	}
	document.addEventListener("yttweak-in-page-fullscreen-change", reserveSpace, { signal });
	const size = new ResizeObserver(([{ contentRect }]) => {
		if (height !== contentRect.height) {
			height = contentRect.height;
			if (bar.parentElement === document.body) reserveSpace();
		}
		// Folding the strip can change the height of the bar we just measured.
		if (width !== contentRect.width) {
			width = contentRect.width;
			videoPlayer.requestLayout?.();
		}
	});
	size.observe(bar);
	signal.addEventListener(
		"abort",
		() => {
			size.disconnect();
			document.body.style.removeProperty("--yttweak-mobile-bar-height");
		},
		{ once: true },
	);
	return () => {
		if (!width) return;
		const fits = fitsOneRow();
		if (toggle.hidden === fits) return;
		bar.classList.toggle("compact", !fits);
		toggle.hidden = fits;
		if (fits) closeMobilePanel("speed");
	};
}

function syncButtonBar() {
	const { buttonBar } = videoPlayer;
	const mobile = site.mobile;
	if (mobile && !videoPlayer.player) return;
	const shorts = mobile && location.pathname.startsWith("/shorts/");
	const inPageFullscreen = document.body.classList.contains("yttweak-player-in-page-fullscreen");
	let below: Element | null = null;
	if (mobile) {
		// Mobile always uses the standalone bar. The placement preference applies only to desktop.
		// YouTube transforms the watch content during touchend. Keep floating controls outside it.
		below = shorts || inPageFullscreen ? document.body : document.querySelector("ytm-watch .watch-below-the-player");
	} else if (
		videoPlayer.controls &&
		config.get("player.ui.buttonsBelowPlayer") &&
		location.pathname === "/watch" &&
		!document.fullscreenElement &&
		!inPageFullscreen
	) {
		below = document.querySelector(
			"ytd-watch-flexy:not([hidden]):not([fullscreen])[full-bleed-player] > #columns, " +
				"ytd-watch-flexy:not([hidden]):not([fullscreen]) #primary-inner > #below",
		);
	}

	if (mobile || below) {
		// The mobile player is sticky. Its standalone toolbar belongs to the scrolling content.
		if (buttonBar && (mobile ? buttonBar.parentElement === below : buttonBar.nextElementSibling === below)) return;
		const bar = (videoPlayer.buttonBar ??= document.createElement("div"));
		bar.id = "yttweak-button-bar";
		if (mobile) {
			bar.classList.add("mobile");
			bar.classList.toggle("shorts", shorts);
			// On a cold load the player can precede the watch content. initWatchMetadata
			// mounts the same prepared controls as soon as the host is available.
			if (below === document.body) document.body.append(bar);
			else if (below) below.prepend(bar);
			else if (bar.parentElement) bar.remove();
		} else if (below) {
			below.before(bar);
			setBarHost(below.closest("ytd-watch-flexy"));
		}
	} else {
		if (!buttonBar) return;
		setBarHost(null);
		buttonBar.remove();
		videoPlayer.buttonBar = null;
	}

	// Move the existing controls so their event handlers and playback state stay intact.
	createBox();
	mountSpeedButtonStrip();
	mountInPageFullscreenButton();
	updateFunctionButtons();
}

function watchLayout() {
	layout?.disconnect();
	if (config.get("player.ui.buttonsBelowPlayer") && videoPlayer.controls) {
		layout = new MutationObserver(syncButtonBar);
		const watch = document.querySelector("ytd-watch-flexy:not([hidden])");
		if (watch) layout.observe(watch, { attributeFilter: ["fullscreen", "hidden", "full-bleed-player"] });
	}
	syncButtonBar();
}

export default {
	"player.ui.buttonsBelowPlayer": {
		setup: reserveMobileRow,
		initPlayer(signal) {
			document.addEventListener("fullscreenchange", syncButtonBar, { signal });
			document.addEventListener("yttweak-in-page-fullscreen-change", syncButtonBar, { signal });
			document.addEventListener("yt-navigate-finish", syncButtonBar, { signal });
			signal.addEventListener(
				"abort",
				() => {
					if (site.mobile) closeMobilePanel();
					layout?.disconnect();
					layout = undefined;
					setBarHost(null);
					videoPlayer.buttonBar?.remove();
					videoPlayer.buttonBar = null;
				},
				{ once: true },
			);
			watchLayout();
			const bar = videoPlayer.buttonBar;
			let fitSpeeds: (() => void) | undefined;
			if (site.mobile && bar && !bar.classList.contains("shorts")) {
				fitSpeeds = bindMobileLayout(bar, signal);
				bindFullscreenPull(bar, signal);
			}
			watchPlayerControlLayout(signal, () => {
				const functions = config.get("player.ui.functionButtons.collapseButtons");
				const speeds = config.get("player.ui.collapseSpeedButtons");
				const folded = shouldCollapsePlayerControls(functions);
				yttBtnBox?.classList.toggle("yttweak-collapsed", folded);
				// Keep the previous body selectors available to custom styles.
				document.body.classList.toggle("yttweak-player-collapse-function-buttons", folded);
				applySpeedButtonCollapseState(
					config.get("player.ui.enableSpeedButtons") && (speeds === functions ? folded : shouldCollapsePlayerControls(speeds)),
				);
				fitSpeeds?.();
			});
		},
		initWatchMetadata() {
			if (site.mobile) syncButtonBar();
			else watchLayout();
		},
		configUpdate(previous, next) {
			void reserveMobileRow();
			if (
				previous["player.ui.functionButtons.collapseButtons"] !== next["player.ui.functionButtons.collapseButtons"] ||
				previous["player.ui.collapseSpeedButtons"] !== next["player.ui.collapseSpeedButtons"] ||
				previous["player.ui.inPageFullscreen"] !== next["player.ui.inPageFullscreen"] ||
				previous["other.playerNetworkSpeed.mode"] !== next["other.playerNetworkSpeed.mode"] ||
				previous["other.playerNetworkSpeed.trackPageTraffic"] !== next["other.playerNetworkSpeed.trackPageTraffic"]
			)
				videoPlayer.requestLayout?.();
			return false;
		},
		videoSrcChange: syncButtonBar,
		enable: watchLayout,
		disable: watchLayout,
	},
} satisfies Record<string, Plugin>;
