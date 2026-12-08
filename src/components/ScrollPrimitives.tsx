import React, { useEffect, useRef, useState } from 'react';
import {
  motion,
  useInView,
  useScroll,
  useSpring,
  useTransform,
  type HTMLMotionProps,
} from 'motion/react';

const EASE_OUT_EXPO: [number, number, number, number] = [0.16, 1, 0.3, 1];

/**
 * Live highlighter-pen reading progress indicator pinned beneath the navbar.
 * Uses GPU-composited scaleX driven by a spring-smoothed scroll progress value.
 */
export function ScrollProgressBar() {
  const { scrollYProgress } = useScroll();
  const scaleX = useSpring(scrollYProgress, {
    stiffness: 200,
    damping: 30,
    restDelta: 0.001,
  });

  return (
    <motion.div
      aria-hidden="true"
      className="pointer-events-none fixed left-0 right-0 top-[64px] z-40 h-[2px] origin-left bg-[#2563eb]"
      style={{ scaleX }}
    />
  );
}

interface RevealProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  direction?: 'up' | 'down' | 'left' | 'right' | 'scale' | 'none';
  delay?: number;
  duration?: number;
  distance?: number;
  amount?: number;
  className?: string;
}

/**
 * Scroll-triggered directional reveal that runs once as elements enter the viewport.
 */
export function Reveal({
  children,
  direction = 'up',
  delay = 0,
  duration = 0.62,
  distance = 32,
  amount = 0.16,
  className = '',
  ...rest
}: RevealProps) {
  const hiddenState = {
    opacity: 0,
    y: direction === 'up' ? distance : direction === 'down' ? -distance : 0,
    x: direction === 'left' ? distance : direction === 'right' ? -distance : 0,
    scale: direction === 'scale' ? 0.94 : 1,
  };

  return (
    <motion.div
      initial={hiddenState}
      whileInView={{ opacity: 1, x: 0, y: 0, scale: 1 }}
      viewport={{ once: true, amount }}
      transition={{ duration, delay, ease: EASE_OUT_EXPO }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface StaggerGridProps {
  children: React.ReactNode;
  className?: string;
  stagger?: number;
  delayChildren?: number;
  amount?: number;
}

/**
 * Choreographs child StaggerItem entrances sequentially when scrolled into view.
 */
export function StaggerGrid({
  children,
  className = '',
  stagger = 0.075,
  delayChildren = 0.05,
  amount = 0.12,
}: StaggerGridProps) {
  return (
    <motion.div
      initial="hidden"
      whileInView="visible"
      viewport={{ once: true, amount }}
      variants={{
        hidden: {},
        visible: {
          transition: {
            staggerChildren: stagger,
            delayChildren,
          },
        },
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}

interface StaggerItemProps extends HTMLMotionProps<'div'> {
  children: React.ReactNode;
  className?: string;
  yOffset?: number;
}

export function StaggerItem({
  children,
  className = '',
  yOffset = 28,
  ...rest
}: StaggerItemProps) {
  return (
    <motion.div
      variants={{
        hidden: { opacity: 0, y: yOffset, scale: 0.97 },
        visible: {
          opacity: 1,
          y: 0,
          scale: 1,
          transition: { duration: 0.54, ease: EASE_OUT_EXPO },
        },
      }}
      className={className}
      {...rest}
    >
      {children}
    </motion.div>
  );
}

interface HighlightSweepProps {
  children: React.ReactNode;
  color: string;
  delay?: number;
  className?: string;
  inViewOnly?: boolean;
}

/**
 * BriefReady's signature marker-pen sweep effect.
 * Sweeps a highlighter stroke smoothly from left to right using transform: scaleX.
 */
export function HighlightSweep({
  children,
  color,
  delay = 0.25,
  className = '',
  inViewOnly = true,
}: HighlightSweepProps) {
  return (
    <span className={`relative inline-block px-1 ${className}`}>
      <motion.span
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 bottom-[2px] top-[12%] -z-0 origin-left rounded-[3px]"
        style={{ backgroundColor: color }}
        initial={{ scaleX: 0 }}
        animate={inViewOnly ? undefined : { scaleX: 1 }}
        whileInView={inViewOnly ? { scaleX: 1 } : undefined}
        viewport={{ once: true, amount: 0.6 }}
        transition={{ duration: 0.55, delay, ease: EASE_OUT_EXPO }}
      />
      <span className="relative z-10">{children}</span>
    </span>
  );
}

interface CountUpNumberProps {
  value: number;
  suffix?: string;
  prefix?: string;
  durationMs?: number;
  className?: string;
}

/**
 * Scroll-triggered tabular numeral counter.
 */
export function CountUpNumber({
  value,
  suffix = '',
  prefix = '',
  durationMs = 900,
  className = '',
}: CountUpNumberProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const inView = useInView(ref, { once: true, amount: 0.5 });
  const [display, setDisplay] = useState(0);

  useEffect(() => {
    if (!inView) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (prefersReduced) {
      setDisplay(value);
      return;
    }

    let rafId = 0;
    let start: number | null = null;

    const step = (ts: number) => {
      if (start === null) start = ts;
      const progress = Math.min((ts - start) / durationMs, 1);
      const eased = 1 - Math.pow(1 - progress, 3);
      setDisplay(Math.round(value * eased));
      if (progress < 1) {
        rafId = requestAnimationFrame(step);
      }
    };

    rafId = requestAnimationFrame(step);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value, durationMs]);

  return (
    <span ref={ref} className={`tabular-nums ${className}`}>
      {prefix}
      {display}
      {suffix}
    </span>
  );
}

interface ParallaxContainerProps {
  children: React.ReactNode;
  offset?: number;
  rotateRange?: [number, number];
  className?: string;
}

/**
 * Smooth scroll-linked vertical and subtle tilt parallax container.
 */
export function ParallaxContainer({
  children,
  offset = 34,
  rotateRange = [-1.6, 0.8],
  className = '',
}: ParallaxContainerProps) {
  const ref = useRef<HTMLDivElement>(null);
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start end', 'end start'],
  });

  const y = useTransform(scrollYProgress, [0, 1], [offset, -offset]);
  const rotate = useTransform(scrollYProgress, [0, 1], rotateRange);

  return (
    <motion.div ref={ref} style={{ y, rotate }} className={className}>
      {children}
    </motion.div>
  );
}
