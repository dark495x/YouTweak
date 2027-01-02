import type { ShortcutAction } from "../../util/shortcuts";
import type { Config } from "../../defaultConfig";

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

// These group plugins dispatch settings for several keys.
type PluginName = keyof Config | "other.playerNetworkSpeed" | "player.ui.hideButton";
const common = [
	"comment.nickname",
	"comment.autoShowMore",
	"comment.autoTranslate",
	"comment.blockedUsers",
	"other.filters.enable",
	"other.filters.items",
	"other.shortcuts.enable",
	"translate.enable.videoTitle",
	"translate.enable.videoListTitle",
] satisfies PluginName[];
const musicPlugins = new Set<string>([...common, "other.customCss.music", "translate.enable.lyrics"] satisfies PluginName[]);
const mobilePlugins = new Set<string>([
	...common,
	"other.antiAD.enable",
	"other.antiAD.enableMerch",
	"other.antiAD.enableSurvey",
	"other.antiAD.enablePlayables",
	"other.antiAD.enableAskYouTube",
	"other.antiAD.hideAppBanner",
	"other.premiumLogo.enable",
	"other.logoCountryCode",
	"yttweak.enableChromeApiStatusChecker",
	"other.customCss.enable",
	"other.forceDesktop",
	"mobile.videoPerRow.enable",
	"other.widgets.club",
	"other.widgets.metronome",
	"other.multiSave",
	"other.autoSkipWarning",
	"other.playerNetworkSpeed",
	"player.ui.buttonsBelowPlayer",
	"player.ui.functionButtons.metronome",
	"player.ui.functionButtons.club",
	"player.ui.functionButtons.subtitlePanel",
	"player.ui.functionButtons.enableRotateButton",
	"player.ui.functionButtons.enableMirrorButton",
	"player.ui.functionButtons.enableScreenshotButton",
	"player.ui.functionButtons.collapseButtons",
	"player.ui.inPageFullscreen",
	"player.settings.lockQuality",
	"mobile.volume",
	"player.settings.nonStop",
	"player.ui.enableSpeedButtons",
	"player.settings.subtitleLanguages",
	"player.settings.subtitleStyle",
	"player.settings.shortsCaptionsBottom",
	"player.settings.saveSubtitleStatusByChannel",
	"player.settings.secondaryLanguages",
	"player.ui.hideButton",
	"player.ui.hideCeElement",
	"player.ui.progress.enable",
	"player.ui.progress.enableTag",
	"shorts-blocker.enable.index",
	"shorts-blocker.enable.watch",
	"shorts-blocker.enable.menu",
	"translate.enable.videoDescription",
	"translate.enable.videoSummary",
] satisfies PluginName[]);

export function supportsPlugin(name: string) {
	if (site.music) return musicPlugins.has(name);
	if (site.mobile) return mobilePlugins.has(name);
	return !name.startsWith("mobile.") && name !== "translate.enable.lyrics";
}

export function supportsShortcut(action: ShortcutAction) {
	if (site.music) return action.startsWith("audio.booster");
	if (!site.mobile) return true;
	return supportsMobileShortcut(action) && (action !== "view.toggleInPageFullscreen" || location.pathname === "/watch");
}

export function supportsMobileShortcut(action: ShortcutAction) {
	return (
		!action.startsWith("audio.booster") &&
		!action.startsWith("view.zoom") &&
		action !== "view.toggleMiniPlayer" &&
		action !== "view.toggleTheater" &&
		action !== "view.toggleControls"
	);
}
