<template>
	<section id="player-speed-button">
		<h2>{{ $t("player.playbackSpeed.title") }}</h2>
		<div class="card">
			<PlatformPicker
				v-model:youtube="config['player.settings.saveSpeed']"
				v-model:music="config['music.saveSpeed']"
				:label="$t('player.playbackSpeed.checkbox.save')"
				help="player-speed-button-save"
			/>
			<SettingSwitch v-model="config['player.settings.saveSpeedByChannel']" label-key="player.playbackSpeed.checkbox.saveByChannel" />
		</div>
	</section>
</template>

<script setup lang="ts">
import PlatformPicker from "../../components/player/PlatformPicker.vue";
import SettingSwitch from "../../components/SettingSwitch.vue";
import useConfigStore from "../../util/config";

const config = useConfigStore();
</script>
