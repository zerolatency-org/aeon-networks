import Link from "next/link";
import { ApprovalReview } from "@/components/jobs/approval-review";

export default async function ApprovalPage({
	params,
}: {
	params: Promise<{ id: string }>;
}) {
	const { id } = await params;
	return (
		<div className="space-y-4">
			<Link className="underline" href="/approvals">
				All approvals
			</Link>
			<ApprovalReview id={id} />
		</div>
	);
}
