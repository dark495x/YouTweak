<template>
	<div id="other-home" class="grouped-settings">
		<SettingsPreview :class="{ 'mobile-preview': tab === 'mobile' }">
			<HomePreview :mobile="tab === 'mobile'" :count="count" />
		</SettingsPreview>
		<SettingsTabs v-if="!mobileSettings" v-model="tab" :items="tabs" :label="$t('other.index.title')" sliding v-slot="{ item }">
			{{ item === "mobile" ? $t("other.enhancements.mobileDevices") : "PC" }}
		</SettingsTabs>
		<SettingsPanels :index="tabs.indexOf(tab)">
			<section :key="tab">
				<div class="card">
					<SettingSwitch
						v-model="config[enabledKey]"
						:label-key="tab === 'mobile' ? 'other.index.checkbox.mobileVideoPerRow' : 'other.index.checkbox.videoPerRow'"
						:described-by="tab === 'mobile' ? 'mobile-video-per-row-hint' : undefined"
						help="other-home-video-per-row"
					/>
					<RangeInput
						:id="countKey"
						:label="$t('other.index.title')"
						:min="1"
						:max="15"
						:value="count"
						:disabled="!config[enabledKey]"
						@input="pending = $event"
						@change="save"
					/>
				</div>
				<p v-if="tab === 'mobile'" id="mobile-video-per-row-hint">{{ $t("other.index.mobileVideoPerRowHint") }}</p>
			</section>
		</SettingsPanels>
	</div>
</template>
<script setup lang="ts">
import SettingsPreview from "../../components/SettingsPreview.vue";
import SettingsTabs from "../../components/SettingsTabs.vue";
import SettingsPanels from "../../components/SettingsPanels.vue";
import RangeInput from "../../components/RangeInput.vue";
import { mobileSettings } from "../../util/popup";
import { computed, ref } from "vue";
import SettingSwitch from "../../components/SettingSwitch.vue";
import HomePreview from "../../components/HomePreview.vue";
import useConfigStore from "../../util/config";
import { usePanel } from "../../util/navigation";

const config = useConfigStore();
const tabs = ["index", "mobile"] as const;
const selected = usePanel("other.index", tabs);
const tab = computed({
	get: () => (mobileSettings.value ? "mobile" : selected.value),
	set: (value) => (selected.value = value),
});
const enabledKey = computed(() => `${tab.value}.videoPerRow.enable` as const);
const countKey = computed(() => `${tab.value}.videoPerRow.count` as const);
const pending = ref<number>();
const count = computed(() => pending.value ?? config[countKey.value]);
function save(next: number) {
	pending.value = undefined;
	config[countKey.value] = next as (typeof config)["index.videoPerRow.count"];
}
</script>
<style scoped lang="scss">
#other-home {
	.settings-tabs {
		margin: 0;
	}
	.mobile-preview :deep(.preview-stage) {
		height: min(304px, calc(var(--settings-height) - 264px));
		min-height: var(--preview-height);
		background: var(--settings-control);
		@media (max-width: 560px) and (min-height: 740px) {
			height: min(460px, calc(var(--settings-height) - 310px));
			.home-preview {
				zoom: 0.78;
			}
		}
	}
}
</style>
