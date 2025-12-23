import React, { useState, useEffect, useRef } from 'react'

export default function SkillBar({ name, level, icon: Icon }) {
  const [width, setWidth] = useState(0)
  const [isVisible, setIsVisible] = useState(false)
  const barRef = useRef(null)

  // Animate skill bar when visible
  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setIsVisible(true)
        }
      },
      { threshold: 0.3 }
    )

    if (barRef.current) {
      observer.observe(barRef.current)
    }

    return () => observer.disconnect()
  }, [])

  useEffect(() => {
    if (isVisible) {
      const timer = setTimeout(() => {
        setWidth(level)
      }, 100)
      return () => clearTimeout(timer)
    }
  }, [isVisible, level])

  // Convert level to star rating (5 stars max)
  const starCount = Math.round((level / 100) * 5)

  return (
    <div ref={barRef} className="group">
      <div className="flex items-center justify-between mb-2">
        <div className="flex items-center gap-2">
          {Icon && <Icon className="w-4 h-4 text-primary" />}
          <span className="text-sm font-medium text-foreground">{name}</span>
        </div>
        <div className="flex gap-0.5">
          {[...Array(5)].map((_, i) => (
            <span
              key={i}
              className={`text-xs ${i < starCount ? 'text-primary' : 'text-border'}`}
            >
              ★
            </span>
          ))}
        </div>
      </div>
      <div className="h-1.5 bg-background rounded-full overflow-hidden">
        <div
          className="h-full bg-gradient-to-r from-primary to-neon rounded-full transition-all duration-1000 ease-out"
          style={{ width: `${width}%` }}
        />
      </div>
    </div>
  )
}
