import { site } from "../shared/site";
import config from "../config";
import type { Plugin } from "../types";

const enabledKey = site.music ? "other.customCss.music" : "other.customCss.enable";
const CUSTOM_CSS_STYLE_ID = "yttweak-custom-css";

function getCustomCssStyle() {
	let style = document.getElementById(CUSTOM_CSS_STYLE_ID) as HTMLStyleElement | null;
	if (!style) {
		style = document.createElement("style");
		style.id = CUSTOM_CSS_STYLE_ID;
		(document.head || document.documentElement).appendChild(style);
	}

	return style;
}

function removeCustomCssStyle() {
	document.getElementById(CUSTOM_CSS_STYLE_ID)?.remove();
}

// Only function and speed presets used to be spans. Keep the original specificity.
const toolbar = /^(?:#yttweak-button-bar|\.yttweak-(?:player-function-buttons|speed-buttons|speed-button-track))$/;
const legacyButton = ":is(span,button:where(.yttweak-player-function-buttons > button:not(.yttweak-mobile-volume),.yttweak-speed-button))";

// Split CSSOM selectors only at top-level combinators and commas. Keep each
// separator intact so attributes, pseudo-class arguments and spacing survive.
function* selectorParts(selector: string) {
	let depth = 0;
	let start = 0;
	for (const { 0: token, index } of selector.matchAll(/"[^"]*"|'[^']*'|[()[\]]|\s*[,>+~]\s*|\s+/g)) {
		if (token === "(" || token === "[") depth++;
		else if (token === ")" || token === "]") depth--;
		else if (!depth) {
			yield { text: selector.slice(start, index), separator: token, endsSelector: token.includes(",") };
			start = index + token.length;
		}
	}
	yield { text: selector.slice(start), separator: "", endsSelector: true };
}

export function adaptButtonSelector(selector: string, nested = false) {
	if (!selector.includes("span") || selector.includes("\\")) return selector;
	let scoped = nested;
	let result = "";
	for (const { text, separator, endsSelector } of selectorParts(selector)) {
		const button =
			(scoped && /^span(?:$|[.#:\[])/.test(text)) ||
			/^span(?:\[speed[=\]]|\.yttweak-(?:speed-button\b|function-button-|volume-booster\b|widget-button\b))/.test(text);
		result += (button ? legacyButton + text.slice(4) : text) + separator;

		// Siblings share a toolbar. Children of a button are ordinary content.
		if (endsSelector) scoped = nested;
		else if (/[+~]/.test(separator)) scoped ||= button;
		else scoped = toolbar.test(text) || (nested && (text === "&" || !text));
	}
	return result;
}

function adaptLegacySelectors(rules: CSSRuleList, nested = false) {
	for (const rule of rules) {
		let inToolbar = nested;
		if (rule instanceof CSSStyleRule) {
			const selector = rule.selectorText;
			// A nested selector applies to every parent, including unrelated ones in a mixed list.
			if (rule.cssRules?.length) {
				inToolbar =
					!selector.includes("\\") &&
					Array.from(selectorParts(selector)).every(({ text, endsSelector }) => !endsSelector || toolbar.test(text));
			}
			const next = adaptButtonSelector(selector, nested);
			if (next !== selector) rule.selectorText = next;
		}
		if ("cssRules" in rule && rule.cssRules instanceof CSSRuleList) adaptLegacySelectors(rule.cssRules, inToolbar);
	}
}

function applyCustomCss() {
	const css = config.get("other.customCss.value", "");
	if (!config.get(enabledKey) || !css.trim()) {
		removeCustomCssStyle();
		return;
	}

	const style = getCustomCssStyle();
	style.textContent = css;
	if (!site.music && css.includes("span") && style.sheet) adaptLegacySelectors(style.sheet.cssRules);
}

export default {
	[enabledKey]: {
		enable: applyCustomCss,
		disable() {
			removeCustomCssStyle();
		},
		configUpdate(oldConfig, newConfig) {
			return oldConfig["other.customCss.value"] !== newConfig["other.customCss.value"];
		},
	},
} as Record<string, Plugin>;
