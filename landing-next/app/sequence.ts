import gsap from 'gsap'
import { ScrollTrigger } from 'gsap/ScrollTrigger'
import Lenis from 'lenis'

export function mountSequence(
  root: HTMLElement,
  preview: (index: number) => void,
  jump: { current: ((index: number) => void) | null },
) {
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
      const section = root.querySelector<HTMLElement>('#categorias')!
      const track = section.querySelector<HTMLElement>('.model-track')!
      const count = track.childElementCount
      section.classList.add('scroll-models')
      preview(0)
      let current = -1
      const passage = ScrollTrigger.create({
        trigger: section,
        start: 'top top',
        end: 'bottom bottom',
        onUpdate: ({ progress }) => {
          // Hold each image before sliding to the next one.
          const position = progress * count
          const step = Math.min(count - 1, Math.floor(position))
          const blend = gsap.utils.clamp(0, 1, (position - step - 0.45) / 0.55)
          const offset = Math.min(
            count - 1,
            step + blend * blend * (3 - 2 * blend),
          )
          track.style.transform = 'translateY(' + -100 * offset + '%)'
          const next = Math.round(offset)
          if (current !== next) {
            current = next
            preview(next)
          }
        },
      })
      jump.current = (index) => {
        const target =
          passage.start +
          ((index + 0.2) / count) * (passage.end - passage.start)
        lenis.scrollTo(target, { immediate: true })
        preview(index)
      }
      lenis.resize()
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
        jump.current = null
        section.classList.remove('scroll-models')
        track.style.removeProperty('transform')
        gsap.ticker.remove(tick)
        lenis.destroy()
      }
    },
    root,
  )
  return () => media.revert()
}
