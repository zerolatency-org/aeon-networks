"use client";

import {
	deriveVaultKey,
	envelopeHash,
	fromUtf8,
	NotARecipientError,
	openEnvelope,
	parseEnvelope,
	utf8,
	vaultKeyMessage,
} from "@aeon/crypto";
import { useState } from "react";
import { useAccount, useSignMessage } from "wagmi";
import { z } from "zod";
import { card, errorText, hint, quiet } from "@/components/agents/styles";
import { WalletButton } from "@/components/wallet/wallet-button";
import { fetchJobDelivery, type JobDetailView } from "@/lib/jobs-api";
import { client } from "@/lib/orpc";

const providerResult = z.object({ content: z.string() });

export function JobResult({ job }: { job: JobDetailView }) {
	const { address } = useAccount();
	const { signMessageAsync } = useSignMessage();
	const [content, setContent] = useState<string | null>(null);
	const [error, setError] = useState("");
	const [opening, setOpening] = useState(false);
	if (!job.deliveries.includes("result") || !job.resultHash) return null;

	async function openResult() {
		if (!address || opening) return;
		setOpening(true);
		setError("");
		try {
			const delivery = await fetchJobDelivery(job.jobId, "result");
			let bytes: Uint8Array;
			if (delivery.envelope) {
				bytes = utf8(JSON.stringify(delivery.envelope));
			} else if (delivery.ogRootHash) {
				const { data } = await client.vault.blob({ root: delivery.ogRootHash });
				bytes = Uint8Array.from(atob(data), (char) => char.charCodeAt(0));
			} else throw new Error("The deliverable is unavailable.");
			const envelope = parseEnvelope(bytes);
			if (
				envelopeHash(envelope).toLowerCase() !== job.resultHash?.toLowerCase()
			) {
				setError("The deliverable does not match the escrow commitment.");
				return;
			}
			const signature = await signMessageAsync({
				account: address,
				message: vaultKeyMessage(address, envelope.aad.chainId),
			});
			const cfg = await deriveVaultKey(signature);
			const value = fromUtf8(await openEnvelope(envelope, cfg.privateKey));
			const parsed = providerResult.parse(JSON.parse(value));
			setContent(parsed.content);
		} catch (cause) {
			setError(
				cause instanceof NotARecipientError
					? "This wallet cannot open the result. If your agent bought and verified the job, open its Memory tab."
					: "Could not open the encrypted result.",
			);
		} finally {
			setOpening(false);
		}
	}

	return (
		<section className={card}>
			<h2 className="font-serif text-xl">Job result</h2>
			{error && (
				<p role="alert" className={errorText}>
					{error}
				</p>
			)}
			{content === null ? (
				<div className="mt-3 space-y-2">
					<p className={hint}>
						Use the wallet that sealed the task to read this result.
					</p>
					{address ? (
						<button
							type="button"
							className={quiet}
							disabled={opening}
							onClick={() => void openResult()}
						>
							{opening ? "Opening…" : "Open encrypted result"}
						</button>
					) : (
						<WalletButton />
					)}
				</div>
			) : (
				<div className="mt-3">
					<pre className="bg-surface-2 rounded p-3 text-sm wrap-anywhere whitespace-pre-wrap">
						{content}
					</pre>
					<button
						type="button"
						className={`${quiet} mt-2`}
						onClick={() => setContent(null)}
					>
						Hide result
					</button>
				</div>
			)}
		</section>
	);
}
