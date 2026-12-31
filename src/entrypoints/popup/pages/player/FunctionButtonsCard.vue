<template>
	<div class="grouped-settings">
		<SettingsPreview compact :hint="narrow ? 'click' : 'drag'">
			<PlayerControlsPreview :below="mobileSettings || config['player.ui.buttonsBelowPlayer']">
				<template v-for="(items, position) in groups" :key="position" #[position]>
					<div
						class="button-group"
						:class="{
							collapsed:
								!mobileSettings &&
								!config['player.ui.buttonsBelowPlayer'] &&
								position === 'left' &&
								config['player.ui.functionButtons.collapseButtons'] === 'always',
						}"
					>
						<button
							v-for="item in items"
							:key="item.key"
							type="button"
							:title="$t(item.label)"
							:aria-label="$t(item.label)"
							:aria-pressed="config[item.key]"
							v-on="buttonEvents(item.icon)"
							:draggable="!narrow && item.icon !== 'in-page-fullscreen'"
							:class="{
								highlight: highlighted === item.icon,
								dragging: dragging === item.icon,
								target: target === item.icon,
							}"
							@click="config[item.key] = !config[item.key]"
						>
							<svg v-if="'path' in item" class="widget-icon" viewBox="0 0 24 24" aria-hidden="true">
								<path :d="item.path" />
							</svg>
							<i
								v-else
								class="icon"
								:class="item.key === 'mobile.volume' ? 'mobile-volume' : item.icon"
								aria-hidden="true"
							></i>
						</button>
					</div>
				</template>
			</PlayerControlsPreview>
		</SettingsPreview>
		<section v-if="!mobileSettings">
			<h2>{{ $t("player.functionButtons.position") }}</h2>
			<div class="card">
				<SettingSwitch
					v-model="config['player.ui.buttonsBelowPlayer']"
					label-key="player.functionButtons.checkbox.belowPlayer"
					help="player-function-buttons-below"
				/>
			</div>
		</section>
		<section>
			<h2>{{ $t("player.functionButtons.extension") }}</h2>
			<div id="player-function-buttons" class="card">
				<button v-if="narrow" class="order-toggle" type="button" :aria-pressed="sorting" @click="sorting = !sorting">
					{{ $t(sorting ? "other.shortcuts.editor.back" : "preview.drag") }}
				</button>
				<div v-if="sorting" class="phone-order">
					<div
						v-for="(item, index) in groups.left"
						:key="item.icon"
						:data-order="item.icon"
						:class="{ target: target === item.icon, dragging: dragging === item.icon }"
					>
						<span
							class="handle"
							aria-hidden="true"
							@pointerdown="startDrag($event, item.icon)"
							@pointermove="moveDrag"
							@pointerup="finishDrag"
							@lostpointercapture="dragging = target = undefined"
							>⠿</span
						>
						<span>{{ $t(item.label) }}</span>
						<button
							type="button"
							:aria-label="$t(item.label) + ' ↑'"
							:disabled="!index"
							@click="reorder(item.icon, groups.left[index - 1].icon)"
						>
							↑
						</button>
						<button
							type="button"
							:aria-label="$t(item.label) + ' ↓'"
							:disabled="index === groups.left.length - 1"
							@click="reorder(item.icon, groups.left[index + 1].icon)"
						>
							↓
						</button>
					</div>
				</div>
				<PlayerButtonGrid v-else :class="{ 'mobile-grid': mobileSettings }">
					<label
						v-for="item in buttons"
						:key="item.key"
						:for="item.key"
						class="form-item button-option"
						v-on="buttonEvents(item.icon)"
						:draggable="!narrow && item.icon !== 'in-page-fullscreen'"
						:class="{ highlight: highlighted === item.icon, dragging: dragging === item.icon, target: target === item.icon }"
					>
						<svg v-if="'path' in item" class="widget-icon" viewBox="0 0 24 24" aria-hidden="true"><path :d="item.path" /></svg>
						<i v-else class="icon" :class="item.key === 'mobile.volume' ? 'mobile-volume' : item.icon" aria-hidden="true"></i>
						<span>{{ $t(item.label) }}</span>
						<DocsHelpLink
							v-if="!('path' in item)"
							:anchor="
								item.key === 'mobile.volume'
									? 'player-mobile-controls'
									: item.icon === 'volume-booster'
										? 'player-volume-booster-gain'
										: 'player-function-buttons-' + item.icon
							"
						/>
						<DocsHelpLink v-else-if="item.icon === 'subtitle-panel'" anchor="player-function-buttons-subtitle-panel" />
						<svg v-if="item.icon !== 'in-page-fullscreen'" class="grip" viewBox="0 0 10 16" aria-hidden="true">
							<path d="M3 3h.1M7 3h.1M3 8h.1M7 8h.1M3 13h.1M7 13h.1" />
						</svg>
						<input :id="item.key" type="checkbox" v-model="config[item.key]" />
					</label>
				</PlayerButtonGrid>
				<ButtonCollapseSelect
					v-if="mobileSettings || !config['player.ui.buttonsBelowPlayer']"
					v-model="config['player.ui.functionButtons.collapseButtons']"
					:label="$t('player.functionButtons.checkbox.collapse')"
				/>
			</div>
		</section>
		<section v-if="!mobileSettings">
			<h2>{{ $t("player.volumeBooster.title") }}</h2>
			<div id="player-volume-booster" class="card">
				<PlatformPicker
					v-model:youtube="config['player.ui.enableVolumeBooster']"
					v-model:music="config['music.gain']"
					:label="$t('player.volumeBooster.checkbox.showButton')"
					help="player-volume-booster-gain"
				/>
				<PlatformPicker
					v-model:youtube="config['player.settings.saveGain']"
					v-model:music="config['music.saveGain']"
					:label="$t('player.volumeBooster.checkbox.saveGain')"
					help="player-volume-booster-gain"
				/>
				<template v-if="config['player.ui.enableVolumeBooster'] || config['music.gain']">
					<SettingSwitch
						:model-value="config['player.settings.allowVolumeReduction']"
						label-key="player.volumeBooster.checkbox.allowReduction"
						@update:model-value="setVolumeReduction"
					/>
					<label class="form-item value-select">
						<span>{{ $t("player.volumeBooster.select.multiplier") }}</span>
						<select v-model.number="config['player.settings.volumeBoosterMultiplier']">
							<option v-for="option in multiplierOptions" :key="option" :value="option">{{ option }}×</option>
						</select>
					</label>
				</template>
			</div>
		</section>
	</div>
</template>

<script setup lang="ts">
import { narrow } from "../../util/navigation";
import { mobileSettings, volumeAvailable } from "../../util/popup";
import { computed, ref, watch } from "vue";
import { buttonOrder, functionButtons, type ButtonId } from "@/util/functionButtons";
import { volumeMultipliers } from "@/util/volumeBooster";
import SettingsPreview from "../../components/SettingsPreview.vue";
import ButtonCollapseSelect from "../../components/player/ButtonCollapseSelect.vue";
import PlatformPicker from "../../components/player/PlatformPicker.vue";
import PlayerButtonGrid from "../../components/PlayerButtonGrid.vue";
import { useButtonHighlight } from "../../util/useButtonHighlight";
import SettingSwitch from "../../components/SettingSwitch.vue";
import DocsHelpLink from "../../components/DocsHelpLink.vue";
import PlayerControlsPreview from "../../components/PlayerControlsPreview.vue";
import useConfigStore from "../../util/config";

const config = useConfigStore();
const { highlighted, highlightEvents } = useButtonHighlight();
const multiplierOptions = computed(() => volumeMultipliers.filter((value) => config["player.settings.allowVolumeReduction"] || value > 1));

function setVolumeReduction(enabled: boolean) {
	if (!enabled && config["player.settings.volumeBoosterMultiplier"] < 1) {
		config.$patch({
			"player.settings.allowVolumeReduction": false,
			"player.settings.volumeBooster": false,
			"player.settings.volumeBoosterMultiplier": 1.25,
		});
	} else config["player.settings.allowVolumeReduction"] = enabled;
}

const sorting = ref(false);
const dragging = ref<ButtonId>();
const target = ref<ButtonId>();
watch(narrow, () => {
	sorting.value = false;
	dragging.value = target.value = undefined;
});
const order = computed(() => buttonOrder(config["player.ui.functionButtons.order"]));
const groups = computed(
	() =>
		({
			left: order.value
				.filter((id) => id !== "volume-booster" || !mobileSettings.value || volumeAvailable.value)
				.map((id) =>
					id === "volume-booster" && mobileSettings.value
						? ({ icon: id, key: "mobile.volume", label: "player.volume.title" } as const)
						: functionButtons.find((item) => item.icon === id)!,
				),
			beforeFullscreen: [
				{
					icon: "in-page-fullscreen",
					key: "player.ui.inPageFullscreen",
					label: "player.functionButtons.checkbox.inPageFullscreen",
				},
			],
		}) as const,
);
const buttons = computed(() => [...groups.value.left, ...groups.value.beforeFullscreen]);

function reorder(from: ButtonId, to: ButtonId) {
	const next = order.value.filter((item) => item !== from);
	next.splice(order.value.indexOf(to), 0, from);
	config["player.ui.functionButtons.order"] = next;
}

function startDrag(event: PointerEvent, id: ButtonId) {
	if (!event.isPrimary || event.button !== 0) return;
	(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId);
	dragging.value = id;
}
function moveDrag(event: PointerEvent) {
	if (!dragging.value || !event.isPrimary) return;
	const row = document.elementFromPoint(event.clientX, event.clientY)?.closest<HTMLElement>("[data-order]");
	target.value = groups.value.left.find((item) => item.icon === row?.dataset.order && item.icon !== dragging.value)?.icon;
}
function finishDrag(event: PointerEvent) {
	if (!event.isPrimary) return;
	moveDrag(event);
	if (dragging.value && target.value) reorder(dragging.value, target.value);
	dragging.value = target.value = undefined;
}

function buttonEvents(id: ButtonId | "in-page-fullscreen") {
	const events = highlightEvents(id);
	if (narrow.value || id === "in-page-fullscreen") return events;
	return {
		...events,
		dragstart(event: DragEvent) {
			if (!event.dataTransfer) return;
			event.dataTransfer.effectAllowed = "move";
			event.dataTransfer.setData("text/plain", id);
			dragging.value = id;
		},
		dragover(event: DragEvent) {
			if (!dragging.value) return;
			event.preventDefault();
			target.value = id === dragging.value ? undefined : id;
		},
		drop(event: DragEvent) {
			if (!dragging.value || dragging.value === id) return;
			event.preventDefault();
			reorder(dragging.value, id);
			dragging.value = target.value = undefined;
		},
		dragend() {
			dragging.value = target.value = undefined;
		},
	};
}
</script>

<style lang="scss" scoped>
@use "../../../../assets/player-icons" as icons;
@media (max-width: 380px) {
	.mobile-grid {
		grid-template-columns: repeat(2, minmax(0, 1fr));
		padding: 12px;
	}
}

.widget-icon,
.grip {
	width: 20px;
	height: 20px;
	fill: none;
	stroke: currentColor;
	stroke-linecap: round;
	stroke-linejoin: round;
	stroke-width: 2;
}
.grip {
	position: absolute;
	inset-inline-start: 6px;
	top: 8px;
	width: 10px;
	height: 16px;
	opacity: 0.55;
}
[draggable="true"] {
	cursor: grab;
	&.dragging {
		opacity: 0.4;
	}
	&.target {
		outline: 2px solid var(--settings-accent);
		outline-offset: -2px;
	}
}
.button-group {
	.in-page-fullscreen {
		width: 24px;
	}

	&.collapsed:has([aria-pressed="true"]):not(:hover, :focus-within, :has(.highlight)) {
		button[aria-pressed="false"],
		button[aria-pressed="true"] ~ button {
			display: none;
		}
	}
}
.icon {
	flex: none;
	width: 20px;
	height: 20px;
	background: currentColor;
	mask: center / contain no-repeat;

	@each $name, $image in icons.$function-buttons {
		&.#{$name} {
			mask-image: $image;
		}
	}

	&.mobile-volume {
		mask-image: icons.$volume;
	}
	&.in-page-fullscreen {
		mask-image: url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 24 20' fill='none' stroke='white' stroke-width='2'%3E%3Crect x='1' y='1' width='22' height='18' rx='1'/%3E%3Cpath transform='translate(4 2) scale(.66667)' stroke-linecap='round' d='M4 10V4h6M4 4l6 6m10 4v6h-6m6 0-6-6'/%3E%3C/svg%3E");
	}
}
</style>
