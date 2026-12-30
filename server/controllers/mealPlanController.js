const { GoogleGenAI } = require("@google/genai");

const MealPlan = require("../models/mealplan");
const Recipe = require("../models/recipe");
const GeneratedRecipe = require("../models/GeneratedRecipe");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY,
});

const MEAL_TYPES = [
  "Breakfast",
  "Morning Snack",
  "Lunch",
  "Evening Snack",
  "Dinner",
];

// =====================================================
// DATE HELPERS
// =====================================================

function getMonday(date = new Date()) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);

  const day = d.getDay();
  const diff = day === 0 ? -6 : 1 - day;

  d.setDate(d.getDate() + diff);

  return d;
}

function createWeekDays(weekStartDate) {
  const days = [];

  for (let i = 0; i < 7; i++) {
    const date = new Date(weekStartDate);

    date.setDate(date.getDate() + i);

    days.push({
      date,
      meals: [],
    });
  }

  return days;
}

// =====================================================
// LIST HELPERS
// =====================================================

function splitList(value) {
  if (!value) return [];

  if (Array.isArray(value)) {
    return value
      .map((item) => String(item).trim())
      .filter(Boolean);
  }

  return String(value)
    .split(",")
    .map((item) => item.trim())
    .filter(Boolean);
}

// =====================================================
// JSON PARSER
// =====================================================

function parseAIJson(content) {
  if (!content) {
    throw new Error(
      "Gemini returned an empty response."
    );
  }

  let cleaned = String(content).trim();

  cleaned = cleaned
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();

  const firstBrace = cleaned.indexOf("{");
  const lastBrace = cleaned.lastIndexOf("}");

  if (
    firstBrace !== -1 &&
    lastBrace !== -1
  ) {
    cleaned = cleaned.slice(
      firstBrace,
      lastBrace + 1
    );
  }

  return JSON.parse(cleaned);
}

// =====================================================
// SAFE MEAL CHECK
// =====================================================

function normalizeWords(list = []) {
  return list
    .map((item) =>
      String(item)
        .toLowerCase()
        .trim()
    )
    .filter(Boolean);
}

function isMealAllowed(
  mealName,
  allergies = [],
  avoidFoods = []
) {
  const lowerMeal = String(
    mealName || ""
  ).toLowerCase();

  const bannedWords = [
    ...normalizeWords(allergies),
    ...normalizeWords(avoidFoods),
  ];

  return !bannedWords.some(
    (word) =>
      word &&
      lowerMeal.includes(word)
  );
}

// =====================================================
// GEMINI MEAL PLAN GENERATOR
// =====================================================

async function generateMealPlanWithGemini({
  foodPreference,
  age,
  weight,
  height,
  goal,
  allergies,
  avoidFoods,
  healthConditions,
  mealsPerDay,
  cuisine,
  otherPreferences,
  databaseRecipes,
}) {
  const recipeSummary =
    databaseRecipes.map((recipe) => ({
      id: String(recipe._id),
      title:
        recipe.title ||
        recipe.name ||
        "",
      mealType:
        recipe.mealType ||
        "",
      calories:
        recipe.calories ??
        recipe.nutrition?.calories ??
        null,
      protein:
        recipe.protein ??
        recipe.nutrition?.protein ??
        null,
      description:
        recipe.description ||
        "",
    }));

  const prompt = `
You are the Smart Kitchen Assistant's professional AI meal planner.

Create a personalized 7-day meal plan.

USER PROFILE:

Food preference: ${foodPreference}
Age: ${age}
Weight: ${weight} kg
Height: ${height} cm
Goal: ${goal}
Meals per day: ${mealsPerDay}

ALLERGIES:
${
  allergies.length
    ? allergies.join(", ")
    : "None"
}

FOODS TO AVOID:
${
  avoidFoods.length
    ? avoidFoods.join(", ")
    : "None"
}

HEALTH / DIETARY CONDITIONS:
${
  healthConditions.length
    ? healthConditions.join(", ")
    : "None"
}

CUISINE:
${cuisine || "No specific cuisine"}

OTHER PREFERENCES:
${otherPreferences || "None"}

IMPORTANT RULES:

1. Generate exactly 7 days.

2. Generate exactly ${mealsPerDay} meals for EVERY day.

3. Follow the food preference strictly.

4. NEVER include anything from the allergy list.

5. NEVER include anything from the foods-to-avoid list.

6. Respect health/dietary conditions.

7. Respect cuisine preference where possible.

8. Avoid repeating the exact same meal combination on different days.

9. Provide variety throughout the week.

10. Use only these meal types:

Breakfast
Morning Snack
Lunch
Evening Snack
Dinner

11. Prefer recipes from the database when suitable.

12. If a database recipe matches the meal, return its exact recipeId.

13. If there is no suitable database recipe, recipeId MUST be null.

14. NEVER create fake MongoDB IDs.

15. Keep meal titles realistic.

16. Keep reasons short.

17. Do NOT generate complete recipes here.

18. This request is ONLY for meal-plan suggestions.

19. Return ONLY valid JSON.

20. Do NOT use markdown.

21. Do NOT put text outside JSON.

DATABASE RECIPES:

${JSON.stringify(recipeSummary)}

RETURN EXACTLY THIS STRUCTURE:

{
  "days": [
    {
      "date": "YYYY-MM-DD",
      "meals": [
        {
          "mealType": "Breakfast",
          "title": "Meal name",
          "reason": "Short personalized reason",
          "recipeId": null
        }
      ]
    }
  ]
}

There must be exactly 7 objects inside days.

Each day must contain exactly ${mealsPerDay} meal objects.
`;

  const response =
    await ai.models.generateContent({
      model: "gemini-3.8-flash",
      contents: prompt,
    });

  const content = response.text;

  return parseAIJson(content);
}

// =====================================================
// LOCAL FALLBACK MEAL DATABASE
// =====================================================

const FALLBACK_PLANS = {
  Vegetarian: [
    [
      "Vegetable Poha",
      "Banana and Almonds",
      "Dal Rice with Salad",
      "Roasted Makhana",
      "Roti with Mixed Vegetable Sabzi",
    ],
    [
      "Vegetable Upma",
      "Apple and Almonds",
      "Rajma Rice with Salad",
      "Roasted Chana",
      "Paneer Roti Roll",
    ],
    [
      "Idli with Sambar",
      "Banana and Walnuts",
      "Dal Khichdi",
      "Fruit Bowl",
      "Vegetable Pulao with Raita",
    ],
    [
      "Besan Chilla",
      "Orange and Nuts",
      "Chole Rice with Salad",
      "Roasted Makhana",
      "Palak Paneer with Roti",
    ],
    [
      "Vegetable Dalia",
      "Guava and Almonds",
      "Dal Tadka with Roti",
      "Roasted Chana",
      "Vegetable Khichdi",
    ],
    [
      "Aloo Paratha with Curd",
      "Papaya and Nuts",
      "Vegetable Biryani with Raita",
      "Fruit Bowl",
      "Dal Roti with Sabzi",
    ],
    [
      "Masala Oats",
      "Banana and Peanuts",
      "Paneer Rice Bowl",
      "Roasted Makhana",
      "Mixed Vegetable Soup with Roti",
    ],
  ],

  Eggetarian: [
    [
      "Vegetable Omelette with Toast",
      "Fruit and Nuts",
      "Egg Curry with Rice",
      "Boiled Eggs",
      "Roti with Egg Bhurji",
    ],
    [
      "Masala Egg Sandwich",
      "Apple and Almonds",
      "Egg Fried Rice",
      "Boiled Egg",
      "Egg Curry with Roti",
    ],
    [
      "Egg Bhurji with Toast",
      "Banana and Walnuts",
      "Egg Rice Bowl",
      "Fruit Bowl",
      "Vegetable Omelette with Roti",
    ],
    [
      "Masala Omelette",
      "Orange and Nuts",
      "Egg Curry with Rice",
      "Boiled Eggs",
      "Egg Bhurji with Roti",
    ],
    [
      "Egg Dosa",
      "Guava and Almonds",
      "Egg Pulao",
      "Fruit Bowl",
      "Egg Curry with Roti",
    ],
    [
      "Egg Paratha",
      "Papaya and Nuts",
      "Egg Biryani",
      "Boiled Eggs",
      "Egg Bhurji with Roti",
    ],
    [
      "Vegetable Egg Sandwich",
      "Banana and Walnuts",
      "Egg Rice Bowl",
      "Roasted Chana",
      "Masala Omelette with Roti",
    ],
  ],

  "Non-Vegetarian": [
    [
      "Egg Omelette with Toast",
      "Fruit and Nuts",
      "Chicken Rice Bowl",
      "Boiled Eggs",
      "Chicken Roti Bowl",
    ],
    [
      "Chicken Sandwich",
      "Apple and Almonds",
      "Chicken Curry with Rice",
      "Boiled Eggs",
      "Chicken Roti",
    ],
    [
      "Egg Bhurji with Toast",
      "Banana and Walnuts",
      "Chicken Pulao",
      "Fruit Bowl",
      "Chicken Curry with Roti",
    ],
    [
      "Masala Omelette",
      "Orange and Nuts",
      "Chicken Rice Bowl",
      "Boiled Eggs",
      "Grilled Chicken with Roti",
    ],
    [
      "Egg Sandwich",
      "Guava and Almonds",
      "Chicken Biryani",
      "Fruit Bowl",
      "Chicken Curry with Rice",
    ],
    [
      "Chicken Omelette",
      "Papaya and Nuts",
      "Chicken Pulao",
      "Boiled Eggs",
      "Chicken Roti Bowl",
    ],
    [
      "Egg Paratha",
      "Banana and Walnuts",
      "Chicken Rice Bowl",
      "Roasted Chana",
      "Grilled Chicken with Roti",
    ],
  ],
};

// =====================================================
// CREATE FALLBACK PLAN
// =====================================================

function createFallbackPlan({
  foodPreference,
  goal,
  mealsPerDay,
  cuisine,
  allergies,
  avoidFoods,
}) {
  const weekStartDate =
    getMonday();

  const days =
    createWeekDays(
      weekStartDate
    );

  const selectedPlans =
    FALLBACK_PLANS[
      foodPreference
    ] ||
    FALLBACK_PLANS.Vegetarian;

  /*
    Build one large safe pool from all fallback meals.

    This is important.

    Earlier code did:

    filtered meals
       ↓
    if less than required
       ↓
    "Healthy Balanced Meal"

    That caused fake placeholder meals.

    Now we take safe real meals from other
    days when necessary.
  */

  const allFallbackMeals = [
    ...new Set(
      selectedPlans
        .flat()
        .filter(Boolean)
    ),
  ];

  for (
    let dayIndex = 0;
    dayIndex < 7;
    dayIndex++
  ) {
    const preferredMeals =
      selectedPlans[
        dayIndex
      ] || [];

    const selectedMeals = [];

    /*
      First use this day's own meals.
    */

    for (
      const meal of preferredMeals
    ) {
      if (
        selectedMeals.length >=
        mealsPerDay
      ) {
        break;
      }

      if (
        isMealAllowed(
          meal,
          allergies,
          avoidFoods
        )
      ) {
        if (
          !selectedMeals.includes(
            meal
          )
        ) {
          selectedMeals.push(
            meal
          );
        }
      }
    }

    /*
      If allergy/avoid-food filtering removed
      something, use another REAL safe meal.
    */

    for (
      const meal of allFallbackMeals
    ) {
      if (
        selectedMeals.length >=
        mealsPerDay
      ) {
        break;
      }

      if (
        selectedMeals.includes(
          meal
        )
      ) {
        continue;
      }

      if (
        isMealAllowed(
          meal,
          allergies,
          avoidFoods
        )
      ) {
        selectedMeals.push(
          meal
        );
      }
    }

    /*
      Final safety check.

      Under normal conditions the pool above
      will always provide enough meals.

      If user's allergy/avoid list blocks
      every available fallback meal, we use
      a neutral vegetarian meal rather than
      "Healthy Balanced Meal".
    */

    if (
      selectedMeals.length <
      mealsPerDay
    ) {
      const emergencyMeals = [
        "Plain Rice with Moong Dal",
        "Vegetable Khichdi",
        "Plain Roti with Vegetable Sabzi",
        "Steamed Vegetables with Rice",
        "Moong Dal Khichdi",
      ];

      for (
        const meal of emergencyMeals
      ) {
        if (
          selectedMeals.length >=
          mealsPerDay
        ) {
          break;
        }

        if (
          !selectedMeals.includes(
            meal
          ) &&
          isMealAllowed(
            meal,
            allergies,
            avoidFoods
          )
        ) {
          selectedMeals.push(
            meal
          );
        }
      }
    }

    /*
      Create exact requested number of meals.

      3 → Breakfast, Morning Snack, Lunch
      4 → + Evening Snack
      5 → + Dinner
    */

    days[dayIndex].meals =
      selectedMeals
        .slice(0, mealsPerDay)
        .map(
          (title, index) => ({
            mealType:
              MEAL_TYPES[index],

            title,

            reason:
              `Suggested for your ${goal} goal${
                cuisine
                  ? ` with ${cuisine} preference`
                  : ""
              }.`,

            recipeId: null,

            recipeType: null,
          })
        );
  }

  return days;
}

// =====================================================
// HYDRATE RECIPES
// =====================================================

async function hydrateMealPlan(
  mealPlan
) {
  if (!mealPlan) {
    return null;
  }

  const plainPlan =
    typeof mealPlan.toObject ===
    "function"
      ? mealPlan.toObject()
      : JSON.parse(
          JSON.stringify(
            mealPlan
          )
        );

  const recipeIds = [];

  for (
    const day of
      plainPlan.days || []
  ) {
    for (
      const meal of
        day.meals || []
    ) {
      if (meal.recipeId) {
        recipeIds.push(
          String(
            meal.recipeId
          )
        );
      }
    }
  }

  const uniqueIds = [
    ...new Set(recipeIds),
  ];

  /*
    No recipe IDs.

    Still return meals correctly.
  */

  if (!uniqueIds.length) {
    for (
      const day of
        plainPlan.days || []
    ) {
      for (
        const meal of
          day.meals || []
      ) {
        meal.recipe = null;
      }
    }

    return plainPlan;
  }

  let normalRecipes = [];
  let generatedRecipes = [];

  try {
    normalRecipes =
      await Recipe.find({
        _id: {
          $in: uniqueIds,
        },
      }).lean();
  } catch (error) {
    console.log(
      "Normal recipe hydration failed:",
      error.message
    );
  }

  try {
    generatedRecipes =
      await GeneratedRecipe.find({
        _id: {
          $in: uniqueIds,
        },
      }).lean();
  } catch (error) {
    console.log(
      "Generated recipe hydration failed:",
      error.message
    );
  }

  const recipeMap =
    new Map();

  normalRecipes.forEach(
    (recipe) => {
      recipeMap.set(
        String(
          recipe._id
        ),
        recipe
      );
    }
  );

  generatedRecipes.forEach(
    (recipe) => {
      recipeMap.set(
        String(
          recipe._id
        ),
        recipe
      );
    }
  );

  for (
    const day of
      plainPlan.days || []
  ) {
    for (
      const meal of
        day.meals || []
    ) {
      meal.recipe =
        meal.recipeId
          ? recipeMap.get(
              String(
                meal.recipeId
              )
            ) || null
          : null;
    }
  }

  return plainPlan;
}

// =====================================================
// GET MEAL PLAN
// =====================================================

const getMealPlan =
  async (req, res) => {
    try {
      const userId =
        req.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message:
            "Unauthorized",
        });
      }

      const weekStartDate =
        getMonday();

      const mealPlan =
        await MealPlan.findOne({
          userId,
          weekStartDate,
        });

      if (!mealPlan) {
        return res.status(200).json({
          success: true,
          mealPlan: null,
        });
      }

      const hydratedPlan =
        await hydrateMealPlan(
          mealPlan
        );

      return res.status(200).json({
        success: true,
        mealPlan:
          hydratedPlan,
      });
    } catch (error) {
      console.error(
        "GET MEAL PLAN ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to load meal plan",
      });
    }
  };

// =====================================================
// GENERATE MEAL PLAN
// =====================================================

const generateMealPlan =
  async (req, res) => {
    try {
      console.log(
        "========================================"
      );

      console.log(
        "🔥 GEMINI MEAL PLAN CONTROLLER HIT"
      );

      console.log(
        "User ID:",
        req.userId
      );

      console.log(
        "========================================"
      );

      const userId =
        req.userId;

      if (!userId) {
        return res.status(401).json({
          success: false,
          message:
            "Unauthorized",
        });
      }

      const {
        foodPreference,
        age,
        weight,
        height,
        goal,
        allergies,
        avoidFoods,
        healthConditions,
        mealsPerDay,
        cuisine,
        otherPreferences,
      } = req.body;

      const validFoodPreferences = [
        "Vegetarian",
        "Eggetarian",
        "Non-Vegetarian",
      ];

      const validGoals = [
        "Weight Loss",
        "Maintain Weight",
        "Weight Gain",
      ];

      if (
        !validFoodPreferences.includes(
          foodPreference
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid food preference",
        });
      }

      if (
        !validGoals.includes(
          goal
        )
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Invalid goal",
        });
      }

      const numericAge =
        Number(age);

      const numericWeight =
        Number(weight);

      const numericHeight =
        Number(height);

      const numericMeals =
        Number(mealsPerDay);

      if (
        !numericAge ||
        numericAge < 1 ||
        numericAge > 120
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please enter a valid age",
        });
      }

      if (
        !numericWeight ||
        numericWeight < 1 ||
        numericWeight > 500
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please enter a valid weight",
        });
      }

      if (
        !numericHeight ||
        numericHeight < 30 ||
        numericHeight > 300
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Please enter a valid height",
        });
      }

      if (
        !numericMeals ||
        numericMeals < 3 ||
        numericMeals > 5
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Meals per day must be between 3 and 5",
        });
      }

      const normalizedAllergies =
        splitList(
          allergies
        );

      const normalizedAvoidFoods =
        splitList(
          avoidFoods
        );

      const normalizedHealthConditions =
        splitList(
          healthConditions
        );

      const normalizedCuisine =
        String(
          cuisine || ""
        ).trim();

      const normalizedOtherPreferences =
        String(
          otherPreferences ||
            ""
        ).trim();

      // =================================================
      // LOAD DATABASE RECIPES
      // =================================================

      let databaseRecipes = [];

      try {
        databaseRecipes =
          await Recipe.find({})
            .limit(100)
            .lean();
      } catch (error) {
        console.log(
          "Recipe database query failed:",
          error.message
        );
      }

      // =================================================
      // GEMINI
      // =================================================

      let generatedDays =
        null;

      let generatedBy =
        "gemini";

      try {
        console.log(
          "🤖 Calling Gemini for complete 7-day plan..."
        );

        const generated =
          await generateMealPlanWithGemini(
            {
              foodPreference,
              age: numericAge,
              weight:
                numericWeight,
              height:
                numericHeight,
              goal,

              allergies:
                normalizedAllergies,

              avoidFoods:
                normalizedAvoidFoods,

              healthConditions:
                normalizedHealthConditions,

              mealsPerDay:
                numericMeals,

              cuisine:
                normalizedCuisine,

              otherPreferences:
                normalizedOtherPreferences,

              databaseRecipes,
            }
          );

        if (
          generated &&
          Array.isArray(
            generated.days
          ) &&
          generated.days
            .length === 7
        ) {
          generatedDays =
            generated.days;

          console.log(
            "✅ Gemini generated 7-day plan successfully"
          );
        } else {
          throw new Error(
            "Gemini returned an invalid 7-day meal plan."
          );
        }
      } catch (geminiError) {
        console.error(
          "========================================"
        );

        console.error(
          "⚠️ GEMINI MEAL PLAN FAILED"
        );

        console.error(
          "Message:",
          geminiError?.message
        );

        console.error(
          "========================================"
        );

        generatedBy =
          "manual";
      }

      // =================================================
      // FALLBACK
      // =================================================

      if (!generatedDays) {
        console.log(
          "🔄 Using local fallback meal plan..."
        );

        generatedDays =
          createFallbackPlan({
            foodPreference,
            goal,
            mealsPerDay:
              numericMeals,
            cuisine:
              normalizedCuisine,
            allergies:
              normalizedAllergies,
            avoidFoods:
              normalizedAvoidFoods,
          });
      }

      // =================================================
      // NORMALIZE GENERATED DAYS
      // =================================================

      const weekStartDate =
        getMonday();

      const savedDays = [];

      for (
        let dayIndex = 0;
        dayIndex < 7;
        dayIndex++
      ) {
        const sourceDay =
          generatedDays[
            dayIndex
          ] || {};

        const dayDate =
          new Date(
            weekStartDate
          );

        dayDate.setDate(
          dayDate.getDate() +
            dayIndex
        );

        const sourceMeals =
          Array.isArray(
            sourceDay.meals
          )
            ? sourceDay.meals
            : [];

        /*
          If Gemini returned fewer meals,
          fill missing slots using the same
          food-preference fallback for this day.
        */

        let fallbackForDay =
          createFallbackPlan({
            foodPreference,
            goal,
            mealsPerDay:
              numericMeals,
            cuisine:
              normalizedCuisine,
            allergies:
              normalizedAllergies,
            avoidFoods:
              normalizedAvoidFoods,
          })[dayIndex];

        const normalizedMeals =
          [];

        for (
          let mealIndex = 0;
          mealIndex <
          numericMeals;
          mealIndex++
        ) {
          const sourceMeal =
            sourceMeals[
              mealIndex
            ] || {};

          let title =
            String(
              sourceMeal.title ||
                ""
            ).trim();

          /*
            If Gemini missed this slot,
            use a REAL fallback meal.
          */

          if (!title) {
            title =
              fallbackForDay
                ?.meals?.[
                mealIndex
              ]?.title ||
              "Vegetable Khichdi";
          }

          /*
            Never allow AI output to violate
            allergy / avoid-food filters.
          */

          if (
            !isMealAllowed(
              title,
              normalizedAllergies,
              normalizedAvoidFoods
            )
          ) {
            title =
              fallbackForDay
                ?.meals?.[
                mealIndex
              ]?.title ||
              "Vegetable Khichdi";

            /*
              If fallback is also blocked,
              find another safe meal.
            */

            if (
              !isMealAllowed(
                title,
                normalizedAllergies,
                normalizedAvoidFoods
              )
            ) {
              const safeFallback =
                fallbackForDay?.meals?.find(
                  (meal) =>
                    isMealAllowed(
                      meal.title,
                      normalizedAllergies,
                      normalizedAvoidFoods
                    )
                );

              if (
                safeFallback
              ) {
                title =
                  safeFallback.title;
              }
            }
          }

          const mealType =
            MEAL_TYPES[
              mealIndex
            ];

          const reason =
            String(
              sourceMeal.reason ||
                `Suggested for your ${goal} goal${
                  normalizedCuisine
                    ? ` with ${normalizedCuisine} preference`
                    : ""
                }.`
            ).trim();

          let recipeId =
            null;

          let recipeType =
            null;

          // =============================================
          // CHECK AI PROVIDED RECIPE ID
          // =============================================

          if (
            sourceMeal.recipeId
          ) {
            try {
              const existingRecipe =
                await Recipe.findById(
                  sourceMeal.recipeId
                ).lean();

              if (
                existingRecipe
              ) {
                recipeId =
                  existingRecipe._id;

                recipeType =
                  "Recipe";
              }
            } catch (error) {
              console.log(
                "Invalid recipe ID:",
                sourceMeal.recipeId
              );
            }
          }

          // =============================================
          // MATCH ADMIN RECIPE BY TITLE
          // =============================================

          if (!recipeId) {
            try {
              const existingRecipe =
                await Recipe.findOne({
                  $or: [
                    {
                      title:
                        title,
                    },
                    {
                      name:
                        title,
                    },
                  ],
                }).lean();

              if (
                existingRecipe
              ) {
                recipeId =
                  existingRecipe._id;

                recipeType =
                  "Recipe";
              }
            } catch (error) {
              console.log(
                "Recipe title lookup failed:",
                error.message
              );
            }
          }

          normalizedMeals.push({
            mealType,
            title,
            reason,
            recipeId,
            recipeType,
          });
        }

        savedDays.push({
          date: dayDate,
          meals:
            normalizedMeals,
        });
      }

      // =================================================
      // SAVE PREFERENCES
      // =================================================

      const preferences = {
        foodPreference,

        age:
          numericAge,

        weight:
          numericWeight,

        height:
          numericHeight,

        goal,

        allergies:
          normalizedAllergies,

        avoidFoods:
          normalizedAvoidFoods,

        healthConditions:
          normalizedHealthConditions,

        mealsPerDay:
          numericMeals,

        cuisine:
          normalizedCuisine,

        otherPreferences:
          normalizedOtherPreferences,
      };

      // =================================================
      // SAVE / UPDATE MEAL PLAN
      // =================================================

      let mealPlan =
        await MealPlan.findOne({
          userId,
          weekStartDate,
        });

      if (mealPlan) {
        mealPlan.preferences =
          preferences;

        mealPlan.days =
          savedDays;

        mealPlan.generatedBy =
          generatedBy;

        mealPlan.generatedAt =
          new Date();

        await mealPlan.save();
      } else {
        mealPlan =
          await MealPlan.create({
            userId,

            weekStartDate,

            preferences,

            days:
              savedDays,

            generatedBy,

            generatedAt:
              new Date(),
          });
      }

      const hydratedPlan =
        await hydrateMealPlan(
          mealPlan
        );

      console.log(
        "========================================"
      );

      console.log(
        "✅ MEAL PLAN SAVED SUCCESSFULLY"
      );

      console.log(
        "Generated by:",
        generatedBy
      );

      console.log(
        "========================================"
      );

      return res.status(200).json({
        success: true,

        quotaExceeded:
          false,

        mealPlan:
          hydratedPlan,
      });
    } catch (error) {
      console.error(
        "========================================"
      );

      console.error(
        "🔥 REAL MEAL PLAN ERROR"
      );

      console.error(
        "Error:",
        error
      );

      console.error(
        "========================================"
      );

      return res.status(500).json({
        success: false,

        quotaExceeded:
          false,

        message:
          "Failed to generate meal plan",

        error:
          process.env.NODE_ENV ===
          "development"
            ? error.message
            : undefined,
      });
    }
  };

// =====================================================
// ADD MEAL
// =====================================================

const addMeal =
  async (req, res) => {
    try {
      const userId =
        req.userId;

      const {
        date,
        mealType,
        recipeId,
        recipeType,
        title,
        reason,
      } = req.body;

      if (
        !date ||
        !mealType
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Date and meal type are required",
        });
      }

      const weekStartDate =
        getMonday();

      const mealPlan =
        await MealPlan.findOne({
          userId,
          weekStartDate,
        });

      if (!mealPlan) {
        return res.status(404).json({
          success: false,
          message:
            "Generate a meal plan first",
        });
      }

      const targetDate =
        new Date(date);

      targetDate.setHours(
        0,
        0,
        0,
        0
      );

      const day =
        mealPlan.days.find(
          (item) => {
            const itemDate =
              new Date(
                item.date
              );

            itemDate.setHours(
              0,
              0,
              0,
              0
            );

            return (
              itemDate.getTime() ===
              targetDate.getTime()
            );
          }
        );

      if (!day) {
        return res.status(404).json({
          success: false,
          message:
            "Selected day not found",
        });
      }

      day.meals =
        day.meals.filter(
          (meal) =>
            meal.mealType !==
            mealType
        );

      day.meals.push({
        mealType,

        title:
          title ||
          "Custom Meal",

        reason:
          reason ||
          "Added manually.",

        recipeId:
          recipeId ||
          null,

        recipeType:
          recipeType ||
          null,
      });

      await mealPlan.save();

      const hydratedPlan =
        await hydrateMealPlan(
          mealPlan
        );

      return res.status(200).json({
        success: true,
        mealPlan:
          hydratedPlan,
      });
    } catch (error) {
      console.error(
        "ADD MEAL ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to add meal",
      });
    }
  };

// =====================================================
// REMOVE MEAL
// =====================================================

const removeMeal =
  async (req, res) => {
    try {
      const userId =
        req.userId;

      const {
        date,
        mealType,
      } = req.body;

      if (
        !date ||
        !mealType
      ) {
        return res.status(400).json({
          success: false,
          message:
            "Date and meal type are required",
        });
      }

      const weekStartDate =
        getMonday();

      const mealPlan =
        await MealPlan.findOne({
          userId,
          weekStartDate,
        });

      if (!mealPlan) {
        return res.status(404).json({
          success: false,
          message:
            "Meal plan not found",
        });
      }

      const targetDate =
        new Date(date);

      targetDate.setHours(
        0,
        0,
        0,
        0
      );

      const day =
        mealPlan.days.find(
          (item) => {
            const itemDate =
              new Date(
                item.date
              );

            itemDate.setHours(
              0,
              0,
              0,
              0
            );

            return (
              itemDate.getTime() ===
              targetDate.getTime()
            );
          }
        );

      if (!day) {
        return res.status(404).json({
          success: false,
          message:
            "Selected day not found",
        });
      }

      day.meals =
        day.meals.filter(
          (meal) =>
            meal.mealType !==
            mealType
        );

      await mealPlan.save();

      const hydratedPlan =
        await hydrateMealPlan(
          mealPlan
        );

      return res.status(200).json({
        success: true,
        mealPlan:
          hydratedPlan,
      });
    } catch (error) {
      console.error(
        "REMOVE MEAL ERROR:",
        error
      );

      return res.status(500).json({
        success: false,
        message:
          "Failed to remove meal",
      });
    }
  };

// =====================================================
// EXPORT
// =====================================================

module.exports = {
  getMealPlan,
  generateMealPlan,
  addMeal,
  removeMeal,
};