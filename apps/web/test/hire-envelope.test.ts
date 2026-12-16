import { expect, test } from "bun:test";
import {
	createAgentWallet,
	deriveVaultKey,
	envelopeHash,
	fromUtf8,
	openEnvelope,
	vaultKeyMessage,
} from "@aeon/crypto";
import { privateKeyToAccount } from "viem/accounts";
import { sealHireTask } from "@/lib/hire-envelope";

test("escrow commits to the encrypted brief that buyer, provider, and evaluator can open", async () => {
	const client = privateKeyToAccount(createAgentWallet().privateKey);
	const provider = createAgentWallet();
	const evaluator = createAgentWallet();
	const signature = await client.signMessage({
		message: vaultKeyMessage(client.address, 16602),
	});
	const vault = await deriveVaultKey(signature);
	const brief = "Explain escrow in one sentence.";
	const sealed = await sealHireTask({
		chainId: 16602,
		escrow: createAgentWallet().address,
		tokenId: "7",
		client: client.address,
		provider,
		evaluator,
		vaultSignature: signature,
		brief,
		criteria: "Describe when funds are released.",
	});
	expect(sealed.taskHash).toBe(envelopeHash(sealed.envelope));
	expect(String(sealed.envelope.aad.client)).toBe(client.address.toLowerCase());
	expect(JSON.stringify(sealed.envelope)).not.toContain(brief);
	for (const recipient of [provider, evaluator, vault]) {
		const bytes = await openEnvelope(sealed.envelope, recipient.privateKey);
		expect(JSON.parse(fromUtf8(bytes))).toEqual({
			v: 1,
			prompt: brief,
			accept: { criteria: "Describe when funds are released." },
		});
	}
	await expect(
		openEnvelope(sealed.envelope, createAgentWallet().privateKey),
	).rejects.toThrow("NOT_A_RECIPIENT");
});
