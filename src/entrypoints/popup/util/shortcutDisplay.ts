import { supportsMobileShortcut } from "@/inject/shared/site";
import { mobileSettings, volumeAvailable } from "./popup";
import { SHORTCUT_QUALITY_OPTIONS, type KeyboardShortcutItem, type ShortcutParamSpec } from "@/util/shortcuts";

export function showShortcut(action: KeyboardShortcutItem["action"]) {
	if (!mobileSettings.value) return true;
	if (action === "view.togglePip") return !!document.pictureInPictureEnabled;
	if (action === "audio.volumeUp" || action === "audio.volumeDown" || action === "audio.setVolume") return !!volumeAvailable.value;
	return supportsMobileShortcut(action);
}

export type ShortcutDraft = Omit<KeyboardShortcutItem, "id" | "enabled">;

export const shortcutUnits: Record<ShortcutParamSpec["kind"], string> = {
	speed: "×",
	speedStep: "×",
	seconds: "s",
	volume: "%",
	quality: "",
};

export const shortcutQualities = SHORTCUT_QUALITY_OPTIONS.map(({ value, label }) => ({
	value,
	label: label.replace(/\s*\(.*?\)/, ""),
}));
