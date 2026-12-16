"use client";

import Link from "next/link";
import { lazy, Suspense, useEffect, useState } from "react";
import { Skeleton } from "@/components/ui/skeleton";

const WalletAccountSlot = lazy(() =>
	import("./wallet-account-slot").then((module) => ({
		default: module.WalletAccountSlot,
	})),
);

export function MarketingAccountSlot() {
	const [status, setStatus] = useState<
		"loading" | "signed-in" | "signed-out" | "error"
	>("loading");
	useEffect(() => {
		const request = new AbortController();
		// The protected me endpoint can answer before the full wallet UI loads.
		void fetch("/rpc/me", {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: "{}",
			signal: request.signal,
		})
			.then((response) => {
				if (request.signal.aborted) return;
				if (response.ok) setStatus("signed-in");
				else setStatus(response.status === 401 ? "signed-out" : "error");
			})
			.catch(() => {
				if (!request.signal.aborted) setStatus("error");
			});
		return () => request.abort();
	}, []);

	if (status === "loading") return <Skeleton className="h-9 w-28" />;
	if (status === "error") return null;
	if (status === "signed-out") {
		return (
			<Link
				href="/login"
				prefetch={false}
				className="bg-lumen text-lumen-ink hover:bg-lumen/85 inline-flex h-9 items-center rounded-md px-4 text-[15px] font-medium whitespace-nowrap"
			>
				Launch app
			</Link>
		);
	}
	return (
		<Suspense fallback={<Skeleton className="h-9 w-28" />}>
			<WalletAccountSlot />
		</Suspense>
	);
}
