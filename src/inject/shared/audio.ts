import { createLogger } from "../../logger";
import { stepVolumeMultiplier, volumeMultipliers } from "../../util/volumeBooster";
import config from "../config";

export type BoosterAction = 1 | -1 | "toggle" | "reset";

export function getConfiguredMultiplier() {
	const value = config.get("player.settings.volumeBoosterMultiplier");
	if (!volumeMultipliers.includes(value)) return 2;
	return value < 1 && !config.get("player.settings.allowVolumeReduction") ? 1.25 : value;
}

export function nextVolumeMultiplier(current: number, action: BoosterAction, remembered?: number) {
	if (action === "reset") return getConfiguredMultiplier();
	if (action === "toggle") return current === 1 ? (remembered ?? getConfiguredMultiplier()) : 1;
	return stepVolumeMultiplier(current, action, config.get("player.settings.allowVolumeReduction"));
}

const logger = createLogger("player-audio");
export type AudioChain = {
	context: AudioContext;
	source: MediaElementAudioSourceNode;
	gain: GainNode;
	video: HTMLVideoElement;
};

const audioChains = new WeakMap<HTMLVideoElement, AudioChain>();

let activeAudioChain: AudioChain | null = null;
let context: AudioContext | undefined;

async function resumeActiveContext() {
	if (context?.state !== "suspended") {
		return;
	}

	try {
		await context.resume();
	} catch (error) {
		logger.warn("Failed to resume volume booster audio context:", error);
	}
}

function syncResumeListeners() {
	for (const event of ["pointerdown", "keydown", "touchstart"]) {
		if (context?.state === "suspended") window.addEventListener(event, resumeActiveContext, true);
		else window.removeEventListener(event, resumeActiveContext, true);
	}
}

export function releaseAudioChain() {
	if (!activeAudioChain) return;
	// A detached video can be reinserted. Its source cannot be recreated, even after closing the context.
	try {
		activeAudioChain.gain.gain.setValueAtTime(1, activeAudioChain.context.currentTime);
	} catch (error) {
		logger.warn("Failed to reset volume booster gain:", error);
	}
	activeAudioChain = null;
}

// Analysers can tap a source without claiming or resetting the booster's active gain.
export function getAudioChain(video: HTMLVideoElement) {
	const cachedChain = audioChains.get(video);
	if (cachedChain) return cachedChain;

	try {
		if (!context) {
			const AudioContextClass =
				window.AudioContext || (window as typeof window & { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
			if (!AudioContextClass) return null;
			context = new AudioContextClass();
			context.onstatechange = syncResumeListeners;
			syncResumeListeners();
		}
		const source = context.createMediaElementSource(video);
		const gain = context.createGain();

		source.connect(gain);
		gain.connect(context.destination);

		const chain: AudioChain = {
			context,
			source,
			gain,
			video,
		};

		audioChains.set(video, chain);
		return chain;
	} catch (error) {
		logger.error("Failed to initialize the volume booster audio chain:", error);
		return null;
	}
}

export async function ensureAudioChain(video: HTMLVideoElement | null) {
	if (!video) return null;
	if (activeAudioChain?.video !== video) releaseAudioChain();
	const chain = getAudioChain(video);
	if (chain) {
		activeAudioChain = chain;
		await resumeActiveContext();
	}
	return chain;
}
