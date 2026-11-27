export const storySources = {
  interview: "https://www.retail4growth.com/viewpoints/health-wellness-have-become-top-priority-categories-584",
  profile: "https://www.magzter.com/stories/News/Progressive-Grocer/Shri-Kannan-Departmental-Stores-Powers-Ahead-With-A-Customer-Centric-Visionary-Approach",
  transition: "https://www.thenewsminute.com/tamil-nadu/reliance-industries-acquires-coimbatore-s-shri-kannan-departmental-store-119657",
  earlyJourney: "https://www.daimsr.edu.in/pdf/acuitas_jan_june_2014.pdf",
};

export const milestones = [
  { year: "1985", name: "Sangeetha Shopping Center", place: "Erode · The first chapter", text: "T. Thanushgaran began his retail journey in Erode with Sangeetha Shopping Center. The experience of serving local households became the foundation for the larger retail business that followed.", source: storySources.earlyJourney },
  { year: "1999", name: "Shri Kannan Departmental Store", place: "The Kannan chapter · Familiar across Coimbatore", text: "Building on Sangeetha, T. Thanushgaran founded Shri Kannan Departmental Store in 1999. The family-shopping format brought groceries and household essentials together, becoming a familiar name to shoppers in Coimbatore and across Tamil Nadu.", source: storySources.interview, logo: "/brand/kannan-restored.webp" },
  { year: "2018", name: "A wider Tamil Nadu presence", place: "Growing with the families it served", text: "Progressive Grocer’s December 2018 profile recorded 32 stores across Tamil Nadu. The growing network had taken a local retail idea to a much wider community of households. This figure describes the Kannan network at the time of that profile.", source: storySources.profile },
  { year: "2020", name: "A new chapter for Shri Kannan", place: "The retail legacy evolves", text: "Reliance Retail Ventures acquired Shri Kannan Departmental Store in March 2020. The founder moved on from the Kannan business. His experience of building and running a grocery retailer remains the foundation he brings to Dharmik Foods today.", source: storySources.transition },
  { year: "Today", name: "Dharmik Foods", place: "A new business. An experienced founder.", text: "Dharmik Foods carries forward the founder’s experience of serving households with a focus on organic products, health essentials, and beauty and personal care. This new store brings food, wellbeing and everyday care into one place.", source: "/shop" },
];

export const pantryValues = [
  { icon: "grain" as const, title: "Traditional ingredients", text: "Familiar grains, millets and pantry staples with a place in everyday meals." },
  { icon: "shield" as const, title: "Information you can use", text: "Read ingredients, allergens, nutrition and storage details before you choose." },
  { icon: "pot" as const, title: "A place for kitchen craft", text: "Clay cookware sits alongside food, keeping the cooking vessel part of the story." },
  { icon: "heart" as const, title: "A household perspective", text: "A pantry shaped around the practical needs of the people who cook and share food." },
];

export const homeFaqs = [
  { question: "Who is behind Dharmik Foods?", answer: "Dharmik Foods is led by T. Thanushgaran, whose retail journey began with Sangeetha Shopping Center in Erode in 1985 and continued with Shri Kannan Departmental Store in 1999. Our About Us page follows that journey in more detail." },
  { question: "What can I shop here?", answer: "Explore grains and millets, nuts and seeds, pantry essentials, drinks and infusions, and clay cookware. Each category takes you to the shop, where you can compare products and see current availability." },
  { question: "How do I check delivery to my area?", answer: "Use Choose location in the header or the delivery section. Select your location or enter your PIN code to check whether your area is currently covered. Delivery is available only in the areas enabled by our warehouse team." },
  { question: "Where can I find ingredient and nutrition details?", answer: "Open an individual product page for its ingredients, nutrition, allergens and storage information. Check those details for your needs before ordering, especially if you have an allergy or dietary requirement." },
];
