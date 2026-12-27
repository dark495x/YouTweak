import { site } from "../shared/site";
const mobile = site.mobile;

export const commentSelector = mobile ? "ytm-comment-renderer" : "ytd-comment-view-model";
export const mobileCommentPanel = "ytm-engagement-panel:has(" + commentSelector + ")";
export const commentRoot = site.music ? "ytmusic-comments" : mobile ? mobileCommentRoots : "ytd-comments";

function mobileCommentRoots() {
	const roots = new Set(document.getElementsByTagName("ytm-comments-section-renderer") as HTMLCollectionOf<HTMLElement>);
	// Some Shorts panels render comments directly, without a section wrapper.
	for (const panel of document.getElementsByTagName("ytm-engagement-panel")) {
		if (!panel.querySelector("ytm-comments-section-renderer") && panel.querySelector(commentSelector)) roots.add(panel as HTMLElement);
	}
	return roots;
}
export const commentContent = mobile ? ".YtmCommentRendererText" : "#content-text, #content yt-attributed-string";
export const mobileAuthor = ".YtmCommentRendererTitle > span.ytAttributedStringHost";
export const visibleComments = mobile ? commentSelector : "ytd-comments ytd-comment-view-model, ytmusic-comments ytd-comment-view-model";
export const commentText = mobile ? commentContent + " > span.ytAttributedStringHost" : "#content yt-attributed-string>span";
export const authorLink = mobile ? "a.YtmCommentRendererIconContainer" : "#author-comment-badge a#name, a#author-text";
