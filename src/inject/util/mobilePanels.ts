type MobilePanel = "speed" | "volume" | "subtitle";

let active: { name: MobilePanel; trigger: Element | null; panel: HTMLElement; close: () => void } | undefined;

export function closeMobilePanel(name?: MobilePanel) {
	if (!active || (name && active.name !== name)) return;
	const { close } = active;
	active = undefined;
	close();
}

export function dismissOutsideMobilePanel(target: Node) {
	if (active && !active.panel.contains(target) && !active.trigger?.contains(target)) closeMobilePanel();
}

export function toggleMobilePanel(name: MobilePanel, trigger: Element | null, panel: HTMLElement, onClose?: () => void) {
	const wasOpen = active?.name === name;
	closeMobilePanel();
	if (wasOpen) return;

	const listeners = new AbortController();
	const { signal } = listeners;
	if (trigger) trigger.ariaExpanded = "true";
	if (name === "volume") panel.hidden = false;
	active = {
		name,
		trigger,
		panel,
		close() {
			listeners.abort();
			if (trigger) trigger.ariaExpanded = "false";
			if (name === "volume") panel.hidden = true;
			onClose?.();
		},
	};

	// Waiting for click keeps a fixed toolbar still until the tapped control has a target.
	document.addEventListener(
		"click",
		(event) => {
			if (event.target instanceof Node) dismissOutsideMobilePanel(event.target);
		},
		{ capture: true, signal },
	);
	document.addEventListener(
		"keydown",
		(event) => {
			if (event.key !== "Escape") return;
			event.stopPropagation();
			closeMobilePanel();
		},
		{ signal },
	);
}
