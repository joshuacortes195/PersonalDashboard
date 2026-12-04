import gsap from 'gsap'
import { SplitText } from 'gsap/SplitText'
import { useGSAP } from '@gsap/react'

// turns on the gsap plugins once for the whole app
gsap.registerPlugin(SplitText, useGSAP)

// true when the visitor asked for less motion
export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

// the same snappy ease-out the css uses
export const EASE = 'power3.out'

export { gsap, SplitText, useGSAP }
