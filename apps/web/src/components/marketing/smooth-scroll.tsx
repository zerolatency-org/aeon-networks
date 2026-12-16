"use client";
import { useEffect } from "react";
export function SmoothScroll() {
	useEffect(() => {
		if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
		let stop: (() => void) | undefined;
		let cancelled = false;
		function start() {
			void import("lenis").then(({ default: Lenis }) => {
				if (cancelled) return;
				const lenis = new Lenis({ autoRaf: true });
				stop = () => lenis.destroy();
			});
		}
		window.addEventListener("scroll", start, { once: true, passive: true });
		return () => {
			cancelled = true;
			window.removeEventListener("scroll", start);
			stop?.();
		};
	}, []);
	return null;
}
