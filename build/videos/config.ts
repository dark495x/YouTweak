import { resolve } from "node:path";
import type { Config } from "../../src/defaultConfig.ts";

export const locales = ["zh-CN", "en-US", "ja-JP"] as const;
export type Locale = (typeof locales)[number];
type Caption = Record<Locale, string>;
type Setting<T> = { [K in keyof Config]: Config[K] extends T ? K : never }[keyof Config];
export type Rect = [number, number, number, number];

export const assets = resolve("video-assets");
export const output = resolve(".output/videos");
export const style = {
	width: 1920,
	height: 1080,
	border: 30,
	radius: 28,
	color: "#4688B9",
	popup: 0.75,
	dim: 0.55,
};
export const web = { width: 1600, height: 900, fps: 60, crf: 23 };
export const master = { width: 1920, height: 1080, fps: 60 };

export type Scene = {
	id: string;
	duration: number;
	highlightAfter?: boolean;
	recording?: {
		before: number;
		after: number;
		slowdown: number;
		startScrolled?: boolean;
		paused?: boolean;
		run: (timeline: import("./record.ts").Timeline, phase: "before" | "after") => Promise<void>;
	};
	action?: {
		kind: "rotate" | "mirror" | "screenshot" | "speed" | "pitch";
		hint: Caption;
	};
	page: {
		watch?: string;
		time?: number;
		reload?: boolean;
		scroll?: number;
		controls?: boolean;
		search?: string;
		topic?: string;
		excludeTitles?: string[];
		scrollTo?: string;
		settings?: Partial<Config>;
	};
	popup: {
		steps?: { selector: string; value?: string | Record<Locale, string>; ready: string; index?: number; text?: string }[];
		section?: number;
		open?: { button: string; result: string };
		tab: string;
		panel: string;
		label: string;
		setting?: Setting<boolean>;
		hint: Caption;
	};
	slider?: { setting: Setting<number>; values: [number, number, number]; preview: string; hint: Caption };
} & (
	| { backdrop?: never; before: Focus; after: Focus; applied?: Partial<Config> }
	| { backdrop: string; applied?: never; before?: never; after?: never; slider?: never }
);
export type Focus =
	| { kind: "count"; columns: number }
	| { kind: "box"; selector: string; position?: "first" | "all" | "union"; absent?: string; japanese?: boolean };
export type Shot = { samples?: number[]; name: string; marks: Rect[]; kind: Focus["kind"]; clip?: "mp4" | "webm" };
export type Footage = { id: string; width: number; height: number; shots: Shot[] };
export type Popup = {
	walkthrough?: Rect[];
	width: number;
	height: number;
	lang: Locale;
	path: string[];
	hint: string;
	dragHint?: string;
	tab: Rect;
	panel: Rect;
	pc?: Rect;
	toggle: Rect;
	platform?: Rect;
	detail?: Rect;
	scroll?: { area: Rect; offsets: number[] };
	exportSteps?: Rect[];
	styleSteps?: { at: number; end: number; bounds: Rect; from: number; to: number; frames: number }[];
	preference?: Rect;
	row: Rect;
	preview: Rect[][];
	range?: Rect;
	num?: Rect;
	sliderRow?: Rect;
	minimum?: number;
	maximum?: number;
};
export type Video = { scene: Scene; style: typeof style; footage: Footage; box: Popup };

export function states(scene: Scene) {
	if (scene.backdrop !== undefined) return [];
	const { slider, popup } = scene;
	const initial: Partial<Config> = {
		"index.videoPerRow.enable": false,
		"shorts-blocker.enable.index": false,
		"translate.enable.videoListTitle": false,
		"comment.targetLanguage": "ja",
		...(scene.recording && {
			"player.settings.saveSpeed": false,
			"player.settings.saveSpeedByChannel": false,
			"player.settings.subtitleTranslation": false,
		}),
		...(scene.page.watch && {
			"player.ui.functionButtons.enableRotateButton": false,
			"player.ui.functionButtons.enableMirrorButton": false,
			"player.ui.functionButtons.enableScreenshotButton": false,
			"player.ui.functionButtons.subtitlePanel": false,
			"player.ui.functionButtons.club": false,
			"player.ui.functionButtons.metronome": false,
			"player.ui.inPageFullscreen": false,
			"player.ui.enableVolumeBooster": false,
			"player.ui.enableSpeedButtons": false,
			"player.ui.buttonsBelowPlayer": false,
			"player.ui.progress.enableTag": false,
			"player.ui.progress.enable": false,
			"player.miniPlayer.enable": false,
			"translate.enable.videoTitle": false,
			"translate.enable.videoDescription": false,
			"translate.enable.videoSummary": false,
			"comment.autoTranslate": false,
			"other.playerNetworkSpeed.mode": "off" as const,
			"rollback.titleFont": false,
			"rollback.description": false,
			"rollback.compactList": false,
		}),
		...((scene.action?.kind === "speed" || scene.action?.kind === "pitch") && {
			"player.ui.speedButtons": [0.5, 1, 1.5, 2] as Config["player.ui.speedButtons"],
			"player.settings.saveSpeed": false,
			"player.settings.saveSpeedByChannel": false,
			"player.settings.autoPitchForMusic": false,
		}),
		...scene.page.settings,
		...(popup.setting && { [popup.setting]: false }),
		...(slider && { [slider.setting]: slider.values[0] }),
	};
	return [
		{ name: "before", settings: initial, focus: scene.before },
		...(slider?.values ?? [null]).map((n, i, seq) => ({
			name: i === seq.length - 1 ? "after" : "step-" + i,
			settings: {
				...initial,
				...(popup.setting && { [popup.setting]: true }),
				...scene.applied,
				...(slider && { [slider.setting]: n }),
			} as Partial<Config>,
			focus: scene.after.kind === "count" && n !== null ? { kind: "count" as const, columns: n } : scene.after,
		})),
	];
}
