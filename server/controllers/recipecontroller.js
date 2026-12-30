const mongoose = require("mongoose");
const fs = require("fs");
const path = require("path");

const { GoogleGenAI } = require("@google/genai");

const Recipe = require("../models/recipe");
const GeneratedRecipe = require("../models/GeneratedRecipe");

const mealSearchAI = new GoogleGenAI({
  apiKey: process.env.MEAL_SEARCH_GEMINI_API_KEY,
});

/* =========================================================
   HELPERS
========================================================= */

function escapeRegex(value = "") {
  return value.replace(
    /[.*+?^${}()|[\]\\]/g,
    "\\$&"
  );
}

function cleanSearchText(value = "") {
  return String(value)
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 200);
}

function normalizeQuery(value = "") {
  return String(value)
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\s]/gu, " ")
    .replace(/\s+/g, " ")
    .trim();
}

/* =========================================================
   FOOD QUERY VALIDATION
========================================================= */

const cookingWords = [
  "recipe",
  "recipes",
  "cook",
  "cooking",
  "cooked",
  "meal",
  "meals",
  "dish",
  "dishes",
  "food",
  "foods",

  "breakfast",
  "lunch",
  "dinner",
  "snack",
  "snacks",

  "curry",
  "biryani",
  "masala",
  "gravy",
  "salad",
  "soup",
  "pasta",
  "rice",
  "noodles",
  "sandwich",
  "pizza",
  "roti",
  "chapati",
  "paratha",
  "dal",
  "dhal",

  "paneer",
  "chicken",
  "mutton",
  "fish",
  "egg",
  "eggs",

  "vegetarian",
  "veg",
  "vegan",
  "non veg",
  "nonveg",

  "protein",
  "healthy",
  "diet",
  "dietary",
  "ingredient",
  "ingredients",
  "kitchen",

  "bake",
  "baking",
  "fry",
  "fried",
  "boil",
  "boiled",
  "roast",
  "roasted",
  "grill",
  "grilled",

  "spicy",
  "sweet",
  "dessert",
  "cake",
  "bread",

  "sugar free",
  "sugar-free",
  "high protein",
  "low calorie",
  "low carb",
  "low fat",
  "gluten free",
  "gluten-free",
  "dairy free",
  "dairy-free",
];

const obviousUnrelatedWords = [
  "javascript",
  "python",
  "java code",
  "programming",
  "program",
  "coding",
  "html",
  "css",
  "react",
  "nodejs",
  "mongodb",

  "cybersecurity",
  "hacking",
  "linux",
  "kali linux",

  "weather",
  "temperature",

  "cricket score",
  "football score",

  "movie",
  "movies",
  "song",
  "songs",

  "politics",
  "politician",
  "election",

  "stock price",
  "bitcoin",
  "crypto",

  "news",
  "instagram",
  "facebook",

  "relationship",
  "girlfriend",
  "boyfriend",

  "math",
  "mathematics",
  "homework",
];

function isFoodRelatedQuery(query) {
  const normalized =
    normalizeQuery(query);

  if (!normalized) {
    return false;
  }

  if (
    obviousUnrelatedWords.some(
      (word) =>
        normalized.includes(word)
    )
  ) {
    return false;
  }

  if (
    cookingWords.some(
      (word) =>
        normalized.includes(word)
    )
  ) {
    return true;
  }

  const words =
    normalized.split(" ");

  const questionWords = [
    "who",
    "when",
    "where",
    "why",
    "which",
    "whose",
    "whom",
  ];

  if (
    words.some((word) =>
      questionWords.includes(word)
    )
  ) {
    return false;
  }

  if (
    normalized.startsWith("what is ") ||
    normalized.startsWith("what are ") ||
    normalized.startsWith(
      "tell me about "
    ) ||
    normalized.startsWith("explain ")
  ) {
    return false;
  }

  if (words.length <= 6) {
    return true;
  }

  return false;
}

/* =========================================================
   RECIPE RELEVANCE CHECK
========================================================= */

function isRecipeRelevantToQuery(
  recipe,
  query
) {
  if (!recipe || !query) {
    return false;
  }

  const ignoredWords = [
    "recipe",
    "recipes",
    "meal",
    "meals",
    "food",
    "dish",
    "dishes",
    "with",
    "for",
    "and",
    "the",
    "make",
    "making",
    "cook",
    "cooking",
    "please",
  ];

  const queryWords =
    normalizeQuery(query)
      .split(" ")
      .filter(
        (word) =>
          word.length > 2 &&
          !ignoredWords.includes(word)
      );

  if (queryWords.length === 0) {
    return true;
  }

  const ingredientText =
    Array.isArray(
      recipe.ingredients
    )
      ? recipe.ingredients
          .map(
            (item) =>
              `${item.name || ""} ${
                item.quantity || ""
              }`
          )
          .join(" ")
      : "";

  const recipeText =
    normalizeQuery(
      `${recipe.title || ""}
       ${recipe.description || ""}
       ${recipe.cuisine || ""}
       ${recipe.mealType || ""}
       ${ingredientText}
       ${(recipe.dietaryTags || []).join(
         " "
       )}`
    );

  return queryWords.some(
    (word) =>
      recipeText.includes(word)
  );
}

/* =========================================================
   PUBLIC RECIPE RESPONSE
========================================================= */

function publicRecipe(recipe) {
  if (!recipe) {
    return recipe;
  }

  const plain =
    typeof recipe.toObject ===
    "function"
      ? recipe.toObject()
      : { ...recipe };

  delete plain.source;

  return plain;
}

/* =========================================================
   GEMINI RECIPE GENERATION
========================================================= */

async function generateRecipeWithGemini(
  query
) {
  const prompt = `
You are the recipe generation engine for Smart Kitchen Assistant.

USER QUERY:
"${query}"

Your job is to generate ONE recipe that directly matches
the user's food or ingredient query.

=========================================================
STRICT QUERY MATCHING RULES
=========================================================

1. The user's query is the PRIMARY requirement.

2. If the user names a specific dish, generate that
   EXACT dish.

3. NEVER substitute another dish simply because it is
   similar.

4. Examples:

   Query: "pani puri"
   → Generate Pani Puri.

   Query: "paneer butter masala"
   → Generate Paneer Butter Masala.

   Query: "chicken biryani"
   → Generate Chicken Biryani.

   Query: "aloo paratha"
   → Generate Aloo Paratha.

5. Do NOT change the main dish into another dish.

6. Do NOT generate a random recipe.

7. If the query is an ingredient, make the recipe
   primarily around that ingredient.

8. If the query contains multiple ingredients, create
   a recipe that meaningfully uses those ingredients.

9. If the query specifies dietary preferences such as:
   vegetarian
   vegan
   high protein
   low calorie
   low carb
   low fat
   sugar free
   gluten free
   dairy free

   follow those requirements.

10. The recipe title must clearly identify the requested
    dish or food.

=========================================================
SAFETY
=========================================================

- Do not claim to cure or treat diseases.
- Do not diagnose medical conditions.
- Do not make medical treatment claims.
- For health-related dietary requests, provide food guidance
  only and keep it practical.

=========================================================
OUTPUT
=========================================================

Return ONLY valid JSON.

Required structure:

{
  "title": "Recipe title",
  "description": "Short recipe description",
  "cuisine": "Cuisine",
  "mealType": "Breakfast/Lunch/Dinner/Snack/Dessert/Recipe",
  "servings": 2,
  "cookingTime": 30,
  "difficulty": "Easy",
  "ingredients": [
    {
      "name": "Ingredient name",
      "quantity": "Quantity"
    }
  ],
  "steps": [
    "Step 1",
    "Step 2",
    "Step 3"
  ],
  "nutrition": {
    "calories": 300,
    "protein": 10,
    "carbs": 40,
    "fat": 10
  },
  "dietaryTags": [
    "Vegetarian"
  ]
}

Additional rules:

- Use realistic ingredients.
- Use realistic quantities.
- Give clear sequential cooking steps.
- servings must be a positive number.
- cookingTime must be in minutes.
- difficulty must be exactly:
  Easy
  Medium
  Hard
- nutrition values must be numbers.
- dietaryTags must be an array.
- Do not return markdown.
- Do not return explanation outside JSON.
`;

  const response =
    await mealSearchAI.interactions.create(
      {
        model:
          "gemini-3.8-flash",

        input: prompt,

        response_format: {
          type: "text",

          mime_type:
            "application/json",

          schema: {
            type: "object",

            properties: {
              title: {
                type: "string",
              },

              description: {
                type: "string",
              },

              cuisine: {
                type: "string",
              },

              mealType: {
                type: "string",
              },

              servings: {
                type: "integer",
              },

              cookingTime: {
                type: "integer",
              },

              difficulty: {
                type: "string",
                enum: [
                  "Easy",
                  "Medium",
                  "Hard",
                ],
              },

              ingredients: {
                type: "array",

                items: {
                  type: "object",

                  properties: {
                    name: {
                      type: "string",
                    },

                    quantity: {
                      type: "string",
                    },
                  },

                  required: [
                    "name",
                    "quantity",
                  ],
                },
              },

              steps: {
                type: "array",

                items: {
                  type: "string",
                },
              },

              nutrition: {
                type: "object",

                properties: {
                  calories: {
                    type: "number",
                  },

                  protein: {
                    type: "number",
                  },

                  carbs: {
                    type: "number",
                  },

                  fat: {
                    type: "number",
                  },
                },

                required: [
                  "calories",
                  "protein",
                  "carbs",
                  "fat",
                ],
              },

              dietaryTags: {
                type: "array",

                items: {
                  type: "string",
                },
              },
            },

            required: [
              "title",
              "description",
              "cuisine",
              "mealType",
              "servings",
              "cookingTime",
              "difficulty",
              "ingredients",
              "steps",
              "nutrition",
              "dietaryTags",
            ],
          },
        },
      }
    );

  const raw =
    response?.output_text;

  if (!raw) {
    throw new Error(
      "Gemini returned an empty recipe."
    );
  }

  let recipe;

  try {
    recipe =
      JSON.parse(raw);
  } catch (error) {
    console.error(
      "Gemini JSON parse error:",
      raw
    );

    throw new Error(
      "Gemini returned invalid recipe data."
    );
  }

  if (
    !recipe.title ||
    !Array.isArray(
      recipe.ingredients
    ) ||
    !Array.isArray(
      recipe.steps
    )
  ) {
    throw new Error(
      "Gemini returned incomplete recipe data."
    );
  }

  if (
    !isRecipeRelevantToQuery(
      recipe,
      query
    )
  ) {
    throw new Error(
      `Generated recipe does not match "${query}".`
    );
  }

  return recipe;
}

/* =========================================================
   GEMINI IMAGE GENERATION
========================================================= */

async function generateRecipeImage(
  title,
  description
) {
  try {
    const imageDir =
      path.join(
        __dirname,
        "..",
        "uploads",
        "recipes"
      );

    fs.mkdirSync(imageDir, {
      recursive: true,
    });

    const safeTitle =
      normalizeQuery(title)
        .replace(/\s+/g, "-")
        .replace(
          /[^a-z0-9-]/g,
          ""
        )
        .slice(0, 80);

    const fileName =
      `${Date.now()}-${safeTitle}.png`;

    const imagePath =
      path.join(
        imageDir,
        fileName
      );

    const prompt = `
Create a professional realistic food photography image
for this exact recipe:

Dish:
${title}

Description:
${description || ""}

Requirements:

- Show the actual finished dish.
- Photorealistic food photography.
- Appetizing presentation.
- Professional recipe website quality.
- Clean modern kitchen or restaurant setting.
- Natural lighting.
- No text.
- No labels.
- No watermark.
- No logo.
- Do not show a different dish.
`;

    const response =
      await mealSearchAI.interactions.create(
        {
          model:
            "gemini-3.1-flash-image",

          input: prompt,
        }
      );

    let imageBase64 = null;
    let mimeType =
      "image/png";

    if (
      Array.isArray(
        response?.outputs
      )
    ) {
      for (
        const output of
          response.outputs
      ) {
        if (
          output?.image?.data
        ) {
          imageBase64 =
            output.image.data;

          mimeType =
            output.image
              .mimeType ||
            "image/png";

          break;
        }

        if (
          output?.data &&
          output?.mimeType?.startsWith(
            "image/"
          )
        ) {
          imageBase64 =
            output.data;

          mimeType =
            output.mimeType;

          break;
        }
      }
    }

    if (
      !imageBase64 &&
      response?.output_image?.data
    ) {
      imageBase64 =
        response.output_image.data;

      mimeType =
        response.output_image
          .mimeType ||
        "image/png";
    }

    if (!imageBase64) {
      console.warn(
        "Gemini image was not returned."
      );

      return "";
    }

    const extension =
      mimeType ===
      "image/jpeg"
        ? "jpg"
        : mimeType ===
          "image/webp"
        ? "webp"
        : "png";

    const finalFileName =
      fileName.replace(
        /\.png$/i,
        `.${extension}`
      );

    const finalPath =
      path.join(
        imageDir,
        finalFileName
      );

    fs.writeFileSync(
      finalPath,
      Buffer.from(
        imageBase64,
        "base64"
      )
    );

    return `/uploads/recipes/${finalFileName}`;
  } catch (error) {
    console.error(
      "Gemini image generation failed:",
      error.message
    );

    return "";
  }
}

/* =========================================================
   GET ALL RECIPES
========================================================= */

async function getAllRecipes(
  req,
  res
) {
  try {
    const recipes =
      await Recipe.find()
        .sort({
          createdAt: -1,
        })
        .lean();

    return res.json({
      success: true,
      count:
        recipes.length,
      recipes,
    });
  } catch (error) {
    console.error(
      "Get all recipes error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to fetch recipes.",
    });
  }
}

/* =========================================================
   GET SINGLE RECIPE
========================================================= */

async function getRecipeById(
  req,
  res
) {
  try {
    const { id } =
      req.params;

    if (
      !mongoose.Types.ObjectId.isValid(
        id
      )
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Invalid recipe ID.",
      });
    }

    /*
      First check AI generated recipe.
    */

    const generatedRecipe =
      await GeneratedRecipe.findById(
        id
      ).lean();

    if (generatedRecipe) {
      return res.json({
        success: true,
        recipe:
          publicRecipe(
            generatedRecipe
          ),
      });
    }

    /*
      Then check admin recipe.
    */

    const recipe =
      await Recipe.findById(id)
        .lean();

    if (!recipe) {
      return res.status(404).json({
        success: false,
        message:
          "Recipe not found.",
      });
    }

    return res.json({
      success: true,
      recipe,
    });
  } catch (error) {
    console.error(
      "Get recipe by ID error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to fetch recipe.",
    });
  }
}

/* =========================================================
   SEARCH RECIPES
========================================================= */

/*
  FINAL FLOW:

  User query
       ↓
  MongoDB Admin Recipes
       ↓
  If found → return
       ↓
  GeneratedRecipe cache
       ↓
  If relevant → return
       ↓
  If old cache is unrelated → remove it
       ↓
  Gemini generates exact requested recipe
       ↓
  Gemini generates recipe image
       ↓
  Save GeneratedRecipe in MongoDB
       ↓
  Return recipe
*/

async function searchRecipes(
  req,
  res
) {
  try {
    const query =
      cleanSearchText(
        req.query.ingredients ||
          req.query.q ||
          req.query.query ||
          ""
      );

    if (!query) {
      return res.status(400).json({
        success: false,
        message:
          "Please enter a food, ingredient, recipe or cooking-related query.",
      });
    }

    /*
      Reject clearly unrelated searches.
    */

    if (
      !isFoodRelatedQuery(query)
    ) {
      return res.status(400).json({
        success: false,
        message:
          "Please search for a food, ingredient, recipe, meal, or cooking-related query.",
      });
    }

    const normalizedQuery =
      normalizeQuery(query);

    /* =====================================================
       1. SEARCH MONGODB FIRST
    ===================================================== */

    const safeQuery =
      escapeRegex(query);

    const mongoRecipes =
      await Recipe.find({
        $or: [
          {
            title: {
              $regex:
                safeQuery,
              $options:
                "i",
            },
          },

          {
            description: {
              $regex:
                safeQuery,
              $options:
                "i",
            },
          },

          {
            cuisine: {
              $regex:
                safeQuery,
              $options:
                "i",
            },
          },

          {
            mealType: {
              $regex:
                safeQuery,
              $options:
                "i",
            },
          },

          {
            dietaryTags: {
              $regex:
                safeQuery,
              $options:
                "i",
            },
          },

          {
            "ingredients.name":
              {
                $regex:
                  safeQuery,
                $options:
                  "i",
              },
          },
        ],
      })
        .sort({
          createdAt: -1,
        })
        .limit(20)
        .lean();

    if (
      mongoRecipes.length >
      0
    ) {
      return res.json({
        success: true,
        count:
          mongoRecipes.length,
        recipes:
          mongoRecipes,
      });
    }

    /* =====================================================
       2. CHECK AI CACHE
    ===================================================== */

    let cachedRecipe =
      await GeneratedRecipe.findOne(
        {
          normalizedQuery,
        }
      );

    if (cachedRecipe) {
      const relevant =
        isRecipeRelevantToQuery(
          cachedRecipe,
          query
        );

      if (relevant) {
        return res.json({
          success: true,
          count: 1,
          recipes: [
            publicRecipe(
              cachedRecipe
            ),
          ],
        });
      }

      console.log(
        `Removing unrelated cached recipe for: ${query}`
      );

      await GeneratedRecipe.deleteOne(
        {
          _id:
            cachedRecipe._id,
        }
      );

      cachedRecipe = null;
    }

    /* =====================================================
       3. GEMINI GENERATION
    ===================================================== */

    console.log(
      `Generating recipe with Meal Search Gemini: ${query}`
    );

    const generated =
      await generateRecipeWithGemini(
        query
      );

    /* =====================================================
       4. GEMINI IMAGE
    ===================================================== */

    let image = "";

    try {
      image =
        await generateRecipeImage(
          generated.title,
          generated.description
        );
    } catch (imageError) {
      console.error(
        "Recipe image generation failed:",
        imageError.message
      );
    }

    /* =====================================================
       5. SAVE GENERATED RECIPE
    ===================================================== */

    const savedRecipe =
      await GeneratedRecipe.create(
        {
          query,

          normalizedQuery,

          title:
            generated.title,

          description:
            generated.description ||
            "",

          image,

          cuisine:
            generated.cuisine ||
            "",

          mealType:
            generated.mealType ||
            "Recipe",

          servings:
            Number(
              generated.servings
            ) > 0
              ? Number(
                  generated.servings
                )
              : 1,

          cookingTime:
            Number(
              generated.cookingTime
            ) > 0
              ? Number(
                  generated.cookingTime
                )
              : null,

          difficulty:
            [
              "Easy",
              "Medium",
              "Hard",
            ].includes(
              generated.difficulty
            )
              ? generated.difficulty
              : "Easy",

          ingredients:
            Array.isArray(
              generated.ingredients
            )
              ? generated.ingredients.map(
                  (item) => ({
                    name: String(
                      item.name ||
                        ""
                    ).trim(),

                    quantity:
                      String(
                        item.quantity ||
                          ""
                      ).trim(),
                  })
                )
              : [],

          steps:
            Array.isArray(
              generated.steps
            )
              ? generated.steps.map(
                  (step) =>
                    String(
                      step
                    ).trim()
                )
              : [],

          nutrition: {
            calories:
              Number(
                generated
                  .nutrition
                  ?.calories
              ) || 0,

            protein:
              Number(
                generated
                  .nutrition
                  ?.protein
              ) || 0,

            carbs:
              Number(
                generated
                  .nutrition
                  ?.carbs
              ) || 0,

            fat:
              Number(
                generated
                  .nutrition
                  ?.fat
              ) || 0,
          },

          dietaryTags:
            Array.isArray(
              generated.dietaryTags
            )
              ? generated.dietaryTags.map(
                  (tag) =>
                    String(
                      tag
                    ).trim()
                )
              : [],

          source: "ai",

          userId: null,

          generationType:
            "search",
        }
      );

    /* =====================================================
       6. RETURN GENERATED RECIPE
    ===================================================== */

    return res.json({
      success: true,
      count: 1,
      recipes: [
        publicRecipe(
          savedRecipe
        ),
      ],
    });
  } catch (error) {
    console.error(
      "Meal search error:",
      error
    );

    /*
      Gemini quota error.
    */

    if (
      error?.status ===
        429 ||
      error?.response
        ?.status === 429
    ) {
      return res.status(429).json({
        success: false,
        message:
          "Meal Search AI is temporarily unavailable because its Gemini quota has been reached. Please try again later.",
      });
    }

    return res.status(500).json({
      success: false,
      message:
        error.message ||
        "Meal search failed.",
    });
  }
}

/* =========================================================
   ADMIN — CREATE RECIPE
========================================================= */

async function createRecipe(
  req,
  res
) {
  try {
    const recipe =
      await Recipe.create({
        ...req.body,

        createdBy:
          req.user._id,
      });

    return res.status(201).json({
      success: true,
      recipe,
    });
  } catch (error) {
    console.error(
      "Create recipe error:",
      error
    );

    return res.status(400).json({
      success: false,
      message:
        error.message ||
        "Failed to create recipe.",
    });
  }
}

/* =========================================================
   ADMIN — UPDATE RECIPE
========================================================= */

async function updateRecipe(
  req,
  res
) {
  try {
    const recipe =
      await Recipe.findByIdAndUpdate(
        req.params.id,
        req.body,
        {
          new: true,
          runValidators: true,
        }
      );

    if (!recipe) {
      return res.status(404).json({
        success: false,
        message:
          "Recipe not found.",
      });
    }

    return res.json({
      success: true,
      recipe,
    });
  } catch (error) {
    console.error(
      "Update recipe error:",
      error
    );

    return res.status(400).json({
      success: false,
      message:
        error.message ||
        "Failed to update recipe.",
    });
  }
}

/* =========================================================
   ADMIN — DELETE RECIPE
========================================================= */

async function deleteRecipe(
  req,
  res
) {
  try {
    const recipe =
      await Recipe.findByIdAndDelete(
        req.params.id
      );

    if (!recipe) {
      return res.status(404).json({
        success: false,
        message:
          "Recipe not found.",
      });
    }

    return res.json({
      success: true,
      message:
        "Recipe deleted successfully.",
    });
  } catch (error) {
    console.error(
      "Delete recipe error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Failed to delete recipe.",
    });
  }
}

/* =========================================================
   EXPORTS
========================================================= */

module.exports = {
  getAllRecipes,
  getRecipeById,
  searchRecipes,
  createRecipe,
  updateRecipe,
  deleteRecipe,
};