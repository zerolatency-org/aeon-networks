import {
	createEnvelope,
	deriveVaultKey,
	envelopeHash,
	type Recipient,
	utf8,
} from "@aeon/crypto";
import type { Address, Hex } from "viem";

export async function sealHireTask(input: {
	chainId: number;
	escrow: Address;
	tokenId: string;
	client: Address;
	provider: Recipient;
	evaluator?: Recipient;
	vaultSignature: Hex;
	brief: string;
	criteria: string;
}) {
	const vault = await deriveVaultKey(input.vaultSignature);
	const envelope = await createEnvelope({
		plaintext: utf8(
			JSON.stringify({
				v: 1,
				prompt: input.brief,
				accept: { criteria: input.criteria },
			}),
		),
		aad: {
			chainId: input.chainId,
			escrow: input.escrow,
			tokenId: input.tokenId,
			client: input.client,
			kind: "task",
		},
		recipients: [
			vault,
			input.provider,
			...(input.evaluator ? [input.evaluator] : []),
		],
	});
	return { envelope, taskHash: envelopeHash(envelope) };
}
