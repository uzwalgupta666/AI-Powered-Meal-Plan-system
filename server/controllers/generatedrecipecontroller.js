const { GoogleGenAI } = require("@google/genai");
const GeneratedRecipe = require("../models/GeneratedRecipe");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const normalizeQuery = (query) => {
  return query
    .toLowerCase()
    .trim()
    .replace(/\s+/g, " ");
};

const isFoodQuery = (query) => {
  const foodWords = [
    "recipe",
    "food",
    "meal",
    "dish",
    "cook",
    "cooking",
    "breakfast",
    "lunch",
    "dinner",
    "snack",
    "dessert",
    "curry",
    "rice",
    "roti",
    "chapati",
    "paneer",
    "chicken",
    "mutton",
    "fish",
    "egg",
    "dal",
    "lentil",
    "beans",
    "chole",
    "chana",
    "rajma",
    "vegetable",
    "veggie",
    "salad",
    "soup",
    "pasta",
    "noodle",
    "sandwich",
    "pizza",
    "burger",
    "biryani",
    "tikka",
    "paratha",
    "poha",
    "upma",
    "idli",
    "dosa",
    "samosa",
    "healthy",
    "protein",
    "high protein",
    "low calorie",
    "sugar free",
    "sugar-free",
    "diabetic",
    "vegan",
    "vegetarian",
    "eggetarian",
    "non vegetarian",
    "non-vegetarian",
    "gluten free",
    "gluten-free",
    "keto",
    "breakfast",
    "lunch",
    "dinner",
  ];

  return foodWords.some((word) => query.includes(word));
};

const generateRecipe = async (query) => {
  const prompt = `
You are a professional recipe assistant.

The user searched for:
"${query}"

Generate ONE realistic food recipe matching the user's request.

IMPORTANT:
- Return ONLY valid JSON.
- Do not use markdown.
- Do not include explanations outside JSON.
- Do not invent medical cures or treatment claims.
- If the query contains dietary preferences, respect them.
- Give practical ingredients with quantities.
- Give clear step-by-step cooking instructions.
- Nutrition values should be reasonable estimates.

Use exactly this JSON structure:

{
  "title": "",
  "description": "",
  "image": "",
  "cuisine": "",
  "mealType": "",
  "servings": 2,
  "cookingTime": 30,
  "difficulty": "Easy",
  "ingredients": [
    {
      "name": "",
      "quantity": ""
    }
  ],
  "steps": [
    ""
  ],
  "nutrition": {
    "calories": 0,
    "protein": 0,
    "carbs": 0,
    "fat": 0
  },
  "dietaryTags": []
}

Rules:
- title must be the actual recipe name.
- servings must be a number.
- cookingTime must be minutes.
- difficulty must be exactly Easy, Medium, or Hard.
- ingredients must contain real ingredient names and quantities.
- steps must contain at least 4 useful cooking steps.
- nutrition values must be numbers.
- dietaryTags should contain relevant tags such as Vegetarian, High Protein, Low Sugar, Vegan, etc.
- image can be an empty string.
`;

  const response = await ai.models.generateContent({
    model: "gemini-3.8-flash",
    contents: prompt,
  });

  const text = response.text.trim();

  const cleaned = text
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  return JSON.parse(cleaned);
};

const getGeneratedRecipe = async (req, res) => {
  try {
    const query = normalizeQuery(req.query.query || req.query.ingredients || "");

    if (!query) {
      return res.status(400).json({
        success: false,
        message: "Please enter a food or recipe.",
      });
    }

    if (!isFoodQuery(query)) {
      return res.status(400).json({
        success: false,
        message:
          "Could not process this request. Please search for a food or recipe.",
      });
    }

    // First check MongoDB cache
    const cached = await GeneratedRecipe.findOne({
      query,
    }).sort({ createdAt: -1 });

    if (cached) {
      return res.json({
        success: true,
        cached: true,
        recipe: cached,
      });
    }

    // Generate only when no cached recipe exists
    const generated = await generateRecipe(query);

    const recipe = await GeneratedRecipe.create({
      query,
      title: generated.title,
      description: generated.description || "",
      image: generated.image || "",
      cuisine: generated.cuisine || "",
      mealType: generated.mealType || "",
      servings: Number(generated.servings) || 1,
      cookingTime: Number(generated.cookingTime) || null,
      difficulty: ["Easy", "Medium", "Hard"].includes(
        generated.difficulty
      )
        ? generated.difficulty
        : "Easy",
      ingredients: Array.isArray(generated.ingredients)
        ? generated.ingredients
        : [],
      steps: Array.isArray(generated.steps) ? generated.steps : [],
      nutrition: {
        calories: Number(generated.nutrition?.calories) || 0,
        protein: Number(generated.nutrition?.protein) || 0,
        carbs: Number(generated.nutrition?.carbs) || 0,
        fat: Number(generated.nutrition?.fat) || 0,
      },
      dietaryTags: Array.isArray(generated.dietaryTags)
        ? generated.dietaryTags
        : [],
      source: "ai",
      generatedBy: req.userId || null,
    });

    return res.json({
      success: true,
      cached: false,
      recipe,
    });
  } catch (error) {
    console.error("Generated recipe error:", error);

    return res.status(500).json({
      success: false,
      message: "Unable to generate recipe right now.",
      error:
        process.env.NODE_ENV === "development"
          ? error.message
          : undefined,
    });
  }
};

module.exports = {
  getGeneratedRecipe,
};