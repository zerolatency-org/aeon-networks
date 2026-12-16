"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { card, hint, quiet } from "@/components/agents/styles";
import { orpc } from "@/lib/orpc";

export default function ApprovalsPage() {
	const pending = useQuery({
		...orpc.approvals.list.queryOptions({ input: { status: "pending" } }),
		refetchInterval: 5_000,
	});
	return (
		<div className="space-y-4">
			<h1 className="font-serif text-4xl">Approvals</h1>
			{pending.isPending && <p className={hint}>Loading approvals…</p>}
			{pending.isError && (
				<button
					type="button"
					className={quiet}
					onClick={() => void pending.refetch()}
				>
					Retry loading approvals
				</button>
			)}
			{pending.data?.approvals.length === 0 && (
				<p className={hint}>No pending approvals.</p>
			)}
			{pending.data?.approvals.map((item) => (
				<div key={item.id} className={card}>
					<Link
						className="font-medium underline"
						href={`/approvals/${item.id}`}
					>
						{item.kind === "hire" ? "Review hiring request" : "Review verdict"}
						{item.tokenId && ` for Agent #${item.tokenId}`}
					</Link>
					<p className={hint}>
						<time dateTime={item.requestedAt}>
							{new Date(item.requestedAt).toLocaleString()}
						</time>
					</p>
				</div>
			))}
		</div>
	);
}
