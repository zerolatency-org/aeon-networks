"use client";

import { AccountSlot } from "@/components/nav/account-slot";
import { AppProviders } from "@/components/providers/app-providers";

export function WalletAccountSlot() {
	return (
		<AppProviders>
			<AccountSlot />
		</AppProviders>
	);
}
