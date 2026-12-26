import type { Status } from "@/lib/forecast"
import { STATUS } from "@/lib/labels"
import { cn } from "@/lib/utils"

export function StatusBadge({ status }: { status: Status }) {
	const { label, className } = STATUS[status]
	return (
		<span
			className={cn(
				"inline-block whitespace-nowrap rounded-full px-2.5 py-0.5 font-medium text-xs",
				className,
			)}
		>
			{label}
		</span>
	)
}
