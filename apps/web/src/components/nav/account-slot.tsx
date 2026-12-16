// apps/web/src/components/nav/account-slot.tsx
"use client";

import { SignOut } from "@phosphor-icons/react";
import Link from "next/link";

import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";
import { useSession } from "@/lib/use-session";
import { BalancePill } from "./balance-pill";
import { useSignOut } from "./use-sign-out";

function SignOutButton() {
	const signOut = useSignOut();
	return (
		<div className="relative">
			<Button
				variant="ghost"
				size="sm"
				className="px-2 sm:px-3"
				aria-label="Sign out"
				disabled={signOut.isPending}
				onClick={() => signOut.mutate()}
			>
				<SignOut aria-hidden size={18} />
				<span className="hidden sm:inline">
					{signOut.isPending ? "Signing out…" : "Sign out"}
				</span>
			</Button>
			{signOut.isError && (
				<p
					role="alert"
					className="bg-surface-2 border-border text-coral absolute top-full right-0 mt-2 w-52 rounded-md border p-2 text-sm"
				>
					Could not sign out. Try again.
				</p>
			)}
		</div>
	);
}

export function AccountSlot() {
	const session = useSession();

	switch (session.status) {
		case "loading":
			return <Skeleton className="h-9 w-28" />;
		case "signed-out":
			return (
				<Button asChild variant="lumen">
					<Link href="/login">Launch app</Link>
				</Button>
			);
		case "needs-wallet":
			return (
				<div className="flex items-center gap-1">
					<Button asChild variant="lumen">
						<Link href="/login">Connect wallet</Link>
					</Button>
					<SignOutButton />
				</div>
			);
		case "ready":
			return (
				<div className="flex items-center gap-1">
					<BalancePill address={session.wallet.address} />
					<SignOutButton />
				</div>
			);
		case "error":
			return null;
	}
}
