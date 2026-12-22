export const CATEGORIES = [
  { slug: "karnataka", name: "ಕರ್ನಾಟಕ (Karnataka)" },
  { slug: "desha", name: "ದೇಶ (India)" },
  { slug: "rajakeeya", name: "ರಾಜಕೀಯ (Politics)" },
  { slug: "world", name: "ವಿಶ್ವ (World)" },
  { slug: "business", name: "ವ್ಯಾಪಾರ (Business)" },
  { slug: "kreede", name: "ಕ್ರೀಡೆ (Sports)" },
  { slug: "cinema", name: "ಸಿನಿಮಾ / OTT (Entertainment)" },
  { slug: "tantrajnana", name: "ತಂತ್ರಜ್ಞಾನ / AI (Tech)" },
  { slug: "health", name: "ಆರೋಗ್ಯ (Health)" },
  { slug: "education", name: "ಶಿಕ್ಷಣ & ಉದ್ಯೋಗ (Education)" },
  { slug: "viral", name: "ವೈರಲ್ / Trends" },
  { slug: "regional", name: "ಪ್ರಾದೇಶಿಕ (Regional)" },
  { slug: "feature", name: "ವಿಶೇಷ (Features)" },
];

export function getCategoryLabel(slug) {
  return CATEGORIES.find((c) => c.slug === slug)?.name || slug;
}
