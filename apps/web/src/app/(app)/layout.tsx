// apps/web/src/app/(app)/layout.tsx
import { type ReactNode, Suspense } from "react";

import { GuardSkeleton, RouteGuard } from "@/components/auth/route-guard";
import { Navbar } from "@/components/nav/navbar";
import { AppProviders } from "@/components/providers/app-providers";

export default function AppLayout({ children }: { children: ReactNode }) {
	return (
		<AppProviders>
			<Navbar />
			<Suspense fallback={<GuardSkeleton />}>
				<RouteGuard>{children}</RouteGuard>
			</Suspense>
		</AppProviders>
	);
}
