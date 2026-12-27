<template>
	<div class="home-preview" :class="{ mobile }" aria-hidden="true">
		<div class="toolbar">
			<svg v-if="!mobile" class="menu" viewBox="0 0 18 18" width="15" height="15" stroke="currentColor">
				<path d="M2 4h14M2 9h14M2 14h14" />
			</svg>
			<PineappleIcon v-if="branding.isSafari" width="18" height="21" />
			<svg v-else viewBox="0 0 28 20" width="22" height="16">
				<rect width="28" height="20" fill="#ff0033" rx="6" />
				<path fill="white" d="M11 5l8 5-8 5Z" />
			</svg>
			<strong>{{ branding.siteName }}</strong>
			<div class="search">
				<svg viewBox="0 0 16 16" width="12" height="12" stroke="currentColor" fill="none" stroke-width="1.6">
					<circle cx="6.5" cy="6.5" r="4.5" />
					<path d="M10 10l4 4" />
				</svg>
			</div>
			<span v-if="!mobile"></span>
		</div>
		<div v-if="mobile" class="topics">
			<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
				<circle cx="12" cy="12" r="9" />
				<path d="m16 8-2.6 5.4L8 16l2.6-5.4Z" />
			</svg>
			<b v-for="topic in ['all', 'music', 'gaming', 'mixes']" :key="topic">{{ $t("preview." + topic) }}</b>
			<b>{{ $t("inject.live") }}</b>
		</div>
		<slot />
		<footer v-if="mobile">
			<span>
				<svg viewBox="0 0 20 20" fill="currentColor"><path d="M2 9 10 2l8 7v9h-6v-6H8v6H2Z" /></svg>
				{{ $t("preview.home") }}
			</span>
			<span>
				<PineappleIcon v-if="branding.isSafari" />
				<svg v-else viewBox="0 0 24 24">
					<path :d="shortsLogo" fill="none" stroke="currentColor" stroke-width="2" />
					<path d="M10 8.5v7l6-3.5Z" />
				</svg>
				Shorts
			</span>
			<span>
				<svg viewBox="0 0 20 20" stroke="currentColor" fill="none" stroke-width="1.6">
					<path d="M5 2h10M3 5h14M2 8h16v10H2Z" />
					<path d="M9 11v4l4-2Z" fill="currentColor" stroke="none" />
				</svg>
				{{ $t("preview.subscriptions") }}
			</span>
			<span><i />{{ $t("preview.you") }}</span>
		</footer>
	</div>
</template>
<script setup lang="ts">
import PineappleIcon from "./PineappleIcon.vue";
import { branding, shortsLogo } from "../util/popup";
defineProps<{ mobile?: boolean }>();
</script>
<style scoped lang="scss">
.home-preview {
	height: 100%;
	padding: 0 14px;
	border-radius: 14px;
	background: white;
	overflow: hidden;
	position: relative;
	&:not(.mobile)::after {
		content: "";
		position: absolute;
		inset: auto 0 0;
		height: 9cqh;
		background: linear-gradient(transparent, white);
	}
	.toolbar {
		display: flex;
		align-items: center;
		height: clamp(28px, 16cqh, 38px);
		color: #111;
		.menu {
			margin-inline-end: 12px;
		}
		strong {
			font-size: 14px;
			letter-spacing: -0.8px;
			margin-inline-start: 3px;
		}
		.search {
			position: absolute;
			left: 30%;
			width: 40%;
			height: 20px;
			display: flex;
			align-items: center;
			justify-content: flex-end;
			padding-inline-end: 9px;
			border: 1px solid #ddd;
			border-radius: 12px;
			background: linear-gradient(to left, #f7f7f7 30px, #ddd 30px 31px, white 31px);
		}
		span {
			width: 18px;
			height: 18px;
			background: linear-gradient(145deg, #fac3bb, #8756bd);
			border-radius: 50%;
			margin-inline-start: auto;
		}
	}

	&.mobile {
		justify-self: center;
		width: min(100%, 390px);
		padding: 0;
		font-size: 16px;
		zoom: 0.625;
		color: #0f0f0f;
		border-radius: 8px;
		box-shadow: 0 0 0 1px #0001;

		.toolbar {
			height: 3em;
			padding-inline: 0.75em;
			> svg {
				width: 1.8em;
				height: 1.3em;
			}
			strong {
				font-size: 1.25em;
				margin-inline-start: 1px;
			}
			.search {
				position: static;
				margin-inline-start: auto;
				padding: 0;
				width: auto;
				border: 0;
				background: none;
				svg {
					width: 1.5em;
					height: 1.5em;
				}
			}
		}
		.topics {
			display: flex;
			align-items: center;
			gap: 0.75em;
			height: 3em;
			padding-inline: 1em;
			white-space: nowrap;
			> * {
				flex: none;
				background: #f2f2f2;
			}
			svg {
				width: 3em;
				height: 2em;
				padding: 0.3em;
				margin-inline-end: 0.75em;
			}
			b {
				font-size: 0.8em;
				line-height: 2.5;
				border-radius: 0.6em;
				padding: 0 0.9em;
				&:first-of-type {
					background: #0f0f0f;
					color: white;
				}
			}
		}
		footer {
			position: absolute;
			inset: auto 0 0;
			height: 3.5em;
			background: #fafafa;
			border-top: 1px solid #ddd;
			display: grid;
			grid-template-columns: repeat(4, minmax(0, 1fr));
			span {
				align-self: center;
				font-size: 0.68em;
				text-align: center;
				white-space: nowrap;
				overflow: hidden;
				text-overflow: ellipsis;
			}
			svg,
			i {
				display: block;
				height: 2em;
				width: 2em;
				margin: 0 auto 0.2em;
			}
			i {
				border-radius: 50%;
				background: linear-gradient(145deg, #fac3bb, #8756bd);
			}
		}
	}
}
</style>
