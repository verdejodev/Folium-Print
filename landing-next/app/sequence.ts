import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

export function mountSequence(root: HTMLElement) {
  gsap.registerPlugin(ScrollTrigger)
  const media = gsap.matchMedia()
  media.add(
    '(min-width:768px) and (prefers-reduced-motion:no-preference)',
    () => {
      const lenis = new Lenis({ duration: 0.85, anchors: true })
      const tick = (time: number) => lenis.raf(time * 1000)
      gsap.ticker.add(tick)
      lenis.on('scroll', ScrollTrigger.update)
      const q = gsap.utils.selector(root)
      gsap
        .timeline({
          scrollTrigger: {
            trigger: q('.intro')[0],
            start: 'top top',
            end: 'bottom top',
            scrub: true,
          },
        })
        .to(q('.hero-photo'), { yPercent: 2, scale: 1.04, ease: 'none' }, 0)
        .fromTo(q('.strip'), { xPercent: -5 }, { xPercent: 0, ease: 'none' }, 0)
      gsap.from(q('.feed'), {
        yPercent: -94,
        ease: 'none',
        scrollTrigger: {
          trigger: q('.printer')[0],
          start: 'top 82%',
          end: 'center 59%',
          scrub: 0.22,
        },
      })
      return () => {
        gsap.ticker.remove(tick)
        lenis.destroy()
      }
    },
    root,
  )
  return () => media.revert()
}
