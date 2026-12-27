import config from "../config";
import { i18n } from "../i18n";
import { videoPlayer } from "../shared/player";
import { savePlaybackValue } from "../shared/playbackMemory";
import type { Plugin } from "../types";
import { canAdjustVolume } from "../../util/canAdjustVolume";
import { bindVolumeMemory, mobileVolumeKey, setPlayerVolume, setMuted, getPlayerVolume } from "../util/playerVolume";
import { closeMobilePanel, toggleMobilePanel } from "../util/mobilePanels";
import { createFunctionButton, updateFunctionButtons, yttBtnBox } from "./player-function-buttons";

let controls: AbortController | undefined;

function disable() {
	controls?.abort();
	controls = undefined;
}

async function enable() {
	const { player, videoStream: video, buttonBar: bar } = videoPlayer;
	if (controls || !bar || !player || !video || !yttBtnBox || !config.get("mobile.volume")) return;
	controls = new AbortController();
	const { signal } = controls;
	const supported = await canAdjustVolume(video);
	if (signal.aborted) return;
	if (!supported) return disable();
	const button = createFunctionButton("mobile-volume", i18n.volume);
	button.setAttribute("aria-expanded", "false");
	const panel = document.createElement("div");
	panel.id = "yttweak-volume-slider";
	panel.hidden = true;
	panel.dir = "ltr";
	button.setAttribute("aria-controls", panel.id);
	const mute = document.createElement("button");
	mute.type = "button";
	mute.setAttribute("aria-label", i18n.mute);
	const level = document.createElement("input");
	level.type = "range";
	level.setAttribute("aria-label", i18n.volume);
	const percent = document.createElement("output");
	panel.append(mute, level, percent);
	bindVolumeMemory(player, video, signal);
	let previousLevel = 100;
	const sync = () => {
		const value = getPlayerVolume(player, video);
		if (value) previousLevel = value;
		level.value = String(value);
		percent.textContent = value + "%";
		const silent = !value || video.muted;
		mute.setAttribute("aria-pressed", String(silent));
		button.classList.toggle("muted", silent);
		button.setAttribute("aria-label", i18n.volume + " " + (silent ? i18n.mute : value + "%"));
	};
	button.onclick = () => toggleMobilePanel("volume", button, panel);
	level.oninput = () => {
		setPlayerVolume(player, video, level.valueAsNumber);
		sync();
	};
	mute.onclick = () => {
		if (!getPlayerVolume(player, video)) setPlayerVolume(player, video, previousLevel);
		else setMuted(player, video, !(player.isMuted?.() ?? video.muted));
		sync();
	};
	video.addEventListener("volumechange", sync, { signal });
	sync();
	yttBtnBox.append(button);
	bar.append(panel);
	updateFunctionButtons();
	signal.addEventListener(
		"abort",
		() => {
			closeMobilePanel("volume");
			button.remove();
			panel.remove();
			updateFunctionButtons();
		},
		{ once: true },
	);
}

export default {
	"mobile.volume": {
		initPlayer(signal) {
			signal.addEventListener("abort", disable, { once: true });
			return enable();
		},
		enable,
		disable,
		configUpdate(previous, next) {
			if (previous["mobile.saveVolume"] && !next["mobile.saveVolume"]) savePlaybackValue(mobileVolumeKey);
			return false;
		},
	},
} satisfies Record<string, Plugin>;
