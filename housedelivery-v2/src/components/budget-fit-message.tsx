import { cn } from "@/lib/cn";

import styles from "./budget-fit-message.module.css";

export function BudgetFitMessage({
  tone = "light",
  className,
}: {
  tone?: "light" | "dark";
  className?: string;
}) {
  return (
    <div
      data-budget-fit-message
      className={cn(styles.message, styles[tone], className)}
    >
      <p className={styles.title}>Find a home that fits your life and budget.</p>
      <p className={styles.description}>
        Our featured homes are a starting point. We can help you explore designs
        that suit your needs, site and budget.
      </p>
    </div>
  );
}
