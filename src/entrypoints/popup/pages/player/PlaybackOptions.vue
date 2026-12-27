<template>
	<div class="grouped-settings">
		<QualityCard />
		<PlaybackSpeedCard />
		<section id="player-volume">
			<h2>{{ $t("player.volume.title") }}</h2>
			<div class="card">
				<SettingSwitch
					v-model="config['player.settings.volumeBalance']"
					label-key="player.other.checkbox.volumeBalance"
					help="player-volume-balance"
					described-by="balance-note"
				/>
			</div>
			<p id="balance-note">{{ $t("player.other.tips.volumeBalance") }}</p>
		</section>
		<section v-if="volumeAvailable !== false" id="mobile-playback" :style="{ visibility: volumeAvailable ? undefined : 'hidden' }">
			<h2>{{ $t("other.enhancements.mobileDevices") }}</h2>
			<div class="card">
				<SettingSwitch v-model="config['mobile.volume']" label-key="player.volume.showControl" help="player-mobile-controls" />
				<SettingSwitch
					v-model="config['mobile.saveVolume']"
					label-key="player.music.saveVolume"
					:disabled="!config['mobile.volume']"
				/>
			</div>
		</section>
		<section id="music-playback">
			<h2>YT Music</h2>
			<div class="card">
				<SettingSwitch v-model="config['music.wheel']" label-key="player.music.wheel" help="player-music-controls" />
				<SettingSwitch v-model="config['music.saveVolume']" label-key="player.music.saveVolume" />
			</div>
		</section>
		<PlayerOtherCard />
	</div>
</template>

<script setup lang="ts">
import { ref } from "vue";
import { canAdjustVolume } from "../../../../util/canAdjustVolume";
import SettingSwitch from "../../components/SettingSwitch.vue";
import useConfigStore from "../../util/config";
import QualityCard from "./QualityCard.vue";
import PlaybackSpeedCard from "./PlaybackSpeedCard.vue";
import PlayerOtherCard from "./PlayerOtherCard.vue";

const config = useConfigStore();
const supported = canAdjustVolume();
const volumeAvailable = ref<boolean>();
if (typeof supported === "boolean") volumeAvailable.value = supported;
else
	void supported.then((value) => {
		volumeAvailable.value = value;
	});
</script>
