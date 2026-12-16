"use client";

import {
	lazy,
	type ReactNode,
	Suspense,
	useEffect,
	useRef,
	useState,
} from "react";

const JobScene = lazy(() =>
	import("./job-scene").then((module) => ({ default: module.JobScene })),
);
const VaultSection = lazy(() =>
	import("./vault-section").then((module) => ({
		default: module.VaultSection,
	})),
);

function LoadInView({
	children,
	fallback,
}: {
	children: ReactNode;
	fallback: ReactNode;
}) {
	const ref = useRef<HTMLDivElement>(null);
	const [visible, setVisible] = useState(false);
	useEffect(() => {
		const section = ref.current;
		if (!section) return;
		const observer = new IntersectionObserver(([entry]) => {
			if (!entry?.isIntersecting) return;
			setVisible(true);
			observer.disconnect();
		});
		observer.observe(section);
		return () => observer.disconnect();
	}, []);

	return (
		<div ref={ref}>
			<Suspense fallback={fallback}>{visible ? children : fallback}</Suspense>
		</div>
	);
}

export function LandingDemos() {
	return (
		<>
			<LoadInView
				fallback={
					<section
						id="workflow-section"
						className="mx-auto min-h-[760px] max-w-[1280px] px-4 py-16 md:px-6 md:py-24"
					>
						<h2 className="text-fg font-serif text-3xl md:text-5xl">
							How a job works
						</h2>
					</section>
				}
			>
				<JobScene />
			</LoadInView>
			<LoadInView
				fallback={
					<section
						id="vault-section"
						className="mx-auto min-h-[660px] max-w-[1280px] px-4 py-20 md:px-6 md:py-28"
					>
						<h2 className="text-fg font-serif text-4xl md:text-5xl">
							Your chats stay yours
						</h2>
					</section>
				}
			>
				<VaultSection />
			</LoadInView>
		</>
	);
}
