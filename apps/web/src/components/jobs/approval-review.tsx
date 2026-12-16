"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import {
	card,
	errorText,
	hint,
	primary,
	quiet,
} from "@/components/agents/styles";
import { formatOg } from "@/lib/format";
import { hireReason } from "@/lib/hire-status";
import { client, orpc } from "@/lib/orpc";
import { errorInfo } from "@/lib/retry";

export function ApprovalReview({ id }: { id: string }) {
	const cache = useQueryClient();
	const options = orpc.approvals.get.queryOptions({ input: { id } });
	const query = useQuery({
		...options,
		retry: (count, error) => errorInfo(error).status !== 404 && count < 1,
		refetchInterval: ({ state }) => {
			const item = state.data;
			return item?.status === "approved" ||
				(item?.kind === "hire" && item.status === "done" && !item.chainJobId)
				? 3_000
				: false;
		},
	});
	const decision = useMutation({
		mutationFn: (approve: boolean) => client.approvals.decide({ id, approve }),
		onSettled: () =>
			cache.invalidateQueries({ queryKey: orpc.approvals.key() }),
	});
	const item = query.data;
	return (
		<section className={`${card} text-sm`}>
			<h2 className="font-serif text-xl">
				{item?.kind === "verdict" ? "Review verdict" : "Review hiring request"}
			</h2>
			{query.isPending && <p className={hint}>Loading approval…</p>}
			{query.isError && (
				<p role="alert" className={errorText}>
					Could not load this approval.{" "}
					<button
						type="button"
						className="underline"
						onClick={() => void query.refetch()}
					>
						Retry
					</button>
				</p>
			)}
			{item && (
				<div className="mt-2 space-y-3">
					<p className="capitalize" role="status">
						{item.kind === "hire" && item.status === "done" && !item.chainJobId
							? "Creating escrow job…"
							: item.status}
					</p>
					{item.tokenId && (
						<p>
							Provider{" "}
							<Link className="underline" href={`/market/${item.tokenId}`}>
								Agent #{item.tokenId}
							</Link>
						</p>
					)}
					{item.amount !== null && (
						<p>Escrow amount: {formatOg(BigInt(item.amount), 18)} 0G</p>
					)}
					{item.hire && (
						<div className="space-y-2">
							<p className="wrap-anywhere whitespace-pre-wrap">
								{item.hire.task}
							</p>
							{item.hire.criteria && (
								<p className="wrap-anywhere whitespace-pre-wrap">
									Acceptance criteria: {item.hire.criteria}
								</p>
							)}
						</div>
					)}
					{item.reason && (
						<p className={hint}>
							{hireReason(item.reason) ??
								(item.kind === "verdict"
									? "The evaluator needs your decision."
									: "The hire needs review or could not proceed.")}
						</p>
					)}
					{item.chainJobId && (
						<Link className="underline" href={`/jobs/${item.chainJobId}`}>
							Open job #{item.chainJobId}
						</Link>
					)}
					{item.status === "pending" && (
						<div className="flex flex-wrap gap-2">
							<button
								type="button"
								className={primary}
								disabled={
									decision.isPending || (item.kind === "hire" && !item.hire)
								}
								onClick={() => decision.mutate(true)}
							>
								Approve
							</button>
							<button
								type="button"
								className={quiet}
								disabled={decision.isPending}
								onClick={() => decision.mutate(false)}
							>
								Reject
							</button>
						</div>
					)}
					{decision.isError && item.status === "pending" && (
						<p role="alert" className={errorText}>
							Could not record your decision. Try again.
						</p>
					)}
				</div>
			)}
		</section>
	);
}
