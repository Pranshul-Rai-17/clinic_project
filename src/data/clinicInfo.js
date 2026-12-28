import doctorPhoto from '../assets/dr-pramod-rai.jpg'

export const doctor = {
  name: 'Dr. Pramod Kumar Rai',
  credentials: 'M.S., M.Ch. (Urology)',
  specialty: 'Consultant Urologist',
  photo: doctorPhoto,

  // Structured facts used on the About page and the Home page profile card.
  // Sourced only from what was explicitly provided — nothing invented.
  qualifications: ['MBBS', 'MS', 'M.Ch. (Urology) – AIIMS, New Delhi'],
  qualificationsShort: 'MBBS | MS | M.Ch. (Urology)',
  institute: 'AIIMS, New Delhi',
  specializations: [
    'Urologist',
    'Andrologist',
    'Laparoscopic Surgeon',
    'Transplant Surgeon',
  ],
  hospital: {
    name: 'Jawaharlal Nehru Hospital (JLN)',
    location: 'Sector 9, Bhilai',
  },
}

export const clinic = {
  name: 'Dr. Pramod Kumar Rai — Urology Clinic',
  addressLines: ['Lily 416', 'Talpuri A Block', 'Bhilai, Chhattisgarh'],
  phone: '+918770576542',
  phoneDisplay: '+91 87705 76542',
}

export const timings = [
  {
    days: 'Monday – Saturday',
    slots: ['7:30 – 8:30 AM', '8:00 – 9:00 PM'],
  },
  {
    days: 'Sunday',
    slots: ['8:00 – 10:00 AM'],
  },
]

export const services = [
  {
    title: 'Kidney Stone Care',
    description:
      'Diagnosis and management of renal and ureteric stones, from medical therapy to advanced stone-removal procedures.',
  },
  {
    title: 'Prostate Health',
    description:
      'Evaluation and treatment of BPH and prostate concerns, with a focus on long-term urinary comfort.',
  },
  {
    title: "Men's Urological Health",
    description:
      'Confidential consultation for infertility, sexual health, and reconstructive urological concerns.',
  },
  {
    title: 'Urinary Tract Disorders',
    description:
      'Care for infections, incontinence, and structural conditions across the urinary tract.',
  },
  {
    title: 'Uro-Oncology',
    description:
      'Screening and coordinated treatment planning for cancers of the kidney, bladder, and prostate.',
  },
  {
    title: 'Pediatric Urology',
    description:
      'Gentle, precise care for congenital and developmental urological conditions in children.',
  },
]

export const faqs = [
  {
    question: 'What conditions does a urologist treat?',
    answer:
      'A urologist treats conditions affecting the kidneys, bladder, and urinary tract, along with male reproductive health concerns — including kidney stones, UTIs, prostate disorders, infertility, erectile dysfunction, incontinence, and hematuria.',
  },
  {
    question: 'Do I need an appointment before visiting?',
    answer:
      'Booking ahead is recommended so your slot is confirmed and wait times are minimized, but walk-ins are welcome within clinic hours based on availability.',
  },
  {
    question: 'What should I bring to my consultation?',
    answer:
      'Bring any previous prescriptions, scan or lab reports, a list of current medications, and a note of your symptoms and when they started.',
  },
  {
    question: 'What are the clinic timings?',
    answer:
      'Monday to Saturday: 7:30–8:30 AM and 8:00–9:00 PM. Sunday: 8:00–10:00 AM.',
  },
  {
    question: 'Are follow-up consultations available?',
    answer:
      'Yes. Follow-up consultations are available for patients already under treatment, to review progress and adjust care as needed.',
  },
  {
    question: 'How can I contact the clinic?',
    answer:
      'Call the clinic directly during clinic hours, or request an appointment using the booking form on this website.',
  },
]

export const beforeVisitTips = [
  'Carry previous prescriptions, if available.',
  'Bring previous investigation reports or scans.',
  'Carry a list of current medications.',
  'Arrive 10–15 minutes before your appointment.',
  'Contact the clinic in advance if you need to cancel or reschedule.',
  'Carry a valid phone number for appointment confirmation.',
]
