export const site = {
	get mobile() {
		return globalThis.location?.hostname === "m.youtube.com";
	},
	get music() {
		return globalThis.location?.hostname === "music.youtube.com";
	},
	get desktop() {
		return globalThis.location?.hostname === "www.youtube.com";
	},
};
