<template>
	<YouTubePreview :mobile="mobile">
		<component
			:is="$slots.default ? TransitionGroup : 'div'"
			:tag="$slots.default ? 'div' : undefined"
			class="feed"
			:class="{ locked: mobile && config['mobile.videoPerRow.enable'] }"
			:style="{ '--yttweak-columns': count }"
		>
			<aside v-if="advert" key="sponsor"><slot /></aside>
			<article v-for="(video, i) in cards" :key="i">
				<div class="cover">
					<VideoThumbnail :scene="video.text" />
					<small>{{ video.duration }}</small>
				</div>
				<div class="metadata">
					<i>{{ mobile ? video.channel[0] : "" }}</i>
					<template v-if="mobile">
						<div class="details">
							<VideoPreviewTitle :text="video.text" :translated="config['translate.enable.videoListTitle']" />
							<small>
								{{ video.channel }} · {{ $t("translate.watch.views", { count: compactNumbers.format(video.views) }) }} ·
								{{ relativeTime.format(-video.months, "month") }}
							</small>
						</div>
						<span>⋮</span>
					</template>
					<div v-else class="lines"></div>
				</div>
			</article>
		</component>
	</YouTubePreview>
</template>
<script setup lang="ts">
import { computed, TransitionGroup } from "vue";
import { previewVideos } from "../pages/translate/preview";
import VideoPreviewTitle from "../pages/translate/VideoPreviewTitle.vue";
import { compactNumbers, relativeTime } from "../util/i18n";
import useConfigStore from "../util/config";
import YouTubePreview from "./YouTubePreview.vue";
import VideoThumbnail from "./VideoThumbnail.vue";
const props = defineProps<{ count: number; advert?: boolean; mobile?: boolean }>();
const config = useConfigStore();
const cards = computed(() => {
	const length = props.mobile ? 4 : props.count * Math.ceil(props.count * 0.72);
	return Array.from({ length }, (_, i) => previewVideos[i % previewVideos.length]);
});
</script>
<style scoped lang="scss">
@use "../../../assets/mobile-grid";

.feed {
	display: grid;
	grid-template-columns: repeat(var(--yttweak-columns), minmax(0, 1fr));
	gap: clamp(3px, calc(36px / var(--yttweak-columns)), 10px);
	aside {
		grid-column: 2;
		grid-row: 1;
		min-width: 0;
	}
	@media (prefers-reduced-motion: no-preference) {
		.v-move {
			transition: transform 0.25s ease;
		}
		.v-enter-active {
			transition: opacity 0.22s ease;
		}
		.v-enter-from {
			opacity: 0;
		}
	}
	article {
		container-type: inline-size;
		--avatar: #8c73bc;
		&:nth-of-type(3n + 2) {
			--avatar: #eea35e;
		}
		&:nth-of-type(3n) {
			--avatar: #537da7;
		}
		&:nth-of-type(5n + 4),
		&:nth-of-type(5n) {
			filter: hue-rotate(144deg);
		}
		&:nth-of-type(7n),
		&:nth-of-type(7n + 1):not(:first-of-type) {
			filter: hue-rotate(260deg);
		}
	}
	.cover {
		position: relative;
		overflow: hidden;
		border-radius: min(6cqw, 10px);
		aspect-ratio: 16/9;
		:deep(svg) {
			display: block;
			width: 100%;
		}
		small {
			position: absolute;
			bottom: 4px;
			right: 4px;
			font-size: clamp(8px, 7cqw, 12px);
			padding: 1px 3px;
			border-radius: 3px;
			color: white;
			background: #000b;
		}
	}
	.metadata {
		display: flex;
		gap: 4cqw;
		margin: 5cqw 0;
		align-items: start;
		i {
			width: min(15cqw, 30px);
			aspect-ratio: 1;
			border-radius: 50%;
			background: var(--avatar);
		}
		.lines {
			flex: 1;
			&::before,
			&::after {
				content: "";
				display: block;
				height: min(4cqw, 8px);
				border-radius: 4px;
				background: #c6c8cf;
				width: 88%;
			}
			&::after {
				margin-top: min(4cqw, 8px);
				width: 55%;
				background: #e3e4e9;
			}
		}
	}
	@container (width < 84px) {
		.cover small {
			display: none;
		}
	}
	.mobile & {
		grid-template-columns: 1fr;
		gap: 1.5em 0;
		&.locked {
			@include mobile-grid.layout(article);
		}
		.cover {
			border-radius: 0;
			small {
				font-size: 0.75em;
				font-weight: 600;
			}
		}
		.metadata {
			gap: 0.5em;
			margin: 0.5em 0.75em 0;
			i {
				display: grid;
				place-items: center;
				flex: none;
				width: 2.25em;
				color: white;
				font-weight: 600;
			}
			.details {
				flex: 1;
				min-width: 0;
				small {
					display: -webkit-box;
					-webkit-box-orient: vertical;
					-webkit-line-clamp: 2;
					overflow: hidden;
					font-size: 0.75em;
					line-height: 1.5;
					color: #606060;
				}
			}
			span {
				font-size: 1.2em;
				font-weight: bold;
			}
		}
	}
}
</style>
