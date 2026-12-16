// apps/web/src/components/nav/use-run-command.ts
"use client";

import { useRouter } from "next/navigation";
import { useCallback } from "react";

import { useThemeToggle } from "@/components/theme/use-theme-toggle";
import type { CommandItem } from "@/lib/nav";
import { useSignOut } from "./use-sign-out";

export function useRunCommand(): (item: CommandItem) => Promise<void> {
	const router = useRouter();
	const { mutate: signOut } = useSignOut();
	const toggleTheme = useThemeToggle();

	return useCallback(
		async (item) => {
			switch (item.run.type) {
				case "navigate":
					router.push(item.run.href);
					return;
				case "theme":
					toggleTheme();
					return;
				case "signOut":
					signOut();
					return;
			}
		},
		[router, signOut, toggleTheme],
	);
}
