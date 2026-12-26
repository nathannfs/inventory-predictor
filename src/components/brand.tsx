import Link from "next/link"

export function Brand({ href }: { href: string }) {
	return (
		<Link href={href} className="flex items-center gap-2 font-bold text-gray-900 text-lg">
			<svg viewBox="0 0 64 64" className="size-7" aria-hidden="true">
				<rect width="64" height="64" rx="14" fill="#047857" />
				<path
					d="M14 18l13 11 9-5 14 20"
					fill="none"
					stroke="#fff"
					strokeWidth="5"
					strokeLinecap="round"
					strokeLinejoin="round"
				/>
				<path
					d="M12 48h40"
					stroke="#a7f3d0"
					strokeWidth="5"
					strokeLinecap="round"
					strokeDasharray="7 9"
				/>
			</svg>
			Inventory Predictor
		</Link>
	)
}
