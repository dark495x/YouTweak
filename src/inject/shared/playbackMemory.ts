// Player preferences stay on the site where the user adjusted them.
export function savePlaybackValue(key: string, value?: number) {
	try {
		if (value === undefined) localStorage.removeItem(key);
		else localStorage.setItem(key, String(value));
	} catch {
		// Playback must also work when site storage is blocked.
	}
}

export function readPlaybackValue(key: string, enabled: boolean) {
	if (!enabled) {
		savePlaybackValue(key);
		return NaN;
	}
	try {
		const stored = localStorage.getItem(key);
		return stored?.trim() ? Number(stored) : NaN;
	} catch {
		return NaN;
	}
}
