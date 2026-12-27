<template>
	<label v-if="mobileSettings" class="form-item">
		<input v-model="youtube" type="checkbox" :disabled="youtubeDisabled" />
		<span>{{ label }}</span>
		<DocsHelpLink v-if="help" :anchor="help" />
	</label>
	<div v-else class="form-item value-select platforms" :class="{ disabled }">
		<span>
			{{ label }}
			<small v-if="disabled && disabledHint">{{ disabledHint }}</small>
		</span>
		<DocsHelpLink v-if="help" :anchor="help" />
		<OptionPicker v-model:checked="checked" :label="label" :items="items" :disabled="disabled" :searchable="false">
			<i18n-t v-if="checked.length" keypath="common.enabledFor" tag="span">
				<template #sites
					><bdi dir="ltr">{{ checked.join(/^(zh|ja)/.test(locale) ? "、" : ", ") }}</bdi></template
				>
			</i18n-t>
			<template v-else>{{ $t("common.off") }}</template>
			<template #option="{ item }">
				<span class="platform-choice">
					<bdi dir="ltr">{{ item.name }}</bdi>
					<small v-if="item.disabled && disabledHint">{{ disabledHint }}</small>
				</span>
			</template>
		</OptionPicker>
	</div>
</template>

<script setup lang="ts">
import { mobileSettings } from "../../util/popup";
import { computed } from "vue";
import { useI18n } from "vue-i18n";
import DocsHelpLink from "../DocsHelpLink.vue";
import OptionPicker from "../OptionPicker.vue";

const props = defineProps<{ label: string; help?: string; youtubeDisabled?: boolean; musicDisabled?: boolean; disabledHint?: string }>();
const youtube = defineModel<boolean>("youtube", { required: true });
const music = defineModel<boolean>("music", { required: true });
const { locale } = useI18n();
const disabled = computed(() => props.youtubeDisabled && props.musicDisabled);
const items = computed(() => [
	{ code: "YouTube", name: "YouTube", disabled: props.youtubeDisabled, model: youtube },
	{ code: "YT Music", name: "YT Music", disabled: props.musicDisabled, model: music },
]);
const checked = computed({
	get: () => items.value.filter((item) => !item.disabled && item.model.value).map((item) => item.code),
	set(values: string[]) {
		for (const item of items.value) {
			if (!item.disabled) item.model.value = values.includes(item.code);
		}
	},
});
</script>

<style scoped lang="scss">
.platforms.form-item {
	small {
		display: block;
		font-size: 12px;
		color: var(--settings-muted);
	}
	.platform-choice {
		display: flex;
		align-items: center;
		justify-content: space-between;
		flex-wrap: wrap;
		gap: 2px 10px;
	}
	.docs-help-link {
		z-index: 1;
	}
	:deep(.option-picker) {
		margin-inline-start: auto;
		color: var(--settings-muted);
		text-align: end;
		&::after {
			content: "";
			position: absolute;
			inset: 0;
		}
	}
	&.disabled {
		cursor: default;
		color: var(--settings-disabled);
		background: transparent;
		:deep(.option-picker) {
			cursor: inherit;
			color: inherit;
		}
	}
}
</style>
