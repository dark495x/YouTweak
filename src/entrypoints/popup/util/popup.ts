import { computed, ref } from "vue";
import { canAdjustVolume } from "@/util/canAdjustVolume";
import appleLogo from "@/assets/img/logo_apple.svg";
import logo from "@/assets/img/logo.svg";
import { i18n } from "./i18n";

export const shortsLogo =
	"M14.5 1.8a4.2 4.2 0 0 1 4 7.4L16.8 10a4.2 4.2 0 0 1 .5 7.7l-8 4.5a4.2 4.2 0 0 1-4-7.4L7 14a4.2 4.2 0 0 1-.5-7.7Z";

export const branding = {
	...__APP_BRANDING__,
	logo: __APP_BRANDING__.isSafari ? appleLogo : logo,
	siteName: __APP_BRANDING__.isSafari ? "WhoTube" : "YouTube",
};

export function websiteUrl(page?: "functions" | "changelog" | "privacy") {
	const domain = branding.isSafari ? "https://pineapple.youtweak.org" : "https://youtweak.org";
	const language = i18n.global.locale.split("-")[0];
	const file = language === "zh" || language === "ja" ? `${language}.html` : "";
	return `${domain}/${page ? page + "/" : ""}${file}`;
}

export const params = new URLSearchParams(location.search);
export const sourceRevision = ref(0);
export const mobileSite = ref(false);
export const showAllSettings = ref(false);
export const mobileSettings = computed(() => mobileSite.value && !showAllSettings.value);
export const volumeAvailable = ref<boolean>();
void Promise.resolve(canAdjustVolume()).then((available) => (volumeAvailable.value = available));

// Unapplied edits live only for this settings window and never cross YouTube origins.
export const experimentEdits = new Map<string, Record<string, boolean | null>>();

export { watchVideoId } from "@/util/watchVideoId";

export async function getActiveTab() {
	const sourceWindow = params.get("sourceWindow");
	const [tab] = await browser.tabs.query({
		active: true,
		...(sourceWindow ? { windowId: Number(sourceWindow) } : { currentWindow: true }),
	});
	return tab;
}
