"use client"

import { useState, useEffect, useRef, useCallback } from "react"

interface TypingAnimationProps {
  text: string
  className?: string
  delay?: number
  speed?: number
  onComplete?: () => void
}

export function TypingAnimation({
  text,
  className = "",
  delay = 0,
  speed = 100,
  onComplete,
}: TypingAnimationProps) {
  const [displayedText, setDisplayedText] = useState("")
  const [isTyping, setIsTyping] = useState(false)
  const [isComplete, setIsComplete] = useState(false)
  const indexRef = useRef(0)
  const intervalRef = useRef<NodeJS.Timeout | null>(null)
  const timeoutRef = useRef<NodeJS.Timeout | null>(null)
  const mountedRef = useRef(true)
  
  const handleComplete = useCallback(() => {
    if (onComplete) {
      onComplete()
    }
  }, [onComplete])

  useEffect(() => {
    mountedRef.current = true
    indexRef.current = 0
    setDisplayedText("")
    setIsTyping(false)
    setIsComplete(false)

    timeoutRef.current = setTimeout(() => {
      if (!mountedRef.current) return
      setIsTyping(true)
      
      intervalRef.current = setInterval(() => {
        if (!mountedRef.current) return
        
        if (indexRef.current < text.length) {
          indexRef.current++
          setDisplayedText(text.slice(0, indexRef.current))
        } else {
          if (intervalRef.current) {
            clearInterval(intervalRef.current)
            intervalRef.current = null
          }
          setIsTyping(false)
          setIsComplete(true)
          handleComplete()
        }
      }, speed)
    }, delay)

    return () => {
      mountedRef.current = false
      if (timeoutRef.current) {
        clearTimeout(timeoutRef.current)
      }
      if (intervalRef.current) {
        clearInterval(intervalRef.current)
      }
    }
  }, [text, delay, speed, handleComplete])

  return (
    <span className={className}>
      {displayedText}
      {isTyping && (
        <span className="animate-pulse ml-0.5">|</span>
      )}
    </span>
  )
}
