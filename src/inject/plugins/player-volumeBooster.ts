import { i18n } from "../i18n";
import { volumeMultiplierLabel, volumeMultipliers } from "../../util/volumeBooster";
import config from "../config";
import { activePlayer, videoPlayer } from "../shared/player";
import { readPlaybackValue, savePlaybackValue } from "../shared/playbackMemory";
import { ensureAudioChain, getConfiguredMultiplier, nextVolumeMultiplier, releaseAudioChain, type BoosterAction } from "../shared/audio";
import { createBox, updateFunctionButtonCollapseAnchor, updateFuncBtnStatus, yttBtnBox } from "./player-function-buttons";
import { touchPlayer } from "../util/helper";

import type { Plugin } from "../types";

const BODY_CONTROL_CLASS = "yttweak-player-enable-volume-booster";
const GAIN_KEY = "YTTweak-YouTube-gain";

let boosterButton: HTMLSpanElement | null = null;
let boosterControlVisible = false;
// This tab's live gain. Unity is off, even if the saved preset is below 1×.
let currentMultiplier = 1;
let rememberedMultiplier: number | undefined;

function rememberGain() {
	if (!config.get("player.settings.saveGain") || currentMultiplier === 1) return;
	rememberedMultiplier = currentMultiplier;
	savePlaybackValue(GAIN_KEY, currentMultiplier);
}

export function getBoosterState() {
	const enabled = currentMultiplier !== 1;
	return {
		enabled,
		label: volumeMultiplierLabel(
			enabled,
			enabled ? currentMultiplier : (rememberedMultiplier ?? getConfiguredMultiplier()),
			config.get("player.settings.allowVolumeReduction"),
		),
	};
}

function setBoosterControlVisible(visible: boolean) {
	document.body.classList.toggle(BODY_CONTROL_CLASS, visible);

	if (boosterControlVisible === visible) {
		return;
	}

	boosterControlVisible = visible;
	updateFuncBtnStatus(visible);
}

function updateButtonState() {
	if (!boosterButton) {
		return;
	}

	const { enabled: isEnabled, label: multiplier } = getBoosterState();

	boosterButton.classList.toggle("yttweak-volume-booster-active", isEnabled);
	boosterButton.setAttribute("text", `${multiplier}x`);
	boosterButton.setAttribute("aria-pressed", String(isEnabled));
	boosterButton.title = `${i18n.music_gain} · ${isEnabled ? i18n.enabled : i18n.off} (${multiplier}×)

🖱 ${i18n.booster_wheel}
↑ +0.25× · ↓ −0.25×`;
}

export async function syncBoosterState() {
	updateButtonState();

	if (currentMultiplier === 1) {
		releaseAudioChain();
		return;
	}

	const chain = await ensureAudioChain(activePlayer.videoStream);
	if (!chain || chain.video !== activePlayer.videoStream || currentMultiplier === 1) {
		return;
	}

	chain.gain.gain.setValueAtTime(currentMultiplier, chain.context.currentTime);
}

export function adjustVolumeBooster(action: BoosterAction) {
	const next = nextVolumeMultiplier(currentMultiplier, action, rememberedMultiplier);
	if (action === "toggle") {
		const enabled = next !== 1;
		if (config.get("player.settings.volumeBooster") !== enabled) config.set("player.settings.volumeBooster", enabled);
	}
	if (next !== currentMultiplier) {
		currentMultiplier = next;
		rememberGain();
		void syncBoosterState();
	}
	return currentMultiplier;
}

function mountBoosterButton() {
	createBox();

	if (!yttBtnBox) {
		return;
	}

	if (!boosterButton) {
		boosterButton = document.createElement("span");
		boosterButton.className = "yttweak-function-button-volume-booster";
		boosterButton.setAttribute("role", "button");
		boosterButton.setAttribute("aria-label", i18n.toggle_booster);
		boosterButton.onclick = (event) => {
			event.preventDefault();
			event.stopPropagation();
			touchPlayer();

			adjustVolumeBooster("toggle");
		};
		boosterButton.onwheel = (event) => {
			event.preventDefault();
			event.stopPropagation();
			touchPlayer();
			if (!event.deltaY) {
				return;
			}
			adjustVolumeBooster(event.deltaY < 0 ? 1 : -1);
		};
	}

	if (boosterButton.parentElement !== yttBtnBox) {
		yttBtnBox.appendChild(boosterButton);
	}

	updateFunctionButtonCollapseAnchor();
	updateButtonState();
}

function initPlayer(signal: AbortSignal) {
	mountBoosterButton();
	videoPlayer.videoStream?.addEventListener("play", syncBoosterState, { signal });
	videoPlayer.videoStream?.addEventListener("loadedmetadata", syncBoosterState, { signal });
	videoPlayer.videoStream?.addEventListener("ended", syncBoosterState, { signal });
	void syncBoosterState();
}

export default {
	"player.ui.enableVolumeBooster": {
		initPlayer,
		enable() {
			setBoosterControlVisible(true);
			mountBoosterButton();
		},
		disable() {
			setBoosterControlVisible(false);
		},
		videoSrcChange() {
			setBoosterControlVisible(config.get("player.ui.enableVolumeBooster"));
			mountBoosterButton();
			void syncBoosterState();
		},
	},
	"player.settings.volumeBooster": {
		setup() {
			const saved = readPlaybackValue(GAIN_KEY, config.get("player.settings.saveGain"));
			rememberedMultiplier =
				volumeMultipliers.includes(saved) && (saved > 1 || config.get("player.settings.allowVolumeReduction")) ? saved : undefined;
			if (Number.isFinite(saved) && !rememberedMultiplier) savePlaybackValue(GAIN_KEY);
		},
		enable() {
			currentMultiplier = rememberedMultiplier ?? getConfiguredMultiplier();
			rememberGain();
			void syncBoosterState();
		},
		disable() {
			currentMultiplier = 1;
			void syncBoosterState();
		},
		configUpdate(oldConfig, newConfig) {
			const memoryChanged = oldConfig["player.settings.saveGain"] !== newConfig["player.settings.saveGain"];
			const allowReduction = newConfig["player.settings.allowVolumeReduction"];
			const presetChanged =
				oldConfig["player.settings.volumeBoosterMultiplier"] !== newConfig["player.settings.volumeBoosterMultiplier"];
			if (!memoryChanged && !presetChanged && oldConfig["player.settings.allowVolumeReduction"] === allowReduction) return false;
			if (
				(memoryChanged && !newConfig["player.settings.saveGain"]) ||
				(!allowReduction && rememberedMultiplier !== undefined && rememberedMultiplier < 1)
			) {
				rememberedMultiplier = undefined;
				savePlaybackValue(GAIN_KEY);
			}
			if (oldConfig["player.settings.volumeBooster"] !== newConfig["player.settings.volumeBooster"]) return false;
			if (currentMultiplier < 1 && !allowReduction) currentMultiplier = 1;
			else if (presetChanged && currentMultiplier !== 1 && !newConfig["player.settings.saveGain"])
				currentMultiplier = getConfiguredMultiplier();
			if (memoryChanged) rememberGain();
			void syncBoosterState();
			return false;
		},
	},
} as Record<string, Plugin>;
