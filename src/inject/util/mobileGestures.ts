import config from "../config";
import { videoPlayer } from "../shared/player";
import { toggleInPageFullscreen } from "../plugins/player-inPageFullscreen";
import { dragDirection, hasHorizontalScroll, type PlayerDrag } from "./playerControlCollapse";

export function bindFullscreenPull(bar: HTMLDivElement, signal: AbortSignal) {
	const grip = document.createElement("div");
	grip.className = "yttweak-fullscreen-grip";
	bar.append(grip);

	let pull:
		(PlayerDrag & { id: number | null; height: number; watch: Element; container: HTMLElement; preview?: Animation[] }) | undefined;
	function clearPreview() {
		if (!pull) return;
		pull.watch.classList.remove("yttweak-pulling");
		for (const animation of pull.preview ?? []) animation.cancel();
		pull = undefined;
	}
	function cancel() {
		if (!pull || pull.id === null) return;
		// Reversing from zero would restart the animation at the bottom of the screen.
		if (!pull.preview?.[0].currentTime) return clearPreview();
		pull.id = null;
		const returning = pull;
		pull.preview[0].onfinish = () => {
			if (pull === returning) clearPreview();
		};
		for (const animation of pull.preview) animation.reverse();
	}
	const options = { signal, capture: true };
	bar.addEventListener(
		"pointerdown",
		(event) => {
			clearPreview();
			if (!event.isPrimary) return;
			if (event.button !== 0 || !grip.offsetHeight || window.scrollY > 0 || document.fullscreenElement) return;
			// YouTube already owns normal touch pulls, but ignores muted autoplay and mouse drags.
			if (event.pointerType === "touch") {
				if (
					!videoPlayer.player?.isMutedByMutedAutoplay?.() ||
					(event.target instanceof Element && event.target.closest("#yttweak-volume-slider"))
				)
					return;
			} else if (event.target !== grip) return;

			const watch = bar.closest("ytm-watch");
			const container = document.getElementById("player-container-id");
			if (!watch || !container) return;
			pull = { id: event.pointerId, x: event.clientX, y: event.clientY, height: window.innerHeight, watch, container };
			if (event.target === grip) grip.setPointerCapture(event.pointerId);
		},
		options,
	);
	bar.addEventListener(
		"pointermove",
		(event) => {
			if (!pull || event.pointerId !== pull.id) return;
			const dy = event.clientY - pull.y;
			if (!pull.preview) {
				const direction = dragDirection(pull, event);
				if (!direction) return;
				if (dy <= 0 || direction !== "vertical") return cancel();
				// Seek by one millisecond per pixel. The video travels half as far as the content.
				const { height } = pull;
				const timing = { duration: height, fill: "both" } as const;
				pull.watch.classList.add("yttweak-pulling");
				pull.preview = [
					pull.watch.animate({ translate: ["0 0", `0 ${height}px`] }, timing),
					pull.container.animate({ translate: ["0 0", `0 ${height / 2}px`] }, timing),
				];
				for (const animation of pull.preview) animation.pause();
			}
			for (const animation of pull.preview) animation.currentTime = Math.min(pull.height, Math.max(0, dy));
		},
		options,
	);
	// YouTube's pull-down handler also cancels horizontal panning on the watch page.
	let scrollStart: PlayerDrag | undefined;
	let speedRow: Element | null;
	function touchMove(event: TouchEvent) {
		if (event.touches.length !== 1) return cancel();
		if (scrollStart) {
			if (dragDirection(scrollStart, event.touches[0]) !== "vertical") return event.stopPropagation();
			scrollStart = undefined;
		}
		if (event.cancelable && (pull?.preview || speedRow?.classList.contains("yttweak-speed-slider-active"))) event.preventDefault();
	}
	function endTouch() {
		bar.removeEventListener("touchmove", touchMove);
		speedRow = null;
		scrollStart = undefined;
	}
	bar.addEventListener(
		"touchstart",
		(event) => {
			if (event.touches.length !== 1) return endTouch();
			// Only the muted-autoplay fallback owns this gesture. Otherwise YouTube
			// can request fullscreen again on touchend and immediately exit it.
			if (pull) event.stopPropagation();
			const { clientX, clientY } = event.touches[0];
			scrollStart = hasHorizontalScroll(event.target) ? { x: clientX, y: clientY } : undefined;
			speedRow = event.target instanceof Element ? event.target.closest(".yttweak-speed-buttons") : null;
			if (scrollStart || pull || speedRow) bar.addEventListener("touchmove", touchMove, { signal, passive: !pull && !speedRow });
		},
		{ signal, passive: true },
	);
	bar.addEventListener("touchend", endTouch, { signal });
	bar.addEventListener("touchcancel", endTouch, { signal });
	bar.addEventListener(
		"pointerup",
		async (event) => {
			if (!pull || event.pointerId !== pull.id) return;
			if (
				!pull.preview ||
				event.clientY - pull.y < Math.min(128, pull.height * 0.16) ||
				!grip.offsetHeight ||
				document.fullscreenElement
			)
				return cancel();
			const active = pull;
			pull.id = null;
			try {
				await active.container.requestFullscreen();
			} catch {
				if (pull === active && grip.offsetHeight && config.get("player.ui.inPageFullscreen")) toggleInPageFullscreen();
			} finally {
				if (pull === active) clearPreview();
			}
		},
		options,
	);
	bar.addEventListener("pointercancel", cancel, options);
	bar.addEventListener("lostpointercapture", cancel, options);
	signal.addEventListener("abort", clearPreview, { once: true });
}
