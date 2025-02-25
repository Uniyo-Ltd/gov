declare module 'react-intersection-observer' {
  export interface UseInViewHookResponse {
    ref: (node?: Element | null) => void;
    inView: boolean;
    entry?: IntersectionObserverEntry;
  }

  export interface UseInViewHookOptions {
    threshold?: number | number[];
    root?: Element | null;
    rootMargin?: string;
    triggerOnce?: boolean;
    skip?: boolean;
    initialInView?: boolean;
    fallbackInView?: boolean;
    trackVisibility?: boolean;
    delay?: number;
  }

  export function useInView(options?: UseInViewHookOptions): UseInViewHookResponse;
} 