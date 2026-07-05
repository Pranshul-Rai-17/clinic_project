import { useState } from 'react'
import { motion } from 'framer-motion'
import { Expand, Cross } from 'lucide-react'
import SectionTitle from '../components/SectionTitle.jsx'
import GalleryLightbox from '../components/GalleryLightbox.jsx'
import useDocumentMeta from '../hooks/useDocumentMeta.js'
import { galleryImages } from '../data/clinicInfo.js'

export default function Gallery() {
  useDocumentMeta({
    title: 'Clinic Gallery',
    description:
      "A look inside Dr. Pramod Kumar Rai's urology clinic in Talpuri, Bhilai — reception, consultation rooms, and facilities.",
    path: '/gallery',
  })

  const [activeIndex, setActiveIndex] = useState(null)

  return (
    <>
      <section className="relative overflow-hidden bg-clinic-fog">
        <div className="pointer-events-none absolute -top-20 -right-24 opacity-[0.05] rotate-12 hidden md:block">
          <Cross size={380} strokeWidth={1} className="text-clinic-navy" />
        </div>
        <div className="container-clinic relative py-16 md:py-24">
          <SectionTitle
            eyebrow="Take a Look Inside"
            title="The clinic, in pictures"
            subtitle="A quick look at the reception, consultation rooms, and facilities before you visit. Tap any photo to view it larger."
            align="left"
          />
        </div>
      </section>

      <section className="bg-white">
        <div className="container-clinic py-16 md:py-24">
          <div className="columns-1 sm:columns-2 lg:columns-3 gap-6 [column-fill:_balance]">
            {galleryImages.map((image, i) => (
              <motion.button
                key={image.id}
                type="button"
                onClick={() => setActiveIndex(i)}
                aria-label={`View larger image: ${image.caption}`}
                initial={{ opacity: 0, y: 24 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.5, delay: (i % 4) * 0.08, ease: 'easeOut' }}
                whileHover={{ y: -4 }}
                className="group relative mb-6 w-full break-inside-avoid rounded-clinic overflow-hidden shadow-card hover:shadow-floating transition-shadow duration-300 focus-visible:outline-2 focus-visible:outline-clinic-teal focus-visible:outline-offset-2"
              >
                <img
                  src={image.src}
                  alt={image.alt}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-auto block transition-transform duration-500 group-hover:scale-105"
                />
                <div className="absolute inset-0 bg-clinic-navy/0 group-hover:bg-clinic-navy/30 transition-colors duration-300 flex items-end justify-between p-4">
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 text-white text-sm font-label font-medium">
                    {image.caption}
                  </span>
                  <span className="opacity-0 group-hover:opacity-100 transition-opacity duration-300 w-9 h-9 rounded-full bg-white/20 backdrop-blur-sm flex items-center justify-center text-white shrink-0">
                    <Expand size={16} />
                  </span>
                </div>
              </motion.button>
            ))}
          </div>

          <p className="text-xs text-clinic-ink/40 mt-10 text-center">
            Placeholder photos shown for layout purposes — real clinic photography to be added.
          </p>
        </div>
      </section>

      <GalleryLightbox
        images={galleryImages}
        activeIndex={activeIndex}
        onClose={() => setActiveIndex(null)}
        onNavigate={setActiveIndex}
      />
    </>
  )
}
