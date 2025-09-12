import { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

type StaggerContainerProps = {
    children: ReactNode;
    delay?: number;
    duration?: number;
    stagger?: number;
    className?: string;
    as?: keyof JSX.IntrinsicElements;
    once?: boolean;
    viewportAmount?: number;
};

export default function StaggerContainer({
    children,
    delay = 0,
    duration = 0.5,
    stagger = 0.08,
    className,
    as = "div",
    once = true,
    viewportAmount = 0.2,
}: StaggerContainerProps) {
    const Component: any = motion[as] ?? motion.div;
    const prefersReduced = useReducedMotion();

    const variants = prefersReduced
        ? {
            hidden: { opacity: 0 },
            show: {
                opacity: 1,
                transition: { delay, duration, when: "beforeChildren", staggerChildren: 0 },
            },
        }
        : {
            hidden: { opacity: 0, y: 16 },
            show: {
                opacity: 1,
                y: 0,
                transition: { delay, duration, when: "beforeChildren", staggerChildren: stagger },
            },
        };

    const item = prefersReduced
        ? { hidden: { opacity: 0 }, show: { opacity: 1, transition: { duration } } }
        : { hidden: { opacity: 0, y: 12 }, show: { opacity: 1, y: 0, transition: { duration } } };

    return (
        <Component
            className={className}
            variants={variants}
            initial="hidden"
            whileInView="show"
            viewport={{ once, amount: viewportAmount }}
        >
            {/* Wrap children in motion.div automatically */}
            {Array.isArray(children)
                ? children.map((child, idx) => (
                    <motion.div key={idx} variants={item}>
                        {child}
                    </motion.div>
                ))
                : <motion.div variants={item}>{children}</motion.div>}
        </Component>
    );
}


