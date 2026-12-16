"use client";
import { useEffect, useState, useSyncExternalStore } from "react";
import {
	DEMO_LOOP_MS,
	DEMO_SCRIPT,
	DEMO_STILL_MS,
	stateAt,
	type VaultState,
} from "@/lib/vault";

const reducedMotion = "(prefers-reduced-motion: reduce)";

function subscribeToMotionPreference(listener: () => void) {
	const query = window.matchMedia(reducedMotion);
	query.addEventListener("change", listener);
	return () => query.removeEventListener("change", listener);
}

export function useVaultDemo(active: boolean): VaultState {
	const reduced = useSyncExternalStore(
		subscribeToMotionPreference,
		() => window.matchMedia(reducedMotion).matches,
		() => true,
	);
	const [state, setState] = useState(() => stateAt(DEMO_SCRIPT, DEMO_STILL_MS));
	useEffect(() => {
		if (reduced || !active) return;
		const start = performance.now();
		const id = window.setInterval(
			() =>
				setState(
					stateAt(DEMO_SCRIPT, (performance.now() - start) % DEMO_LOOP_MS),
				),
			100,
		);
		return () => clearInterval(id);
	}, [active, reduced]);
	return state;
}
