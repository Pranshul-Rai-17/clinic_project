import doctorPhoto from '../assets/dr-pramod-rai.jpg'

export const doctor = {
  name: 'Dr. Pramod Kumar Rai',
  credentials: 'M.S., M.Ch. (Urology)',
  specialty: 'Consultant Urologist',
  photo: doctorPhoto,

  // Structured facts used on the About page and the Home page profile card.
  // Sourced only from what was explicitly provided — nothing invented.
  qualificationsShort: 'MBBS | MS | M.Ch. (Urology)',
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

export const beforeVisitTips = [
  'Carry previous prescriptions, if available.',
  'Bring previous investigation reports or scans.',
  'Carry a list of current medications.',
  'Arrive 10–15 minutes before your appointment.',
  'Contact the clinic in advance if you need to cancel or reschedule.',
  'Carry a valid phone number for appointment confirmation.',
]
