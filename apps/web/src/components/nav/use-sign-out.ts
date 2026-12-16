"use client";

import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useDisconnect } from "wagmi";
import { signOut } from "@/lib/auth-client";

export function useSignOut() {
	const router = useRouter();
	const queryClient = useQueryClient();
	const { disconnect } = useDisconnect();
	return useMutation({
		mutationFn: async () => {
			const result = await signOut();
			if (result.error) throw new Error("Sign-out failed");
		},
		onSuccess: () => {
			disconnect();
			queryClient.clear();
			router.replace("/login");
		},
	});
}
