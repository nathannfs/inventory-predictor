"use client"

import { type ComponentProps, useTransition } from "react"
import { toast } from "sonner"

import { Button } from "@/components/ui/button"
import {
	type Result,
	loadSampleAction,
	moveOrderAction,
	saveDraftAction,
} from "@/lib/actions"

type ButtonProps = Omit<ComponentProps<typeof Button>, "onClick">

function ActionButton({ run, ...props }: ButtonProps & { run: () => Promise<Result> }) {
	const [pending, start] = useTransition()
	return (
		<Button
			{...props}
			disabled={pending || props.disabled}
			onClick={() =>
				start(async () => {
					try {
						const result = await run()
						if (result.ok) toast.success(result.message)
						else toast.error(result.message)
					} catch {
						toast.error("Não deu certo agora. Tente de novo.")
					}
				})
			}
		/>
	)
}

export function DraftButton({
	productId,
	quantity,
	...props
}: ButtonProps & { productId: string; quantity: number }) {
	return <ActionButton {...props} run={() => saveDraftAction(productId, quantity)} />
}

export function OrderButton({
	orderId,
	step,
	...props
}: ButtonProps & { orderId: string; step: "order" | "receive" | "cancel" }) {
	return <ActionButton {...props} run={() => moveOrderAction(orderId, step)} />
}

export function SampleButton(props: ButtonProps) {
	return <ActionButton {...props} run={loadSampleAction} />
}
