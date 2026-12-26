import { useEffect, useRef } from "react"

type Particle = {
  x: number
  y: number
  vx: number
  vy: number
  radius: number
}

export function NeuralBackdrop() {
  const canvasRef = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = canvasRef.current
    const context = canvas?.getContext("2d")
    if (!canvas || !context) return

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)")
    const mobile = window.matchMedia("(max-width: 760px)")
    let width = 0
    let height = 0
    let frame = 0
    let particles: Particle[] = []
    let pointer = { x: -1000, y: -1000 }
    let active = !reducedMotion.matches && !mobile.matches

    const createParticles = () => {
      const count = Math.min(58, Math.max(24, Math.floor((width * height) / 24000)))
      particles = Array.from({ length: count }, (_, index) => {
        const seed = index + 1
        return {
          x: ((seed * 137.5) % 1000) / 1000 * width,
          y: ((seed * 263.1) % 1000) / 1000 * height,
          vx: Math.sin(seed * 12.3) * 0.12,
          vy: Math.cos(seed * 8.7) * 0.12,
          radius: 1 + (seed % 3) * 0.35,
        }
      })
    }

    const resize = () => {
      const rect = canvas.getBoundingClientRect()
      const ratio = Math.min(window.devicePixelRatio || 1, 2)
      width = rect.width
      height = rect.height
      canvas.width = Math.max(1, Math.floor(width * ratio))
      canvas.height = Math.max(1, Math.floor(height * ratio))
      context.setTransform(ratio, 0, 0, ratio, 0, 0)
      createParticles()
      if (!active) draw()
    }

    const draw = () => {
      context.clearRect(0, 0, width, height)

      const maxDistance = 145
      for (let i = 0; i < particles.length; i += 1) {
        const particle = particles[i]

        if (active) {
          particle.x += particle.vx
          particle.y += particle.vy

          if (particle.x < 0 || particle.x > width) particle.vx *= -1
          if (particle.y < 0 || particle.y > height) particle.vy *= -1
        }

        for (let j = i + 1; j < particles.length; j += 1) {
          const other = particles[j]
          const dx = particle.x - other.x
          const dy = particle.y - other.y
          const distance = Math.sqrt(dx * dx + dy * dy)

          if (distance < maxDistance) {
            context.beginPath()
            context.moveTo(particle.x, particle.y)
            context.lineTo(other.x, other.y)
            context.strokeStyle = `rgba(139, 117, 220, ${(1 - distance / maxDistance) * 0.13})`
            context.lineWidth = 0.7
            context.stroke()
          }
        }

        const pointerDistance = Math.hypot(
          particle.x - pointer.x,
          particle.y - pointer.y,
        )

        context.beginPath()
        context.arc(particle.x, particle.y, particle.radius, 0, Math.PI * 2)
        context.fillStyle = pointerDistance < 180
          ? "rgba(190, 170, 255, 0.75)"
          : "rgba(151, 132, 219, 0.38)"
        context.fill()
      }

      if (pointer.x >= 0 && pointer.y >= 0) {
        const glow = context.createRadialGradient(
          pointer.x, pointer.y, 0,
          pointer.x, pointer.y, 190,
        )
        glow.addColorStop(0, "rgba(126, 96, 220, 0.075)")
        glow.addColorStop(1, "rgba(126, 96, 220, 0)")
        context.fillStyle = glow
        context.fillRect(pointer.x - 190, pointer.y - 190, 380, 380)
      }
    }

    const animate = () => {
      draw()
      if (active) frame = window.requestAnimationFrame(animate)
    }

    const onPointerMove = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      pointer = {
        x: event.clientX - rect.left,
        y: event.clientY - rect.top,
      }
    }

    const onPointerLeave = () => {
      pointer = { x: -1000, y: -1000 }
    }

    const updateMotion = () => {
      active = !reducedMotion.matches && !mobile.matches
      window.cancelAnimationFrame(frame)
      if (active) {
        frame = window.requestAnimationFrame(animate)
      } else {
        draw()
      }
    }

    resize()
    updateMotion()

    window.addEventListener("resize", resize)
    window.addEventListener("pointermove", onPointerMove, { passive: true })
    window.addEventListener("pointerleave", onPointerLeave)
    reducedMotion.addEventListener("change", updateMotion)
    mobile.addEventListener("change", updateMotion)

    return () => {
      window.cancelAnimationFrame(frame)
      window.removeEventListener("resize", resize)
      window.removeEventListener("pointermove", onPointerMove)
      window.removeEventListener("pointerleave", onPointerLeave)
      reducedMotion.removeEventListener("change", updateMotion)
      mobile.removeEventListener("change", updateMotion)
    }
  }, [])

  return (
    <canvas
      ref={canvasRef}
      className="neural-backdrop"
      aria-hidden="true"
    />
  )
}