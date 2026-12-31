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
	page: { search?: string; topic?: string; excludeTitles?: string[]; scrollTo?: string; settings?: Partial<Config> };
	popup: { tab: string; panel: string; label: string; setting: Setting<boolean>; hint: Caption };
	slider?: { setting: Setting<number>; values: [number, number, number]; preview: string; hint: Caption };
	// Anchor counts and highlights to measured DOM bounds.
	before: Focus;
	after: Focus;
};
export type Focus =
	{ kind: "count"; columns: number } | { kind: "box"; selector: string; position?: "first" | "all"; absent?: string; japanese?: boolean };
export type Shot = { name: string; marks: Rect[]; kind: Focus["kind"]; clip?: "mp4" | "webm" };
export type Footage = { id: string; width: number; height: number; shots: Shot[] };
export type Popup = {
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
	const { slider, popup } = scene;
	const initial: Partial<Config> = {
		"index.videoPerRow.enable": false,
		"shorts-blocker.enable.index": false,
		"translate.enable.videoListTitle": false,
		"comment.targetLanguage": "ja",
		...scene.page.settings,
		[popup.setting]: false,
		...(slider && { [slider.setting]: slider.values[0] }),
	};
	return [
		{ name: "before", settings: initial, focus: scene.before },
		...(slider?.values ?? [null]).map((n, i, seq) => ({
			name: i === seq.length - 1 ? "after" : "step-" + i,
			settings: { ...initial, [popup.setting]: true, ...(slider && { [slider.setting]: n }) } as Partial<Config>,
			focus: scene.after.kind === "count" && n !== null ? { kind: "count" as const, columns: n } : scene.after,
		})),
	];
}
