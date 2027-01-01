<template>
	<section
		id="page-installed"
		@pointermove="drift"
		@pointerleave="offset = 0"
		:style="{ '--drift': offset + 'px' }"
		:class="`${installedHint}-user-agent`"
	>
		<div class="bay" aria-hidden="true">
			<div class="light">
				<i
					v-for="n in 12"
					:key="n"
					:style="{ left: ((n * 37) % 90) + '%', top: ((n * 17) % 97) + '%', animationDelay: -n * 0.37 + 's' }"
				></i>
			</div>
			<div class="gulls">
				<svg v-for="n in 3" :key="n" viewBox="0 0 40 20" fill="currentColor">
					<path d="M20 14Q13 2 0 4Q11 6 19 17L21 17Q29 6 40 4Q27 2 20 14" />
				</svg>
			</div>
		</div>
		<div class="rail" aria-hidden="true"></div>
		<div class="installed">
			<div class="letterhead">
				<img :src="branding.logo" alt="" />
				<div class="postage" dir="ltr" :title="APP_INFO.build">
					<div class="stamp"></div>
					<svg viewBox="0 0 140 84" fill="none" stroke="currentColor" stroke-width="1.4" aria-hidden="true">
						<path v-for="n in 4" :key="n" :transform="'translate(0 ' + n * 6 + ')'" d="M1 20q14-6 28 0t28 0t20 0" />
						<circle cx="108" cy="43" r="30" />
						<circle cx="108" cy="43" r="26" stroke-dasharray="1 2" />
						<path d="M80 34h56M80 52h56M99 31l9-8 9 8M98 57h20m-16 4h12" />
					</svg>
					<span>v{{ APP_INFO.version }}</span>
				</div>
			</div>
			<h1>{{ $t("installed.title", { appName: branding.displayName }) }}</h1>
			<p>{{ $t("installed.hint") }}</p>

			<div class="installed-actions">
				<button
					v-for="item in actions"
					:key="item.panel"
					type="button"
					:disabled="opening"
					@click="openSettings(item.tab, item.panel)"
				>
					<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="item.icon" /></svg>
					<span>
						<strong>{{ $t(`installed.${item.tab}.title`, { appName: branding.displayName }) }}</strong>
						<small>{{ $t(`installed.${item.tab}.desc`) }}</small>
					</span>
					<svg class="chevron" viewBox="0 0 24 24" aria-hidden="true"><path d="M3 12h17m-7-7 7 7-7 7" /></svg>
				</button>
			</div>

			<footer>
				<p>{{ $t("installed.developerNote", { appName: branding.displayName }) }}</p>
				<i18n-t keypath="installed.feedback" tag="p" scope="global">
					<template #github>
						<a href="https://github.com/dark495x/YouTweak/issues" target="_blank" rel="noopener noreferrer">GitHub</a>
					</template>
				</i18n-t>
				<p>{{ $t("installed.feedbackLanguage") }}</p>
			</footer>
		</div>

		<div id="arrow" aria-hidden="true">
			<svg
				class="trail"
				viewBox="0 0 155 98"
				fill="none"
				stroke="currentColor"
				stroke-width="3"
				stroke-linecap="round"
				stroke-linejoin="round"
			>
				<path pathLength="1" d="M5 83C46 111 94 76 69 63C43 50 54 103 106 68Q130 51 141 5" />
				<path pathLength="1" d="M116 23L141 5L150 34" />
			</svg>

			<svg
				v-if="installedHint === 'safari' || installedHint === 'safari-ipad'"
				xmlns="http://www.w3.org/2000/svg"
				class="browser-extension-icon-hint"
				viewBox="0 0 80 80"
				aria-hidden="true"
			>
				<path
					d="M57.25 28.27C60.62 28.44 62.91 26.86 66.34 28.89C72.18 32.35 71.59 40.96 66.19 44.46C63.2 46.4 60.06 44.51 57.08 45.25C55.1 49.58 57.96 54.73 53.41 58.17C50.88 60.08 47.2 59.39 44.25 59.39C36.92 59.4 29.58 59.47 22.25 59.46C18.83 59.45 14.78 59.23 13.26 55.51C12.12 52.74 11.63 39.75 14.96 38.72C18.02 37.77 26.75 44.78 26.79 36.76C26.84 27.81 17.78 35.4 14.85 34.39C11.71 33.3 12.25 20.54 13.07 17.78C14.13 14.21 18.63 13.45 21.75 13.42C29.08 13.35 36.42 13.44 43.75 13.44C47.23 13.45 51.05 12.98 53.97 15.28C58.19 18.6 54.91 24.4 57.25 28.27ZM17.58 45.25C16.72 47.67 16.3 52.77 18.87 54.38C21.79 56.22 35.2 54.95 39.25 54.95C42.26 54.95 47.01 55.84 49.79 54.59C55.01 52.24 48.65 42.23 53.39 39.15C56.28 37.26 66.42 45.69 65.95 36.25C65.52 27.75 56.34 35.95 53.55 34.2C48.96 31.33 54.32 20.59 50.02 18.74C45.98 17.01 32.18 18.17 27.25 18.17C24.73 18.17 21.29 17.53 19 18.75C16.29 20.2 16.56 25.93 17.84 28.25C20.34 28.33 22.37 26.86 24.97 27.78C32.06 30.28 33.56 40.15 27.1 44.34C23.99 46.35 20.72 44.39 17.58 45.25Z"
					fill="#898989"
					fill-rule="evenodd"
					stroke="#898989"
					stroke-linejoin="round"
					stroke-width="0.25"
				/>
			</svg>

			<svg
				v-else-if="installedHint === 'chrome'"
				xmlns="http://www.w3.org/2000/svg"
				class="browser-extension-icon-hint"
				preserveAspectRatio="xMidYMid meet"
				focusable="false"
				viewBox="0 -960 960 960"
				aria-hidden="true"
			>
				<path
					d="M216-135.869q-33.287 0-56.709-23.422-23.422-23.422-23.422-56.709v-172.304q37.609-2 63.218-28.424 25.608-26.424 25.608-63.272t-25.608-63.272q-25.609-26.424-63.218-28.424V-744q0-33.287 23.422-56.709 23.422-23.422 56.709-23.422h161.065q2.631-40.956 31.96-69.315 29.329-28.359 70.75-28.359t70.975 28.199q29.554 28.199 32.185 69.475H744q33.287 0 56.709 23.422 23.422 23.422 23.422 56.709v161.065q40.956 2.631 69.315 31.96 28.359 29.329 28.359 70.75t-28.199 70.975q-28.199 29.554-69.475 32.185V-216q0 33.287-23.422 56.709-23.422 23.422-56.709 23.422H216Zm2.87-83.001h522.26v-522.26H218.87v108.652q42.13 22.63 65.597 63.772 23.468 41.141 23.468 88.706 0 49.01-23.468 90.168Q261-348.674 218.87-327.283v108.413ZM480-480Z"
					fill="#898989"
				/>
			</svg>

			<svg
				v-else-if="installedHint === 'firefox'"
				xmlns="http://www.w3.org/2000/svg"
				class="browser-extension-icon-hint"
				viewBox="0 0 20 20"
				aria-hidden="true"
			>
				<path
					d="m15.5 5-2 0 0-1.873c0-1.594-1.183-2.961-2.693-3.112A3.003 3.003 0 0 0 7.5 2.999L7.5 5l-3 0A2.5 2.5 0 0 0 2 7.5l0 2.25c0 .69.56 1.25 1.25 1.25l1.623 0c.833 0 1.544.59 1.62 1.343a1.49 1.49 0 0 1-.379 1.163c-.285.314-.69.494-1.113.494L3.25 14C2.56 14 2 14.56 2 15.25l0 2.25A2.5 2.5 0 0 0 4.5 20l11 0a2.5 2.5 0 0 0 2.5-2.5l0-10A2.5 2.5 0 0 0 15.5 5zm1 12.7-.8.8-11.4 0-.8-.8 0-2.2 1.501 0c.846 0 1.657-.36 2.225-.988a3.01 3.01 0 0 0 .759-2.318C7.834 10.683 6.467 9.5 4.873 9.5L3.5 9.5l0-2.2.8-.8 3.7 0a1 1 0 0 0 1-1l0-2.501a1.502 1.502 0 0 1 1.657-1.492c.753.075 1.343.787 1.343 1.62L12 5.5a1 1 0 0 0 1 1l2.7 0 .8.8 0 10.4z"
					fill="#898989"
				/>
			</svg>

			<svg
				v-else-if="installedHint === 'edge'"
				xmlns="http://www.w3.org/2000/svg"
				class="browser-extension-icon-hint"
				viewBox="0 0 20 20"
				aria-hidden="true"
			>
				<path
					d="M11.1 2c-1.07.08-1.94.9-2.08 1.94V4H6.35A1.5 1.5 0 005 5.5v2.27h-.06A2.25 2.25 0 003 10v.16c.08 1.06.9 1.93 1.94 2.07H5v2.42A1.5 1.5 0 006.5 16h2.02v.06A2.25 2.25 0 0010.75 18h.16a2.25 2.25 0 002.07-1.94V16h2.52c.83 0 1.5-.67 1.5-1.5v-3.25h-1.87A1.25 1.25 0 0114 10v-.12c.06-.63.6-1.13 1.25-1.13H17V5.36A1.5 1.5 0 0015.5 4h-2.02v-.06A2.25 2.25 0 0011.25 2h-.15zm.15 1c.69 0 1.25.56 1.25 1.25V5h3l.1.01a.5.5 0 01.4.5v2.24h-.75c-1.17 0-2.15.9-2.24 2.07l-.01.16c0 1.2.9 2.17 2.07 2.26l.16.01H16v2.25a.5.5 0 01-.5.5H12v.75a1.25 1.25 0 01-2.5 0V15h-3a.5.5 0 01-.5-.5v-3.25h-.75a1.25 1.25 0 010-2.5H6V5.5c0-.27.23-.5.5-.5H10v-.75c0-.69.56-1.25 1.25-1.25z"
					fill="#898989"
					fill-rule="nonzero"
				/>
			</svg>

			<svg v-else xmlns="http://www.w3.org/2000/svg" class="browser-extension-icon-hint" viewBox="0 0 24 24" aria-hidden="true">
				<path
					d="M9 4C9 2.89543 9.89543 2 11 2C12.1046 2 13 2.89543 13 4V6H18V11H20C21.1046 11 22 11.8954 22 13C22 14.1046 21.1046 15 20 15H18V20H13V18C13 16.8954 12.1046 16 11 16C9.89543 16 9 16.8954 9 18V20H4V15H6C7.10457 15 8 14.1046 8 13C8 11.8954 7.10457 11 6 11H4V6H9V4Z"
					fill="#898989"
				/>
			</svg>
		</div>
	</section>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { branding } from "../util/popup";
import { isAppleMobile } from "@/util/telemetry";
import { markChangelogVersionRead } from "@/util/versionNotice";

const APP_INFO = window.__APP_INFO__;
const installedHint = (() => {
	if (isAppleMobile()) return "safari-ipad";
	if (/Firefox\//.test(navigator.userAgent)) return "firefox";
	if (/Edg\//.test(navigator.userAgent)) return "edge";
	if (/(?:Chrome|CriOS|Chromium)\//.test(navigator.userAgent) && !/(?:OPR|Opera|SamsungBrowser)\//.test(navigator.userAgent))
		return "chrome";
	if (/Macintosh|Mac OS X/.test(navigator.userAgent)) return "safari";
	return "default";
})();

const offset = ref(0);
const motion = matchMedia("(pointer:fine) and (prefers-reduced-motion:no-preference)");
function drift(event: PointerEvent) {
	if (motion.matches) offset.value = Math.round((0.5 - event.clientX / window.innerWidth) * 14);
}

const actions = [
	{
		tab: "player",
		panel: "player.playbackOptions",
		icon: "M3 6h4m4 0h10M3 12h10m4 0h4M3 18h4m4 0h10M11 6a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM17 12a2 2 0 1 1-4 0 2 2 0 1 1 4 0ZM11 18a2 2 0 1 1-4 0 2 2 0 1 1 4 0Z",
	},
	{
		tab: "general",
		panel: "telemetry",
		icon: "M4 20h16M6 15v-4m6 4V4m6 11V8",
	},
];
const opening = ref(false);
async function openSettings(tab: string, panel: string) {
	if (opening.value) return;
	opening.value = true;
	try {
		// Firefox for Android can resolve openPopup() without displaying anything.
		if (!import.meta.env.FIREFOX || browser.windows) {
			const opened = await browser.runtime.sendMessage({ type: "openSettings", tab, panel }).catch(() => false);
			if (opened) return;
		}
		location.assign("popup.html?" + new URLSearchParams({ tab, panel }));
	} finally {
		opening.value = false;
	}
}

markChangelogVersionRead().catch(() => {});
</script>

<style lang="scss">
#page-installed {
	position: relative;
	isolation: isolate;
	overflow: hidden;
	display: flex;
	align-items: center;
	min-height: 100dvh;
	box-sizing: border-box;
	padding: clamp(24px, 4vh, 80px) 8vw max(100px, 14dvh);
	background: #425e91;
	color: #203351;
	--paper: #fffaf0;

	.bay,
	.rail {
		position: absolute;
		pointer-events: none;
		z-index: -1;
	}
	.bay {
		inset: -10px;
		background: url("@/assets/img/installed-bay.svg") 70% 57% / cover;
		.light {
			position: absolute;
			left: 63%;
			width: 14%;
			top: 71%;
			height: 19%;
			i {
				position: absolute;
				width: clamp(8px, 1vw, 20px);
				height: 2px;
				border-radius: 100%;
				background: #fffde4;
				box-shadow: 0 0 5px 2px #ffd782;
				opacity: 0;
			}
		}
	}
	.gulls {
		position: absolute;
		left: 58%;
		top: 35%;
		width: 12%;
		height: 10%;
		color: #392e47;
		svg {
			position: absolute;
			width: 18%;
			overflow: visible;
			&:nth-child(2) {
				left: 38%;
				top: 32%;
				width: 13%;
			}
			&:last-child {
				left: 66%;
				top: 5%;
				width: 10%;
			}
		}
	}
	.rail {
		bottom: -2px;
		left: 50%;
		transform: translateX(-50%);
		width: max(100% + 40px, 920px);
		height: clamp(104px, 12vw, 18dvh);
		background: url("@/assets/img/installed-coast.svg") center / 100% 100% no-repeat;
		@media (prefers-reduced-motion: reduce) {
			background-image: url("@/assets/img/installed-coast.svg#still");
		}
	}
	.installed {
		position: relative;
		box-sizing: border-box;
		width: min(572px, 48vw);
		padding: clamp(24px, 2.6vw, 36px);
		border-radius: 5px;
		box-shadow:
			0 22px 52px #1621434d,
			0 2px 6px #15204638;
		background: var(--paper);
		overflow-wrap: anywhere;
		&::before {
			content: "";
			position: absolute;
			inset: 0 0 auto;
			height: 6px;
			border-radius: 5px 5px 0 0;
			background: repeating-linear-gradient(-55deg, #c94d47 0 12px, transparent 12px 24px, #3c6491 24px 36px, transparent 36px 48px);
		}
		.letterhead {
			display: flex;
			justify-content: space-between;
			align-items: center;
			height: 68px;
			img {
				width: 76px;
			}
		}
		.postage {
			position: relative;
			width: 140px;
			height: 84px;
			color: #284666;
			transform: rotate(-10deg);
			.stamp {
				position: absolute;
				width: 54px;
				height: 66px;
				right: -6px;
				top: 2px;
				border: 6px solid #f4e6ce;
				background: url("@/assets/img/installed-bay.svg") 89% center / cover;
				transform: rotate(18deg);
				mask:
					radial-gradient(circle at 3px 3px, transparent 1.7px, black 2px) -3px -3px / 6px 6px,
					linear-gradient(black 0 0) center / calc(100% - 6px) calc(100% - 6px) no-repeat;
			}
			svg,
			span {
				position: absolute;
				right: 48px;
				top: 6px;
			}
			svg {
				width: 100%;
			}
			span {
				top: 49px;
				translate: 50% -50%;
				right: 80px;
				font: bold 12px monospace;
				white-space: nowrap;
			}
		}
		h1 {
			margin: 14px 0 8px;
			font-size: clamp(27px, 2.8vw, 39px);
			line-height: 1.2;
			letter-spacing: -0.035em;
			text-wrap: balance;
		}
		> p,
		small,
		footer {
			color: #50596b;
			font-size: 14px;
			line-height: 1.65;
		}
		p {
			margin: 0;
			text-wrap: balance;
		}
		.installed-actions {
			margin: 26px 0 14px;
		}
		button {
			display: flex;
			align-items: center;
			gap: 14px;
			width: 100%;
			border: 0;
			padding: 18px;
			border-radius: 8px;
			font: inherit;
			text-align: start;
			cursor: pointer;
			background: #233d60;
			color: #fffaf0;
			&:hover {
				background: #31547e;
			}
			&:focus-visible {
				outline: 3px solid #b94c38;
				outline-offset: 3px;
			}
			svg {
				flex: none;
				width: 23px;
				fill: none;
				stroke: currentColor;
				stroke-width: 1.8;
				stroke-linecap: round;
				stroke-linejoin: round;
			}
			.chevron {
				margin-inline-start: auto;
				width: 19px;
				[dir="rtl"] & {
					transform: scaleX(-1);
				}
			}
			strong {
				display: block;
				font-size: 16px;
			}
			small {
				display: block;
				font-size: 13px;
				margin-top: 4px;
				color: #e3edfa;
				text-wrap: balance;
			}
			& + button {
				margin-top: 6px;
				background: transparent;
				color: #233d60;
				small {
					color: #50596b;
				}
				&:hover {
					background: #f2eadb;
				}
			}
		}
		footer {
			border-top: 1px dashed #cfc1a9;
			padding-top: 16px;
			font-size: 13px;
			line-height: 1.7;
			white-space: pre-line;
			p + p {
				margin-top: 0.65em;
			}
			a {
				color: #284f80;
				font-weight: 600;
				text-decoration: underline;
				text-underline-offset: 3px;
				&:hover {
					text-decoration-thickness: 2px;
				}
			}
		}
	}
	@media (max-width: 900px) {
		padding-inline: 5vw;
		.installed {
			width: min(480px, 58vw);
		}
	}
	@media (max-width: 700px) {
		padding: 24px 16px max(140px, 19dvh);
		align-items: flex-start;
		justify-content: center;
		.bay {
			top: 33%;
			background-position: 82% bottom;
			mask-image: linear-gradient(transparent, black 35%);
			.light {
				left: 36%;
				width: 30%;
			}
		}
		.installed {
			width: min(100%, 460px);
			padding: 22px;
			.letterhead {
				height: 54px;
				img {
					width: 60px;
				}
			}
			.postage {
				scale: 0.8;
				transform-origin: right;
			}
			.installed-actions {
				margin: 18px 0 8px;
			}
			button {
				padding: 14px 10px;
				gap: 10px;
			}
			footer {
				padding-top: 12px;
				white-space: normal;
				p {
					text-wrap: pretty;
				}
			}
		}
		.gulls {
			display: none;
		}
	}
}
#page-installed {
	#arrow {
		position: absolute;
		pointer-events: none;
		left: 15vw;
		top: 20px;
		width: min(24vw, 32vh, 300px);
		max-width: calc(44vw - 96px);
		color: #fffaf0;
		filter: drop-shadow(0 1px 3px #142340aa);
		.trail {
			display: block;
			width: 100%;
		}
		.browser-extension-icon-hint path {
			fill: currentColor;
			stroke: none;
		}

		@media (max-width: 900px) {
			max-width: calc(37vw - 96px);
		}

		@media (max-width: 800px) {
			display: none;
		}

		.browser-extension-icon-hint {
			position: absolute;
			left: 0;
			top: 31%;
			width: 25%;
			transform: rotate(-12deg);
		}
	}
	&.safari-user-agent {
		@media (min-width: 801px) {
			padding-top: calc(min(13vw, 13vh, 131px) + 20px);
		}

		#arrow {
			left: auto;
			right: min(69%, calc(100% - 320px));
			top: 8px;
			width: min(20vw, 20vh, 207px);
		}
	}

	&.safari-ipad-user-agent {
		#arrow {
			left: 64%;
			max-width: 35vw;
			svg:nth-child(1) {
				transform: scaleX(-1);
			}
			svg:nth-child(2) {
				left: 60%;
			}
		}
	}

	&.chrome-user-agent,
	&.default-user-agent {
		#arrow {
			left: auto;
			right: 70px;
		}
	}

	&.firefox-user-agent {
		#arrow {
			left: auto;
			right: 20px;
		}
	}

	&.edge-user-agent {
		#arrow {
			left: auto;
			right: 85px;
		}
	}
}

@media (prefers-reduced-motion: no-preference) {
	#page-installed {
		.bay,
		.rail {
			transition: translate 0.9s ease-out;
		}
		.bay {
			translate: var(--drift, 0px);
			.light i {
				animation: glint 2.6s ease-in-out infinite;
			}
		}
		.rail {
			translate: calc(var(--drift, 0px) * 2);
		}
		.gulls {
			animation: glide 19s ease-in-out infinite alternate;
			svg {
				animation: wing 3.4s ease-in-out infinite;
				&:nth-child(2) {
					animation-delay: -0.7s;
				}
				&:last-child {
					animation-delay: -1.8s;
				}
			}
		}
		.installed {
			animation: unfold 0.65s cubic-bezier(0.2, 0.8, 0.2, 1) backwards;
			.postage svg,
			.postage span {
				animation: postmark 0.32s 0.5s ease-out backwards;
				transform-origin: 80% center;
			}
			button,
			.chevron {
				transition:
					background-color 0.2s,
					translate 0.2s;
			}
			button:hover .chevron {
				translate: 3px;
				[dir="rtl"] & {
					translate: -3px;
				}
			}
		}
		.trail path {
			stroke-dasharray: 1;
			animation: welcome-arrow 0.7s 0.7s ease-in-out backwards;

			&:last-child {
				animation-duration: 0.2s;
				animation-delay: 1.4s;
			}
		}
		.browser-extension-icon-hint {
			animation: welcome-icon 0.32s 1.6s cubic-bezier(0.2, 0.9, 0.4, 1.45) backwards;
		}
	}
	@keyframes glint {
		0%,
		65%,
		100% {
			opacity: 0;
			scale: 0.2 1;
		}
		82% {
			opacity: 1;
			scale: 1.25 1;
		}
	}
	@keyframes glide {
		to {
			translate: 8vw -6vh;
		}
	}
	@keyframes wing {
		0%,
		40%,
		80%,
		100% {
			transform: scaleY(1);
		}
		50%,
		70% {
			transform: scaleY(-0.45);
		}
		60% {
			transform: scaleY(0.8);
		}
	}
	@keyframes unfold {
		from {
			opacity: 0;
			transform: translateY(24px) rotate(-2deg);
		}
	}
	@keyframes postmark {
		from {
			opacity: 0;
			scale: 1.6;
		}
		65% {
			opacity: 1;
			scale: 0.95;
		}
	}
	@keyframes welcome-arrow {
		from {
			opacity: 0;
			stroke-dashoffset: 1;
		}
		5% {
			opacity: 1;
		}
	}
	@keyframes welcome-icon {
		from {
			opacity: 0;
			scale: 0.6;
		}
	}
}
</style>
