import { ReactNode } from "react";
import { motion, useReducedMotion } from "framer-motion";

type RevealDirection = "up" | "down" | "left" | "right" | "fade" | "scale";

type RevealProps = {
    children: ReactNode;
    direction?: RevealDirection;
    delay?: number;
    duration?: number;
    className?: string;
    as?: keyof JSX.IntrinsicElements;
    once?: boolean;
    viewportAmount?: number;
};

export default function Reveal({
    children,
    direction = "up",
    delay = 0,
    duration = 0.6,
    className,
    as = "div",
    once = true,
    viewportAmount = 0.2,
}: RevealProps) {
    const Component: any = motion[as] ?? motion.div;
    const prefersReduced = useReducedMotion();

    const distance = 32;
    const hidden = (() => {
        if (prefersReduced) return { opacity: 0 };
        switch (direction) {
            case "down":
                return { opacity: 0, y: -distance };
            case "left":
                return { opacity: 0, x: distance };
            case "right":
                return { opacity: 0, x: -distance };
            case "scale":
                return { opacity: 0, scale: 0.96 };
            case "fade":
                return { opacity: 0 };
            case "up":
            default:
                return { opacity: 0, y: distance };
        }
    })();

    const show = prefersReduced
        ? { opacity: 1, transition: { delay, duration, ease: "easeOut" } }
        : { opacity: 1, x: 0, y: 0, scale: 1, transition: { delay, duration, ease: "easeOut" } };

    return (
        <Component
            className={className}
            initial={hidden}
            whileInView={show}
            viewport={{ once, amount: viewportAmount }}
        >
            {children}
        </Component>
    );
}


