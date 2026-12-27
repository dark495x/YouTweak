let fallback: Promise<boolean> | undefined;

export function canAdjustVolume(video?: HTMLVideoElement) {
	try {
		if (globalThis.CSS?.supports?.("selector(:volume-locked)"))
			return !(video ?? document.createElement("video")).matches(":volume-locked");
	} catch {
		// A failed native capability check must not lock the next player out.
		return false;
	}
	return (fallback ??= probeVolume());
}

export async function probeVolume() {
	// Older WebKit can accept a write and then revert it on the next media task.
	// Probe a detached element so a capability check never changes audible playback.
	try {
		const probe = document.createElement("video");
		const level = probe.volume === 0.5 ? 0.25 : 0.5;
		probe.volume = level;
		await new Promise((resolve) => setTimeout(resolve, 100));
		return probe.volume === level;
	} catch {
		return false;
	}
}
