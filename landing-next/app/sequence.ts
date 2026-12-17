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
    '(min-width:768px) and (min-height:420px) and (prefers-reduced-motion:no-preference)',
    () => {
      const lenis = new Lenis({ duration: 0.85, anchors: true })
      const tick = (time: number) => lenis.raf(time * 1000)
      gsap.ticker.add(tick)
      lenis.on('scroll', ScrollTrigger.update)
      const q = gsap.utils.selector(root)
      const section = root.querySelector<HTMLElement>('#categorias')!
      const track = section.querySelector<HTMLElement>('.model-track')!
      const count = track.childElementCount
      const opening = root.querySelector<HTMLElement>('.opening')!
      opening.classList.add('rearrange')
      section.classList.add('scroll-models')
      animateMosaic(opening)
      const intro = opening.querySelector<HTMLElement>('.intro')!
      const art = intro.querySelector<HTMLElement>('.hero-art')!
      if (!window.location.hash && window.scrollY === 0) {
        gsap.from(intro.querySelectorAll('h1 > span'), {
          y: 18,
          opacity: 0,
          duration: 0.55,
          ease: 'power3.out',
          stagger: 0.07,
        })
        gsap.from(art, {
          scale: 0.95,
          opacity: 0,
          duration: 0.65,
          ease: 'power3.out',
        })
        gsap.from(intro.querySelectorAll('.hero-pin'), {
          scale: 0.65,
          opacity: 0,
          duration: 0.28,
          ease: 'power3.out',
          stagger: 0.06,
          delay: 0.38,
        })
      }
      const moveX = gsap.quickTo(art, 'x', {
        duration: 0.45,
        ease: 'power3.out',
      })
      const moveY = gsap.quickTo(art, 'y', {
        duration: 0.45,
        ease: 'power3.out',
      })
      const follow = (event: PointerEvent) => {
        if (event.pointerType !== 'mouse') return
        const rect = intro.getBoundingClientRect()
        moveX((event.clientX / rect.width - 0.5) * 16)
        moveY(((event.clientY - rect.top) / rect.height - 0.5) * 10)
      }
      const reset = () => {
        moveX(0)
        moveY(0)
      }
      intro.addEventListener('pointermove', follow)
      intro.addEventListener('pointerleave', reset)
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
      const simulator = root.querySelector<HTMLElement>('#processo')!
      const editor = simulator.querySelector<HTMLElement>('.studio-panel')!
      const result = root.querySelector<HTMLElement>('#resultado')!
      const panel = result.querySelector<HTMLElement>('.result-panel')!
      const sheet = simulator.querySelector<HTMLElement>('.sheet')!
      const card = section.querySelector<HTMLElement>('.model-transfer')!
      const stage = section.querySelector<HTMLElement>('.model-stage')!
      // The card and simulator share document coordinates, even during reverse scroll.
      const destination = () => {
        const target = sheet.getBoundingClientRect()
        const origin = section.getBoundingClientRect()
        return {
          x:
            target.left +
            target.width / 2 -
            origin.right +
            card.offsetWidth / 2,
          y:
            target.top -
            editor.getBoundingClientRect().top +
            simulator.getBoundingClientRect().top +
            target.height / 2 -
            origin.bottom +
            card.offsetHeight / 2,
          scale: Math.min(
            target.width / card.offsetWidth,
            target.height / card.offsetHeight,
          ),
        }
      }
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: simulator,
            start: 'top bottom',
            end: 'top top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
        .to(card, { opacity: 1, duration: 0.005 }, 0)
        .to(track, { opacity: 0, duration: 0.005 }, 0)
        .to(q('.sample .cta'), { opacity: 0, duration: 0.13 }, 0)
        .to(stage, { opacity: 0, yPercent: -12, duration: 0.42 }, 0)
        .to(
          card,
          {
            scale: 0.44,
            rotation: 10,
            xPercent: -11,
            borderRadius: 20,
            duration: 0.4,
            ease: 'power1.out',
          },
          0,
        )
        .to(
          card,
          {
            xPercent: 0,
            x: () => destination().x,
            rotation: 0,
            scale: () => destination().scale,
            duration: 0.48,
            ease: 'power2.inOut',
          },
          0.4,
        )
        .to(card, { y: () => destination().y, duration: 0.8 }, 0)
        .from(
          q('#processo h2'),
          { xPercent: -6, opacity: 0, duration: 0.32 },
          0.21,
        )
        .to(card, { opacity: 0, duration: 0.18 }, 0.73)
        .from(
          q('.sheet .proof'),
          { opacity: 0, scale: 0.92, duration: 0.22 },
          0.78,
        )
      const slot = root.querySelector<HTMLElement>('.slot')!
      const paper = slot.querySelector<HTMLElement>('.paper')!
      // Measure stationary parents so scroll and transforms never affect the path.
      const printPath = () => {
        const source = sheet.getBoundingClientRect()
        const output = slot.getBoundingClientRect()
        return {
          x: output.left + output.width / 2 - source.left - source.width / 2,
          // Both panels meet edge to edge while the label travels between them.
          y:
            editor.getBoundingClientRect().bottom -
            source.bottom +
            output.top -
            panel.getBoundingClientRect().top,
          scale: paper.getBoundingClientRect().width / source.width,
        }
      }
      gsap
        .timeline({
          defaults: { ease: 'none' },
          scrollTrigger: {
            trigger: result,
            start: 'top bottom',
            end: 'top top',
            scrub: true,
            invalidateOnRefresh: true,
          },
        })
        .to(q('.sheet i'), { opacity: 0, duration: 0.09 }, 0)
        .to(
          q('.transfer-window'),
          {
            y: () => printPath().y,
            x: () => printPath().x,
            scale: () => printPath().scale,
            duration: 0.54,
            ease: 'power1.inOut',
          },
          0,
        )
        .to(
          q('.transfer-window'),
          {
            rotation: -7,
            duration: 0.27,
            repeat: 1,
            yoyo: true,
            ease: 'sine.inOut',
          },
          0,
        )
        .to(q('.transfer-label'), { yPercent: 101, duration: 0.19 }, 0.54)
        .fromTo(
          q('.feed'),
          { yPercent: -101 },
          {
            yPercent: 0,
            duration: 0.27,
            ease: 'power1.out',
          },
          0.73,
        )

      const resize = new ResizeObserver(() => ScrollTrigger.refresh())
      resize.observe(sheet)
      resize.observe(slot)
      return () => {
        intro.removeEventListener('pointermove', follow)
        intro.removeEventListener('pointerleave', reset)
        resize.disconnect()
        jump.current = null
        opening.classList.remove('rearrange')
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

// Centres of the printed pieces in the hero, in fractions of the stage.
const origins = [
  [0.29, 0.76, -13],
  [0.47, 0.32, -6],
  [0.72, 0.54, 12],
  [0.27, 0.55, -12],
  [0.54, 0.61, 9],
  [0.73, 0.77, -8],
]

function animateMosaic(opening: HTMLElement) {
  const stage = opening.querySelector<HTMLElement>('.opening-stage')!
  const tiles = Array.from(
    opening.querySelectorAll<HTMLAnchorElement>('.strip a'),
  )
  const timeline = gsap.timeline({
    scrollTrigger: {
      trigger: opening,
      start: 'top top',
      end: () => '+=' + (opening.offsetHeight - stage.offsetHeight),
      scrub: true,
      invalidateOnRefresh: true,
    },
  })
  timeline
    .to(
      opening.querySelector('.caption'),
      { autoAlpha: 0, y: 12, duration: 0.16 },
      0,
    )
    .to(
      opening.querySelector('.hero-scene'),
      { autoAlpha: 0, scale: 0.96, duration: 0.28, ease: 'power1.inOut' },
      0.03,
    )
  tiles.forEach((tile, index) => {
    const [x, y, angle] = origins[index]
    const start = 0.05 + index * 0.022
    // Offset positions are independent of the transforms currently being scrubbed.
    timeline
      .fromTo(
        tile,
        {
          x: () =>
            stage.clientWidth * x - tile.offsetLeft - tile.offsetWidth / 2,
          y: () => stage.offsetHeight * (y - 1) + tile.offsetHeight / 2,
          skewX: 0,
          rotation: angle,
          scale: 0.48,
          autoAlpha: 0,
          borderRadius: 14,
        },
        {
          autoAlpha: 1,
          duration: 0.18,
          ease: 'power1.out',
        },
        start,
      )
      .to(
        tile,
        {
          x: 0,
          y: 0,
          rotation: 0,
          skewX: -15,
          borderRadius: 0,
          scale: 1,
          duration: 0.81,
          ease: 'power2.inOut',
        },
        start + 0.035,
      )
      .fromTo(
        tile.querySelector('.stock'),
        { skewX: 0 },
        { skewX: 15, duration: 0.81, ease: 'power2.inOut' },
        start + 0.035,
      )
  })
}
