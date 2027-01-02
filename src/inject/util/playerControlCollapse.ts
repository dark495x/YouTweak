import { site } from "../shared/site";
import config from "../config";
import { videoPlayer } from "../shared/player";
import { touchPlayer } from "./helper";
import { dismissOutsideMobilePanel } from "./mobilePanels";

import type { PlayerButtonCollapseMode } from "@/defaultConfig";

export type PlayerDrag = { x: number; y: number; direction?: "horizontal" | "vertical" };

// Once a drag is claimed, drifting across the diagonal must not transfer it to another control.
export function dragDirection(start: PlayerDrag, point: Pick<PointerEvent, "clientX" | "clientY">) {
	if (start.direction) return start.direction;
	const dx = point.clientX - start.x;
	const dy = point.clientY - start.y;
	if (Math.hypot(dx, dy) < 8) return;
	start.direction = Math.abs(dx) > Math.abs(dy) ? "horizontal" : "vertical";
	return start.direction;
}

export function hasHorizontalScroll(target: EventTarget | null) {
	if (!site.mobile || !(target instanceof Element)) return false;
	const row = target.closest(".yttweak-player-function-buttons, .yttweak-speed-button-track");
	return !!row && row.scrollWidth > row.clientWidth;
}

// A touch can yield a compatibility click on a different element after the strip folds.
let handled: { strip: HTMLElement; time: number; x: number; y: number } | null = null;

export function consumePlayerTap(event: PointerEvent, strip: HTMLElement) {
	handled = { strip, time: event.timeStamp, x: event.clientX, y: event.clientY };
}

export function watchPlayerControlTaps(signal: AbortSignal) {
	let open: HTMLElement | null = null;
	let keepVisible: number | undefined;
	let clearOverflow: (() => void) | undefined;
	const collapsible = ".yttweak-player-function-buttons.yttweak-collapsed, .yttweak-speed-buttons.yttweak-collapsed";
	let pending: (PlayerDrag & { strip: HTMLElement; pointerId: number; slider: boolean }) | null = null;
	const options = { capture: true, signal };

	function close() {
		if (keepVisible !== undefined) window.clearInterval(keepVisible);
		keepVisible = undefined;
		clearOverflow?.();
		clearOverflow = undefined;
		open?.classList.remove("yttweak-tap-open");
		open = null;
		pending = null;
	}

	function expand(strip: HTMLElement) {
		open = strip;
		strip.classList.add("yttweak-tap-open");
		const left = strip.parentElement;
		if (left?.matches(".ytp-left-controls")) {
			// The native left group clips its children even when the buttons have a higher z-index.
			const overflow = new ResizeObserver(() => {
				const bounds = left.getBoundingClientRect();
				const buttons = strip.getBoundingClientRect();
				left.classList.toggle("yttweak-tap-overflow", buttons.left < bounds.left || buttons.right > bounds.right);
			});
			overflow.observe(left);
			overflow.observe(strip);
			clearOverflow = () => {
				overflow.disconnect();
				left.classList.remove("yttweak-tap-overflow");
			};
		}
		touchPlayer();
		keepVisible = window.setInterval(() => {
			if (!strip.isConnected || !strip.matches(collapsible) || !touchPlayer()) close();
		}, 600);
	}

	// Touch can leave :hover latched. Restore normal hover and focus on mouse movement or Tab.
	function resumeHover(event?: KeyboardEvent) {
		if (event && event.key !== "Tab") return;
		close();
		document.body.classList.remove("yttweak-touch-controls");
		document.removeEventListener("pointermove", onPointerMove, true);
		document.removeEventListener("keydown", resumeHover, true);
	}

	function onPointerMove(event: PointerEvent) {
		if (event.pointerType === "mouse") return resumeHover();
		if (pending && pending.pointerId === event.pointerId) dragDirection(pending, event);
	}

	function onPointerDown(event: PointerEvent) {
		if (!event.isPrimary) return;
		handled = pending = null;
		if (event.pointerType !== "touch" || !(event.target instanceof Element)) return;
		const strip = event.target.closest<HTMLElement>(collapsible);
		if (open && open !== strip) close();
		if (!strip || event.target.closest(".yttweak-pitch-toggle")) return;
		const slider =
			strip.matches(".yttweak-speed-buttons") &&
			document.body.hasAttribute("yttweak-enable-speed-slider") &&
			!hasHorizontalScroll(event.target);
		pending = { strip, pointerId: event.pointerId, x: event.clientX, y: event.clientY, slider };
		if (strip === open) return;

		// A mouse may already have expanded the group before the finger touches it.
		const folded = Array.from(strip.querySelectorAll<HTMLButtonElement>("button:not(.yttweak-pitch-toggle)")).some((button) => {
			const style = getComputedStyle(button);
			// Safari can apply :hover before pointerdown, while the button is still zero-width.
			return style.display !== "none" && (style.pointerEvents === "none" || button.offsetWidth === 0);
		});
		document.body.classList.add("yttweak-touch-controls");
		document.addEventListener("pointermove", onPointerMove, options);
		document.addEventListener("keydown", resumeHover, options);
		if (!folded) {
			expand(strip);
			return;
		}
		// Don't start the speed slider on the opening tap.
		event.stopPropagation();
	}

	function onPointerUp(event: PointerEvent) {
		if (!pending || pending.pointerId !== event.pointerId) return;
		const { strip, slider } = pending;
		const dragged = dragDirection(pending, event);
		pending = null;
		if (!(event.target instanceof Element) || !strip.contains(event.target)) return close();

		// Safari may omit click entirely or send it as a mouse event after touch.
		consumePlayerTap(event, strip);
		// YouTube's pull-down gesture can end with pointerup instead of pointercancel.
		if (dragged) return close();
		if (strip !== open) {
			event.stopPropagation();
			if (site.mobile) dismissOutsideMobilePanel(strip);
			expand(strip);
			return;
		}
		close();
		// With the slider enabled its own pointerup already handles both taps and drags.
		if (slider) return;
		// YouTube can intercept synthetic clicks before they reach the player's buttons.
		const button = event.target.closest("button");
		if (!button?.onclick || !strip.contains(button)) return;
		// This action bypasses the document click listener, including on Safari.
		if (site.mobile) dismissOutsideMobilePanel(button);
		button.onclick(event);
	}

	function onClick(event: MouseEvent) {
		// Safari may retarget the click to the control uncovered by the collapsing strip.
		// A new pointerdown clears this guard. Keep keyboard and programmatic clicks working.
		if (
			handled &&
			event.isTrusted &&
			event.detail > 0 &&
			event.timeStamp - handled.time < 750 &&
			((event.target instanceof Element && handled.strip.contains(event.target)) ||
				Math.hypot(event.clientX - handled.x, event.clientY - handled.y) < 12)
		) {
			event.preventDefault();
			event.stopPropagation();
			return;
		}
		close();
	}

	document.addEventListener("pointerdown", onPointerDown, options);
	document.addEventListener("pointerup", onPointerUp, options);
	document.addEventListener("pointercancel", close, options);
	// Consume the browser's follow-up click before document-level outside-click handlers.
	window.addEventListener("click", onClick, options);
	signal.addEventListener(
		"abort",
		() => {
			handled = null;
			resumeHover();
		},
		{ once: true },
	);
}

export function watchPlayerControlLayout(signal: AbortSignal, refresh: () => void) {
	const { controls } = videoPlayer;
	let timer: number | undefined;
	function schedule() {
		window.clearTimeout(timer);
		if (document.hidden) return;
		const auto =
			config.get("player.ui.functionButtons.collapseButtons") === "auto" ||
			(config.get("player.ui.enableSpeedButtons") && config.get("player.ui.collapseSpeedButtons") === "auto");
		if (!controls || videoPlayer.buttonBar || !auto) return refresh();

		// A late SponsorBlock button changes the native group's width without resizing the player.
		let width = 0;
		let rightWidth = 0;
		const check = () => {
			timer = window.setTimeout(check, 1000);
			const nextWidth = controls.clientWidth;
			const nextRight = controls.querySelector<HTMLElement>(".ytp-right-controls")?.offsetWidth ?? 0;
			if (!nextWidth || (width === nextWidth && rightWidth === nextRight)) return;
			width = nextWidth;
			rightWidth = nextRight;
			refresh();
		};
		timer = window.setTimeout(check, 300);
	}

	videoPlayer.requestLayout = schedule;
	schedule();
	signal.addEventListener(
		"abort",
		() => {
			if (videoPlayer.requestLayout === schedule) videoPlayer.requestLayout = undefined;
			window.clearTimeout(timer);
		},
		{ once: true },
	);
}

function getOuterWidth(element: Element | null) {
	if (!element) return 0;

	const style = getComputedStyle(element);
	if (style.display === "none") return 0;

	let width = element.getBoundingClientRect().width;
	// A compact mobile bar hides the entire speed strip, including the fixed-width pitch button.
	if (!width && element.matches(".yttweak-pitch-toggle")) width = Number.parseFloat(style.width) || 0;
	return (
		Math.max(width, element.matches(".ytp-time-display") ? element.scrollWidth : 0) +
		(Number.parseFloat(style.marginLeft) || 0) +
		(Number.parseFloat(style.marginRight) || 0)
	);
}

// Measuring by expanding live buttons starts their delayed collapse on every resize,
// including every frame of another extension's animation in the right controls.
export function getButtonTrackWidth(strip: Element, mode: PlayerButtonCollapseMode, style = getComputedStyle(strip)) {
	const track = strip.querySelector(".yttweak-speed-button-track") ?? strip;
	let count = 0;
	for (const button of track.children) {
		if ((button as HTMLElement).hidden) continue;
		count++;
		if (mode === "always") break;
	}
	return (
		(Number.parseFloat(style.paddingLeft) || 0) +
		(Number.parseFloat(style.paddingRight) || 0) +
		(Number.parseFloat(style.borderLeftWidth) || 0) +
		(Number.parseFloat(style.borderRightWidth) || 0) +
		count * (Number.parseFloat(style.getPropertyValue("--yttweak-button-width")) || 0) +
		Math.max(0, count - 1) * (Number.parseFloat(style.getPropertyValue("--yttweak-button-gap")) || 0) +
		getOuterWidth(strip.querySelector(".yttweak-pitch-toggle"))
	);
}

function getStripWidth(strip: Element | null, mode: PlayerButtonCollapseMode) {
	if (!strip) return 0;
	const style = getComputedStyle(strip);
	if (style.display === "none") return 0;
	return (
		(Number.parseFloat(style.marginLeft) || 0) + (Number.parseFloat(style.marginRight) || 0) + getButtonTrackWidth(strip, mode, style)
	);
}

export function shouldCollapsePlayerControls(mode: PlayerButtonCollapseMode) {
	if (videoPlayer.buttonBar) {
		const bar = videoPlayer.buttonBar;
		return bar.classList.contains("mobile") && (mode === "always" || (mode === "auto" && bar.classList.contains("shorts")));
	}
	if (mode === "always") return true;
	if (mode === "never") return false;

	const controls = videoPlayer.controls;
	const leftControls = controls?.querySelector(".ytp-left-controls");
	const rightControls = controls?.querySelector(".ytp-right-controls");
	if (!controls || !leftControls || !rightControls) return false;

	const speedButtons = controls.querySelector(".yttweak-speed-buttons");
	const functionButtons = leftControls.querySelector(".yttweak-player-function-buttons");
	const leftControlsWidth = Array.from(leftControls.children).reduce(
		(width, element) =>
			width +
			(element === functionButtons
				? getStripWidth(element, config.get("player.ui.functionButtons.collapseButtons"))
				: Math.max(getOuterWidth(element), element.matches(".ytp-volume-area") ? 120 : 0)),
		0,
	);
	const requiredWidth =
		leftControlsWidth +
		getStripWidth(speedButtons, config.get("player.ui.collapseSpeedButtons")) +
		(config.get("other.playerNetworkSpeed.mode") === "off" ? 0 : config.get("other.playerNetworkSpeed.trackPageTraffic") ? 170 : 105) +
		getOuterWidth(rightControls);
	return requiredWidth >= controls.getBoundingClientRect().width;
}
