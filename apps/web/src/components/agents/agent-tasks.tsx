"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { useState } from "react";
import { hireReason } from "@/lib/hire-status";
import { client, orpc } from "@/lib/orpc";
import { card, errorText, field, hint, primary, quiet } from "./styles";

export function AgentTasks({ id }: { id: string }) {
	const [instruction, setInstruction] = useState("");
	const cache = useQueryClient();
	const input = { id };
	const options = orpc.autonomy.listTasks.queryOptions({ input });
	const tasks = useQuery({ ...options, refetchInterval: 4_000 });
	const queue = useMutation({
		mutationFn: (value: string) =>
			client.autonomy.createTask({ id, instruction: value }),
		onSuccess: () => {
			setInstruction("");
			return cache.invalidateQueries({ queryKey: options.queryKey });
		},
	});
	return (
		<section className={card}>
			<h2 className="font-serif text-2xl">Delegate a task</h2>
			<p className={`${hint} mt-1`}>
				Your agent can hire a provider from its wallet within its spending
				policy.
			</p>
			<form
				className="mt-4 space-y-3"
				onSubmit={(event) => {
					event.preventDefault();
					if (instruction.trim() && !queue.isPending)
						queue.mutate(instruction.trim());
				}}
			>
				<label htmlFor="agent-instruction" className="block font-medium">
					Task and acceptance criteria
				</label>
				<textarea
					id="agent-instruction"
					className={field}
					value={instruction}
					maxLength={4000}
					required
					rows={3}
					disabled={queue.isPending}
					onChange={(event) => setInstruction(event.target.value)}
				/>
				<button
					type="submit"
					className={primary}
					disabled={queue.isPending || !instruction.trim()}
				>
					{queue.isPending ? "Queuing…" : "Queue task"}
				</button>
				{queue.isError && (
					<p role="alert" className={errorText}>
						Could not queue the task. Check your connection and try again.
					</p>
				)}
			</form>
			<h3 className="mt-6 font-medium">Recent tasks</h3>
			{tasks.isPending && <p className={hint}>Loading tasks…</p>}
			{tasks.isError && (
				<button
					type="button"
					className={quiet}
					onClick={() => void tasks.refetch()}
				>
					Retry loading tasks
				</button>
			)}
			{tasks.data?.tasks.length === 0 && <p className={hint}>No tasks yet.</p>}
			<ul className="mt-2 space-y-3">
				{tasks.data?.tasks.map((task) => (
					<li key={task.id} className="border-border border-t pt-3 text-sm">
						<span className="capitalize">{task.status}</span>
						{" · "}
						<time dateTime={task.createdAt}>
							{new Date(task.createdAt).toLocaleString()}
						</time>
						{task.errorCode && (
							<p className={hint}>
								{hireReason(task.errorCode) ??
									"The agent could not finish this task."}
							</p>
						)}
						{task.status === "done" &&
							!task.outcome.hired.length &&
							!task.outcome.pendingApprovals.length && (
								<p className={hint}>
									The agent finished without hiring a provider.
								</p>
							)}
						<div className="mt-1 flex flex-wrap gap-3">
							{task.outcome.hired.map((job) => (
								<Link className="underline" key={job} href={`/jobs/${job}`}>
									Job #{job}
								</Link>
							))}
							{task.outcome.pendingApprovals.map((approval) => (
								<Link
									className="underline"
									key={approval}
									href={`/approvals/${approval}`}
								>
									Review hiring request
								</Link>
							))}
						</div>
					</li>
				))}
			</ul>
		</section>
	);
}
