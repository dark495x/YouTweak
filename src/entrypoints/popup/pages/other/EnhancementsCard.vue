<template>
	<div id="other-enhancements" class="grouped-settings">
		<section id="other-multi-save">
			<h2>{{ $t("other.enhancements.watchPage") }}</h2>
			<div class="card">
				<SettingSwitch v-model="config['other.multiSave']" label-key="other.enhancements.multiSave" help="other-multi-save" />
				<SettingSwitch
					v-model="config['other.autoSkipWarning']"
					label-key="other.enhancements.autoSkipWarning"
					help="other-auto-skip-warning"
				/>
			</div>
		</section>
		<section id="other-force-desktop">
			<h2>{{ $t("other.enhancements.mobileDevices") }}</h2>
			<div class="card">
				<SettingSwitch
					v-model="config['other.forceDesktop']"
					label-key="other.enhancements.forceDesktop"
					help="other-force-desktop"
					described-by="force-desktop-hint"
				/>
			</div>
			<p id="force-desktop-hint">{{ $t("other.enhancements.forceDesktopHint") }}</p>
		</section>
	</div>
</template>

<script setup lang="ts">
import SettingSwitch from "../../components/SettingSwitch.vue";
import useConfigStore from "../../util/config";

const config = useConfigStore();
</script>
