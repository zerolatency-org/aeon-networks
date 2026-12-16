"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { formatMemorySize } from "@/lib/memory-view";
import { client, orpc } from "@/lib/orpc";
import { card, errorText, hint, primary, quiet } from "../styles";

export function MemoryTab({ agentId }: { agentId: string }) {
	const cache = useQueryClient();
	const options = orpc.vault.archive.queryOptions({ input: { id: agentId } });
	const archive = useQuery(options);
	const [restored, setRestored] = useState<{
		jobId: string;
		content: string;
	} | null>(null);
	const [confirmJob, setConfirmJob] = useState<string | null>(null);
	const restore = useMutation({
		mutationFn: (jobId: string) =>
			client.vault.restoreArchived({ id: agentId, jobId }),
		onSuccess: setRestored,
		gcTime: 0,
	});
	const remove = useMutation({
		mutationFn: (jobId: string) =>
			client.vault.deleteArchived({ id: agentId, jobId }),
		onSuccess: (_, jobId) => {
			if (restored?.jobId === jobId) setRestored(null);
			setConfirmJob(null);
			return cache.invalidateQueries({ queryKey: options.queryKey });
		},
	});
	const busy = restore.isPending || remove.isPending;
	return (
		<section className={card}>
			<h2 className="font-serif text-2xl">Agent vault</h2>
			<p className={`${hint} mt-1`}>
				Restore the results this agent archived after verifying a job.
			</p>
			{archive.isPending && <p className={hint}>Loading archive…</p>}
			{archive.isError && (
				<p role="alert" className={errorText}>
					Could not load the vault.{" "}
					<button
						type="button"
						className="underline"
						onClick={() => void archive.refetch()}
					>
						Retry
					</button>
				</p>
			)}
			{archive.data?.entries.length === 0 && (
				<p className={`${hint} mt-4`}>No archived results yet.</p>
			)}
			{restore.isError && (
				<p role="alert" className={errorText}>
					Could not restore the result. Try again.
				</p>
			)}
			{archive.data?.entries.map((entry) => (
				<div
					key={entry.jobId}
					className="border-border mt-4 space-y-3 border-t pt-4"
				>
					<div className="flex flex-wrap items-center justify-between gap-3">
						<div>
							<Link
								className="font-medium underline"
								href={`/jobs/${entry.jobId}`}
							>
								Job #{entry.jobId}
							</Link>
							<p className={hint}>
								{formatMemorySize(entry.size)} ·{" "}
								<time dateTime={entry.createdAt}>
									{new Date(entry.createdAt).toLocaleString()}
								</time>
							</p>
						</div>
						<div className="flex flex-wrap gap-2">
							<button
								type="button"
								className={quiet}
								disabled={busy}
								onClick={() => restore.mutate(entry.jobId)}
							>
								Restore result
							</button>
							<button
								type="button"
								className={quiet}
								disabled={busy}
								onClick={() => {
									remove.reset();
									setConfirmJob(entry.jobId);
								}}
							>
								Delete archive
							</button>
						</div>
					</div>
					{confirmJob === entry.jobId && (
						<div className="space-y-2">
							<p className="text-sm">
								Deleting this archive drops its decryption key from the current
								vault manifest and updates the on-chain anchor.
							</p>
							<div className="flex gap-2">
								<button
									type="button"
									className={primary}
									disabled={busy}
									onClick={() => remove.mutate(entry.jobId)}
								>
									Confirm deletion
								</button>
								<button
									type="button"
									className={quiet}
									disabled={busy}
									onClick={() => setConfirmJob(null)}
								>
									Cancel
								</button>
							</div>
							{remove.isError && (
								<p role="alert" className={errorText}>
									Could not delete the archive. Try again.
								</p>
							)}
						</div>
					)}
					{restored?.jobId === entry.jobId && (
						<div>
							<pre className="bg-surface-2 rounded-md p-3 text-sm wrap-anywhere whitespace-pre-wrap">
								{restored.content}
							</pre>
							<button
								type="button"
								className={`${quiet} mt-2`}
								onClick={() => {
									setRestored(null);
									restore.reset();
								}}
							>
								Hide result
							</button>
						</div>
					)}
				</div>
			))}
		</section>
	);
}
