import { useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { X, ChevronLeft, ChevronRight } from 'lucide-react'

/**
 * Full-screen image viewer. Controlled by `activeIndex` (null = closed).
 * Supports Escape to close and Left/Right arrow keys to navigate.
 */
export default function GalleryLightbox({ images, activeIndex, onClose, onNavigate }) {
  const closeButtonRef = useRef(null)
  const isOpen = activeIndex !== null

  useEffect(() => {
    if (!isOpen) return undefined

    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose()
      if (e.key === 'ArrowRight') onNavigate((activeIndex + 1) % images.length)
      if (e.key === 'ArrowLeft') onNavigate((activeIndex - 1 + images.length) % images.length)
    }

    document.addEventListener('keydown', onKeyDown)
    document.body.style.overflow = 'hidden'
    closeButtonRef.current?.focus()

    return () => {
      document.removeEventListener('keydown', onKeyDown)
      document.body.style.overflow = ''
    }
  }, [isOpen, activeIndex, images.length, onClose, onNavigate])

  if (!isOpen) return null
  const image = images[activeIndex]

  return (
    <AnimatePresence>
      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: 0.25 }}
        role="dialog"
        aria-modal="true"
        aria-label={image.caption}
        className="fixed inset-0 z-[100] bg-clinic-navy/90 backdrop-blur-sm flex items-center justify-center px-4 md:px-16"
        onClick={onClose}
      >
        <button
          ref={closeButtonRef}
          type="button"
          onClick={onClose}
          aria-label="Close image viewer"
          className="absolute top-5 right-5 md:top-8 md:right-8 w-11 h-11 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-colors focus-visible:outline-2 focus-visible:outline-clinic-sky focus-visible:outline-offset-2"
        >
          <X size={20} />
        </button>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onNavigate((activeIndex - 1 + images.length) % images.length)
          }}
          aria-label="Previous image"
          className="absolute left-3 md:left-8 w-11 h-11 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-colors focus-visible:outline-2 focus-visible:outline-clinic-sky focus-visible:outline-offset-2"
        >
          <ChevronLeft size={20} />
        </button>

        <motion.figure
          key={image.id}
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.3, ease: 'easeOut' }}
          onClick={(e) => e.stopPropagation()}
          className="max-w-2xl w-full"
        >
          <img
            src={image.src}
            alt={image.alt}
            className="w-full max-h-[70vh] object-contain rounded-2xl shadow-floating mx-auto"
          />
          <figcaption className="text-center text-white/80 text-sm mt-4">
            {image.caption}
          </figcaption>
        </motion.figure>

        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation()
            onNavigate((activeIndex + 1) % images.length)
          }}
          aria-label="Next image"
          className="absolute right-3 md:right-8 w-11 h-11 rounded-full bg-white/10 border border-white/20 flex items-center justify-center text-white hover:bg-white/20 transition-colors focus-visible:outline-2 focus-visible:outline-clinic-sky focus-visible:outline-offset-2"
        >
          <ChevronRight size={20} />
        </button>
      </motion.div>
    </AnimatePresence>
  )
}
