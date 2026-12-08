export const EDITIONS = {
  Khargone: { city: "Khargone", weather: "27°C, Clear" },
  Sendhwa: { city: "Sendhwa", weather: "26°C, Clear" },
  Barwani: { city: "Barwani", weather: "28°C, Clear" },
  Khandwa: { city: "Khandwa", weather: "27°C, Light Breeze" },
  Burhanpur: { city: "Burhanpur", weather: "28°C, Clear" }
};

export const NAV_CATEGORIES = [
  { id: "home", labelEn: "Home", labelHi: "मुख्य पृष्ठ" },
  { id: "निमाड़", labelEn: "निमाड़", labelHi: "निमाड़" },
  { id: "क्राइम", labelEn: "क्राइम", labelHi: "क्राइम" },
  { id: "राजनीति", labelEn: "राजनीति", labelHi: "राजनीति" },
  { id: "खेल", labelEn: "खेल", labelHi: "खेल" },
  { id: "व्यापार", labelEn: "व्यापार", labelHi: "व्यापार" },
  { id: "reels", labelEn: "Reels", labelHi: "रील्स" },
  { id: "about", labelEn: "About", labelHi: "हमारे बारे में", href: "/about" }
];

export const ADMIN_CATEGORIES = ["निमाड़", "क्राइम", "राजनीति", "खेल", "व्यापार", "शिक्षा", "मौसम", "अन्य"];

export const UI_STRINGS = {
  en: {
    breakingLabel: "BREAKING",
    searchPlaceholder: "Search Hindi headlines, news, categories...",
    mostRead: "MOST READ",
    latestUpdates: "LATEST UPDATES",
    deskInfoHeading: "EDITORIAL DESK",
    viewAll: "VIEW SECTION",
    relatedStories: "RELATED REPORTS",
    publishedLabel: "Published",
    reelsHeading: "REELS & VIDEO UPDATES"
  },
  hi: {
    breakingLabel: "ताज़ा ख़बर",
    searchPlaceholder: "ख़बरें, विषय या श्रेणी खोजें...",
    mostRead: "सर्वाधिक पढ़ा गया",
    latestUpdates: "ताज़ा अपडेट्स",
    deskInfoHeading: "संपादकीय डेस्क",
    viewAll: "पूरा अनुभाग देखें",
    relatedStories: "संबंधित ख़बरें",
    publishedLabel: "प्रकाशित",
    reelsHeading: "रील्स और वीडियो अपडेट्स"
  }
};

export function formatRelativeTime(iso) {
  if (!iso) return "";
  const ts = new Date(iso).getTime();
  if (Number.isNaN(ts)) return iso;
  const diffSec = Math.max(0, Math.floor((Date.now() - ts) / 1000));
  if (diffSec < 60) return "Just now";
  const mins = Math.floor(diffSec / 60);
  if (mins < 60) return `${mins} min${mins === 1 ? "" : "s"} ago`;
  const hrs = Math.floor(mins / 60);
  if (hrs < 24) return `${hrs} hour${hrs === 1 ? "" : "s"} ago`;
  const days = Math.floor(hrs / 24);
  if (days < 7) return `${days} day${days === 1 ? "" : "s"} ago`;
  return new Date(ts).toLocaleDateString("en-IN", {
    day: "numeric",
    month: "short",
    year: "numeric"
  });
}

export function formatPublishedDate(iso) {
  if (!iso) return "";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleString("en-IN", {
    day: "numeric",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true
  });
}
