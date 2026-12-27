import type { videoPlayer } from "../shared/player";
import { readPlaybackValue, savePlaybackValue } from "../shared/playbackMemory";
import { site } from "../shared/site";
import config from "../config";

type Player = NonNullable<typeof videoPlayer.player>;
export const mobileVolumeKey = "YTTweak-Mobile-volume";

export function getPlayerVolume(player: Player, video: HTMLVideoElement) {
	return Math.round(player.getVolume?.() ?? video.volume * 100);
}

export function setMuted(player: Player, video: HTMLVideoElement, muted: boolean) {
	if (muted && player.mute) player.mute();
	else if (!muted && player.unMute) player.unMute();
	else video.muted = muted;
}

export function setPlayerVolume(player: Player, video: HTMLVideoElement, target: number, userAction = true) {
	const percent = Math.round(Math.min(Math.max(target, 0), 100));
	if (player.setVolume) player.setVolume(percent);
	else video.volume = percent / 100;
	if (userAction && percent && (video.muted || player.isMuted?.())) setMuted(player, video, false);
	return percent;
}

export function bindVolumeMemory(player: Player, video: HTMLVideoElement, signal: AbortSignal) {
	const setting = site.music ? "music.saveVolume" : "mobile.saveVolume";
	const key = site.music ? "YTTweak-Music-volume" : mobileVolumeKey;
	const saved = readPlaybackValue(key, config.get(setting));
	if (saved >= 0 && saved <= 100 && getPlayerVolume(player, video) !== saved) setPlayerVolume(player, video, saved, false);
	video.addEventListener(
		"volumechange",
		() => {
			if (!config.get(setting) || video.muted || player.isMuted?.() || player.classList?.contains("ad-showing")) return;
			const value = getPlayerVolume(player, video);
			if (Number.isFinite(value)) savePlaybackValue(key, value);
		},
		{ signal },
	);
}
