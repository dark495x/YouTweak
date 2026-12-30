<template>
	<div class="popup-content">
		<nav v-if="panels.length" v-show="!narrow || menu" ref="sidebar" class="panel-sidebar" :aria-label="$t('tabs.' + tab + '.title')">
			<template v-for="(panel, index) in panels" :key="panel.title">
				<h2 v-if="panel.groupTitle || (narrow && !index && mobileSite)">
					{{ $t(panel.groupTitle || "tabs." + tab + ".title") }}
					<button
						v-if="narrow && !index && mobileSite"
						class="settings-scope"
						type="button"
						@click="showAllSettings = !showAllSettings"
					>
						{{ $t(showAllSettings ? "compactSettings" : "showAllSettings") }}
					</button>
				</h2>
				<button
					:data-panel="panel.title"
					:title="$t(panel.title)"
					:aria-label="$t(panel.title)"
					type="button"
					:aria-current="!menu && panel.title === current?.title ? 'page' : undefined"
					@click="selectPanel(panel.title)"
				>
					<svg
						viewBox="0 0 24 24"
						fill="none"
						stroke="currentColor"
						stroke-width="1.75"
						stroke-linecap="round"
						stroke-linejoin="round"
						aria-hidden="true"
					>
						<path :d="panel.icon" />
					</svg>
					<span>{{ $t(panel.title) }}</span>
					<small v-if="panel.count != null">{{ panel.count }}</small>
				</button>
			</template>
		</nav>
		<main v-if="!menu" ref="main" @scroll.passive="onScroll" :aria-label="$t(current.title)">
			<slot v-if="$slots.default" :panel="current" />
			<Transition v-else name="panel-slide" mode="out-in" @enter="restoreScroll">
				<KeepAlive>
					<component ref="panel" :is="current.component" :key="current.title" @vue:mounted="restoreScroll" />
				</KeepAlive>
			</Transition>
		</main>
	</div>
</template>

<script setup lang="ts" generic="T extends { title: string; icon: string; groupTitle?: string; count?: number; component?: Component }">
import { narrow, usePanel, useScrollPosition } from "../util/navigation";
import { mobileSite, params, showAllSettings } from "../util/popup";
import { computed, ref, type Component } from "vue";

const props = defineProps<{
	tab: string;
	panels: T[];
}>();
const panel = ref<{ backFromWidget?: () => boolean }>();
const main = ref<HTMLElement>();
const sidebar = ref<HTMLElement>();
const selected = usePanel(props.tab, ["", ...props.panels.map((panel) => panel.title)], !narrow.value);
const current = computed(() => props.panels.find((panel) => panel.title === selected.value) ?? props.panels[0]);
const menu = computed(() => narrow.value && (!selected.value || current.value.title !== selected.value));
defineExpose({
	detailTitle: computed(() => (menu.value ? "" : selected.value && current.value.title)),
	back() {
		if (narrow.value && panel.value?.backFromWidget?.()) return;
		selected.value = "";
	},
});
useScrollPosition(sidebar, () => "sidebar." + props.tab);
const restorePosition = useScrollPosition(main, () => (menu.value ? "" : current.value.title));
function restoreScroll() {
	restorePosition();
	const target = params.get("target");
	if (!target || props.tab !== "player") return;
	const section = document.getElementById(target);
	if (section && main.value?.contains(section)) {
		params.delete("target");
		section.scrollIntoView({ block: "center" });
	}
}
function onScroll() {
	const container = main.value!;
	container.style.setProperty("--panel-scroll", Math.min(120, container.scrollTop) + "px");
}
function selectPanel(title: string) {
	if (!menu.value && current.value?.title === title) {
		main.value?.scrollTo(0, 0);
		return;
	}
	selected.value = title;
}
</script>

<style lang="scss" scoped>
@use "../style/selection";

.popup-content {
	display: flex;
	margin-top: var(--header-height);
	height: var(--content-height);

	.panel-sidebar {
		flex: 0 0 var(--sidebar-width);
		min-width: 0;
		padding: 10px 8px;
		border-inline-end: 1px solid var(--settings-divider);
		background: var(--settings-surface);
		overflow-y: auto;

		h2 {
			margin: 0 10px 5px;
			overflow-wrap: anywhere;
			hyphens: auto;
			font-size: 12px;
			font-weight: 600;
			color: var(--settings-muted);

			&:not(:first-child) {
				border-top: 1px solid var(--settings-divider);
				margin-top: 9px;
				padding-top: 10px;
			}
		}

		> button {
			display: flex;
			align-items: center;
			gap: 9px;
			width: 100%;
			padding: 9px 10px;
			padding-inline-end: 6px;
			margin-bottom: 3px;
			border: none;
			border-radius: 7px;
			background: transparent;
			color: var(--settings-text);
			font: inherit;
			text-align: start;
			overflow-wrap: anywhere;
			cursor: pointer;

			svg {
				flex: none;
				width: 17px;
				height: 17px;
			}
			small {
				margin-inline-start: auto;
				flex: none;
			}
			&:hover {
				background-color: var(--settings-bg);
			}
			&[aria-current] {
				@include selection.menu;
				font-weight: 600;

				@media (prefers-reduced-motion: no-preference) {
					transition: background-color 180ms ease;
				}
			}
		}
		@media (max-width: 560px) {
			@include selection.mobile-menu;
			flex: 1;
			background: transparent;
			border: 0;
			padding: 14px 14px calc(16px + env(safe-area-inset-bottom));
			h2 {
				display: flex;
				align-items: center;
				justify-content: space-between;
				gap: 8px;
				margin: 0 8px 6px;
				font-size: 13px;
				&:not(:first-child) {
					border: none;
					margin-top: 16px;
					padding: 0;
				}
				.settings-scope {
					cursor: pointer;
					background: transparent;
					color: var(--settings-badge);
					border: none;
					font: inherit;
					padding: 8px;
					margin-block: -6px;
					margin-inline-end: -8px;
				}
			}
			> button {
				gap: 12px;
				svg {
					color: var(--settings-badge);
					width: 19px;
					height: 19px;
				}
			}
		}
	}
}

main {
	flex: 1;
	min-width: 0;
	overflow-y: auto;
	overflow-x: hidden;
	padding-bottom: env(safe-area-inset-bottom);
}
</style>
