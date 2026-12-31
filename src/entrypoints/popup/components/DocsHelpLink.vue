<template>
	<button
		type="button"
		class="docs-help-link"
		:title="$t('common.getHelp')"
		:aria-label="$t('common.getHelp')"
		@click.stop.prevent="openDocs"
		@mousedown.stop.prevent
	>
		<span aria-hidden="true">?</span>
	</button>
</template>

<script setup lang="ts">
import { websiteUrl } from "../util/popup";

const props = defineProps<{
	anchor: string;
}>();

function openDocs() {
	const url = `${websiteUrl("functions")}#${props.anchor}`;

	browser.tabs.create({ url }).catch(() => {
		window.open(url, "_blank", "noopener,noreferrer");
	});
}
</script>
