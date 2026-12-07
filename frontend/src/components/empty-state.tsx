import { ReactNode } from "react"
import { motion } from "framer-motion"

/** Empty state in the PCEA style: a quiet icon, a serif title and one line of guidance. */
export function EmptyState({ icon, title, description }: { icon: ReactNode; title: string; description: string }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-border bg-card/60 px-6 py-14 text-center"
    >
      <div className="mb-4 flex size-14 items-center justify-center rounded-full bg-royal-soft text-royal [&_svg]:size-6">
        {icon}
      </div>
      <p className="font-display text-lg font-semibold text-foreground">{title}</p>
      <p className="mt-1 max-w-sm text-sm leading-relaxed text-muted-foreground">{description}</p>
    </motion.div>
  )
}
