<template>
	<section id="player-other">
		<h2>{{ $t("player.other.title") }}</h2>
		<div class="card">
			<SettingSwitch
				v-model="config['player.settings.nonStop']"
				label-key="player.other.checkbox.nonStop"
				help="player-other-nonstop"
				described-by="nonstop-note"
			/>
			<SettingSwitch
				v-if="!mobileSettings"
				v-model="config['music.disableLeavePrompt']"
				label-key="player.other.checkbox.disableLeavePrompt"
				help="player-music-controls"
			/>
		</div>
		<p id="nonstop-note">{{ $t("player.other.tips.nonStop") }}</p>
	</section>
</template>

<script setup lang="ts">
import { mobileSettings } from "../../util/popup";
import SettingSwitch from "../../components/SettingSwitch.vue";
import useConfigStore from "../../util/config";

const config = useConfigStore();
</script>
