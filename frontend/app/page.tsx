"use client"

import Link from "next/link"
import { useState, useEffect, useRef } from "react"
import { TypingAnimation } from "@/components/typing-animation"
import { StateOutline } from "@/components/state-outline"

const REGIONS = [
  {
    id: "DOMI",
    name: "Dominion Energy",
    state: "virginia" as const,
    stateName: "Virginia",
    description: "Home to the world's largest data center market in Northern Virginia.",
  },
  {
    id: "APS",
    name: "Arizona Public Service",
    state: "arizona" as const,
    stateName: "Arizona",
    description: "Rapid growth from semiconductor fabs and hyperscale facilities.",
  },
  {
    id: "ERCOT_NORTH",
    name: "ERCOT North",
    state: "texas" as const,
    stateName: "Texas",
    description: "Explosive demand from crypto mining and AI training centers.",
  },
  {
    id: "CISO_PGAE",
    name: "CAISO PG&E",
    state: "california" as const,
    stateName: "California",
    description: "Balancing renewable mandates with Silicon Valley compute demand.",
  },
]

export default function Home() {
  const [showSubtext, setShowSubtext] = useState(false)
  const containerRef = useRef<HTMLDivElement>(null)
  const isScrollingRef = useRef(false)
  const currentSectionRef = useRef(0)
  const totalSections = 4

  useEffect(() => {
    const container = containerRef.current
    if (!container) return

    let touchStartY = 0
    let lastScrollTime = 0
    const scrollCooldown = 800

    const scrollToSection = (index: number) => {
      if (index < 0 || index >= totalSections) return
      if (isScrollingRef.current) return
      
      isScrollingRef.current = true
      currentSectionRef.current = index
      
      const targetY = index * window.innerHeight
      container.scrollTo({
        top: targetY,
        behavior: "smooth"
      })
      
      setTimeout(() => {
        isScrollingRef.current = false
      }, scrollCooldown)
    }

    const handleWheel = (e: WheelEvent) => {
      e.preventDefault()
      
      const now = Date.now()
      if (now - lastScrollTime < scrollCooldown) return
      lastScrollTime = now
      
      if (e.deltaY > 0) {
        scrollToSection(currentSectionRef.current + 1)
      } else if (e.deltaY < 0) {
        scrollToSection(currentSectionRef.current - 1)
      }
    }

    const handleTouchStart = (e: TouchEvent) => {
      touchStartY = e.touches[0].clientY
    }

    const handleTouchEnd = (e: TouchEvent) => {
      const touchEndY = e.changedTouches[0].clientY
      const deltaY = touchStartY - touchEndY
      
      const now = Date.now()
      if (now - lastScrollTime < scrollCooldown) return
      lastScrollTime = now
      
      if (Math.abs(deltaY) > 50) {
        if (deltaY > 0) {
          scrollToSection(currentSectionRef.current + 1)
        } else {
          scrollToSection(currentSectionRef.current - 1)
        }
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      const now = Date.now()
      if (now - lastScrollTime < scrollCooldown) return
      
      if (e.key === "ArrowDown" || e.key === "PageDown") {
        e.preventDefault()
        lastScrollTime = now
        scrollToSection(currentSectionRef.current + 1)
      } else if (e.key === "ArrowUp" || e.key === "PageUp") {
        e.preventDefault()
        lastScrollTime = now
        scrollToSection(currentSectionRef.current - 1)
      }
    }

    container.addEventListener("wheel", handleWheel, { passive: false })
    container.addEventListener("touchstart", handleTouchStart, { passive: true })
    container.addEventListener("touchend", handleTouchEnd, { passive: true })
    window.addEventListener("keydown", handleKeyDown)

    return () => {
      container.removeEventListener("wheel", handleWheel)
      container.removeEventListener("touchstart", handleTouchStart)
      container.removeEventListener("touchend", handleTouchEnd)
      window.removeEventListener("keydown", handleKeyDown)
    }
  }, [])

  return (
    <div 
      ref={containerRef}
      className="bg-zinc-300 grid-backdrop h-screen overflow-hidden"
    >
      {/* myGrid Logo - Top Left */}
      <div className="fixed top-6 left-6 z-20">
        <span className="font-mono text-lg font-bold tracking-tight text-emerald-900">
          myGrid
        </span>
      </div>

      {/* Section 1: Hero - myGrid typing animation */}
      <section className="h-screen flex flex-col items-center justify-center px-6">
        <div className="text-center">
          <h1 className="font-mono text-7xl md:text-8xl lg:text-[10rem] font-bold text-emerald-900 tracking-tight mb-8">
            <TypingAnimation 
              text="myGrid" 
              speed={120} 
              delay={300}
              onComplete={() => setShowSubtext(true)}
            />
          </h1>
          <div className="h-16 md:h-20 flex items-center justify-center">
            {showSubtext && (
              <p className="font-mono text-emerald-800/70 text-base md:text-xl lg:text-2xl tracking-wide">
                <TypingAnimation 
                  text="Grid-Aware AI for the Data Center Era" 
                  speed={40} 
                  delay={200}
                />
              </p>
            )}
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
          <svg
            className="w-6 h-6 text-emerald-700"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 14l-7 7m0 0l-7-7m7 7V3"
            />
          </svg>
        </div>
      </section>

      {/* Section 2: Tesla Quote */}
      <section className="h-screen flex flex-col items-center justify-center px-6">
        <div className="max-w-4xl mx-auto text-center">
          <div className="mb-12">
            <svg
              className="w-16 h-16 text-emerald-700/40 mx-auto mb-8"
              fill="currentColor"
              viewBox="0 0 24 24"
            >
              <path d="M14.017 21v-7.391c0-5.704 3.731-9.57 8.983-10.609l.995 2.151c-2.432.917-3.995 3.638-3.995 5.849h4v10h-9.983zm-14.017 0v-7.391c0-5.704 3.748-9.57 9-10.609l.996 2.151c-2.433.917-3.996 3.638-3.996 5.849h3.983v10h-9.983z" />
            </svg>
            <blockquote className="font-serif text-3xl md:text-4xl lg:text-5xl text-emerald-900 leading-relaxed mb-8 italic">
              If you want to find the secrets of the universe, think in terms of energy, frequency and vibration.
            </blockquote>
            <cite className="font-mono text-lg md:text-xl text-emerald-800/70 not-italic">
              — Nikola Tesla
            </cite>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
          <svg
            className="w-6 h-6 text-emerald-700"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 14l-7 7m0 0l-7-7m7 7V3"
            />
          </svg>
        </div>
      </section>

      {/* Section 3: About myGrid & Regions */}
      <section className="h-screen flex flex-col items-center justify-center px-6 py-12">
        <div className="max-w-6xl mx-auto w-full">
          {/* About myGrid */}
          <div className="text-center mb-16">
            <h2 className="font-mono text-3xl md:text-4xl lg:text-5xl font-bold text-emerald-900 mb-6">
              What is myGrid?
            </h2>
            <p className="font-sans text-lg md:text-xl text-emerald-800/80 max-w-4xl mx-auto leading-relaxed">
              myGrid uses AI to monitor power grids in real-time, forecast energy demand, 
              and help data centers optimize their consumption. For grid operators, we provide 
              live telemetry and automated recommendations. For policymakers, we translate 
              complex grid data into clear briefings and actionable policy options.
            </p>
          </div>

          {/* Four Regions in State Outlines */}
          <div>
            <h3 className="font-mono text-xl md:text-2xl font-bold text-emerald-900 text-center mb-10">
              Four Critical Grid Regions
            </h3>
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 md:gap-6">
              {REGIONS.map((region) => (
                <StateOutline
                  key={region.id}
                  state={region.state}
                  className="h-48 md:h-56 lg:h-64"
                >
                  <span className="font-mono text-xs font-bold text-emerald-700 mb-1">
                    {region.id}
                  </span>
                  <span className="font-mono text-sm md:text-base font-bold text-emerald-900 mb-1">
                    {region.stateName}
                  </span>
                  <span className="text-xs md:text-sm text-emerald-800/70 leading-snug">
                    {region.description}
                  </span>
                </StateOutline>
              ))}
            </div>
          </div>
        </div>

        {/* Scroll Indicator */}
        <div className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce">
          <svg
            className="w-6 h-6 text-emerald-700"
            fill="none"
            stroke="currentColor"
            viewBox="0 0 24 24"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth={2}
              d="M19 14l-7 7m0 0l-7-7m7 7V3"
            />
          </svg>
        </div>
      </section>

      {/* Section 4: Dashboard Cards - Full Height with Tall Vertical Cards */}
      <section className="h-screen flex items-center justify-center px-6 py-16">
        <div className="flex flex-col md:flex-row gap-8 max-w-7xl w-full h-[80vh]">
          {/* Operator Dashboard Card */}
          <Link
            href="/operator"
            className="group flex-1 bg-zinc-200/80 border-2 border-emerald-800/30 p-8 md:p-12 flex flex-col transition-all duration-300 hover:border-emerald-700 hover:scale-[1.02] hover:shadow-2xl hover:shadow-emerald-900/20 relative overflow-hidden"
          >
            {/* Corner Icon */}
            <div className="absolute top-6 right-6 w-14 h-14 bg-zinc-300 flex items-center justify-center border border-emerald-800/30 group-hover:border-emerald-700 transition-colors">
              <svg
                className="w-7 h-7 text-emerald-800 group-hover:text-emerald-600 transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z"
                />
              </svg>
            </div>

            <div className="flex items-center gap-3 mb-8">
              <div className="w-3 h-3 bg-emerald-700 rounded-full" />
              <span className="font-mono text-xs uppercase tracking-wider text-emerald-800/60">
                Real-time Operations
              </span>
            </div>
            
            <h2 className="font-mono text-4xl md:text-5xl lg:text-6xl font-bold text-emerald-900 mb-6 group-hover:text-emerald-700 transition-colors leading-tight">
              OPERATOR<br />DASHBOARD
            </h2>
            
            <p className="text-emerald-800/70 text-lg leading-relaxed mb-auto max-w-md">
              Live grid telemetry, load forecasts, automated recommendations, and decision logging for grid operators.
            </p>
            
            <div className="flex items-center gap-2 font-mono text-sm text-emerald-800 uppercase tracking-wider mt-8 group-hover:text-emerald-600 transition-colors">
              <span>Start Using</span>
              <svg
                className="w-5 h-5 group-hover:translate-x-2 transition-transform duration-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          </Link>

          {/* Policy Dashboard Card */}
          <Link
            href="/policy"
            className="group flex-1 bg-zinc-200/80 border-2 border-emerald-800/30 p-8 md:p-12 flex flex-col transition-all duration-300 hover:border-emerald-700 hover:scale-[1.02] hover:shadow-2xl hover:shadow-emerald-900/20 relative overflow-hidden"
          >
            {/* Corner Icon */}
            <div className="absolute top-6 right-6 w-14 h-14 bg-zinc-300 flex items-center justify-center border border-emerald-800/30 group-hover:border-emerald-700 transition-colors">
              <svg
                className="w-7 h-7 text-emerald-800 group-hover:text-emerald-600 transition-colors"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={1.5}
                  d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z"
                />
              </svg>
            </div>

            <div className="flex items-center gap-3 mb-8">
              <div className="w-3 h-3 bg-emerald-700 rounded-full" />
              <span className="font-mono text-xs uppercase tracking-wider text-emerald-800/60">
                Policy Intelligence
              </span>
            </div>
            
            <h2 className="font-mono text-4xl md:text-5xl lg:text-6xl font-bold text-emerald-900 mb-6 group-hover:text-emerald-700 transition-colors leading-tight">
              POLICY<br />DASHBOARD
            </h2>
            
            <p className="text-emerald-800/70 text-lg leading-relaxed mb-auto max-w-md">
              Plain-language grid briefings, constituent impact analysis, and policy option summaries for decision makers.
            </p>
            
            <div className="flex items-center gap-2 font-mono text-sm text-emerald-800 uppercase tracking-wider mt-8 group-hover:text-emerald-600 transition-colors">
              <span>Start Using</span>
              <svg
                className="w-5 h-5 group-hover:translate-x-2 transition-transform duration-300"
                fill="none"
                stroke="currentColor"
                viewBox="0 0 24 24"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M9 5l7 7-7 7"
                />
              </svg>
            </div>
          </Link>
        </div>
      </section>
    </div>
  )
}
