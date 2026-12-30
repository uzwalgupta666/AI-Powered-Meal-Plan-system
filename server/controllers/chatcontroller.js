const { GoogleGenAI } = require("@google/genai");

const Chat = require("../models/Chat");
const Recipe = require("../models/recipe");

const ai = new GoogleGenAI({
  apiKey: process.env.GEMINI_API_KEY
});

// ======================================================
// BASIC HELPERS
// ======================================================

const sleep = (ms) =>
  new Promise((resolve) => setTimeout(resolve, ms));

// ======================================================
// LANGUAGE DETECTION
// ======================================================

const detectLanguage = (text) => {
  const lower = text.toLowerCase();

  const hinglishWords = [
    "bhai",
    "mujhe",
    "mere",
    "mere paas",
    "mujhko",
    "kya",
    "kaise",
    "kaisa",
    "kaisi",
    "bana",
    "banao",
    "banana",
    "chahiye",
    "hai",
    "haan",
    "nahi",
    "nahin",
    "acha",
    "accha",
    "achha",
    "kuch",
    "bata",
    "batao",
    "dikhao",
    "karna",
    "karo",
    "krna",
    "krdo",
    "khana",
    "khane",
    "pakana",
    "pakao"
  ];

  const hasHinglish = hinglishWords.some((word) =>
    lower.includes(word)
  );

  return hasHinglish ? "hinglish" : "english";
};

// ======================================================
// TEXT NORMALIZATION
// ======================================================

const normalizeText = (text) => {
  return text
    .toLowerCase()
    .replace(/[^a-zA-Z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
};

// ======================================================
// AI CHEF DOMAIN GUARD
// ======================================================

const isKitchenRelated = (text) => {
  const lower = normalizeText(text);

  if (!lower) {
    return false;
  }

  // ----------------------------------------------------
  // Explicitly blocked non-kitchen topics
  // ----------------------------------------------------

  const blockedPatterns = [
    // Programming / coding
    /\b(write|create|make|generate|give|show)\b.*\b(code|program|script|function|class|api|algorithm)\b/i,
    /\b(python|javascript|java|typescript|c\+\+|c#|php|html|css|react|nodejs|node js|mongodb|sql|git|github)\b/i,
    /\b(programming|coding|debug|debugging|compiler|terminal|powershell)\b/i,

    // Cybersecurity / hacking
    /\b(hack|hacking|cybersecurity|cyber security|kali linux|metasploit|nmap|phishing|malware|exploit|payload|ddos|password cracking)\b/i,

    // General technical topics
    /\b(operating system|linux command|computer network|networking|database query|software engineering)\b/i,

    // School/general unrelated subjects
    /\b(math|mathematics|physics|chemistry|history|geography|politics|election|stock market|cryptocurrency)\b/i,

    // Creative/general unrelated requests
    /\b(write me a poem|write a story|essay about|resume|cv|email draft)\b/i
  ];

  if (
    blockedPatterns.some((pattern) =>
      pattern.test(text)
    )
  ) {
    return false;
  }

  // ----------------------------------------------------
  // Strong kitchen / food indicators
  // ----------------------------------------------------

  const kitchenWords = [
    "food",
    "cook",
    "cooking",
    "recipe",
    "recipes",
    "dish",
    "dishes",
    "meal",
    "meals",
    "breakfast",
    "lunch",
    "dinner",
    "snack",
    "dessert",
    "ingredient",
    "ingredients",
    "kitchen",
    "chef",
    "bake",
    "baking",
    "boil",
    "fry",
    "roast",
    "grill",
    "steam",
    "curry",
    "soup",
    "salad",
    "rice",
    "roti",
    "chapati",
    "paratha",
    "paneer",
    "dal",
    "lentil",
    "potato",
    "aloo",
    "tomato",
    "onion",
    "garlic",
    "ginger",
    "cheese",
    "milk",
    "curd",
    "yogurt",
    "butter",
    "flour",
    "atta",
    "maida",
    "bread",
    "egg",
    "chicken",
    "mutton",
    "fish",
    "prawn",
    "vegetable",
    "vegetables",
    "fruit",
    "fruits",
    "masala",
    "spice",
    "spices",
    "salt",
    "sugar",
    "oil",
    "ghee",
    "healthy meal",
    "healthy food",
    "calories",
    "protein",
    "nutrition",
    "servings",
    "serving",
    "hungry",
    "eat",
    "eating",
    "khana",
    "khane",
    "pakana",
    "banao",
    "banau",
    "bana",
    "bhook",
    "nashta",
    "sabzi",
    "tadka",
    "masala"
  ];

  if (
    kitchenWords.some((word) =>
      lower.includes(word)
    )
  ) {
    return true;
  }

  // ----------------------------------------------------
  // Normal greetings / confirmations are allowed
  // ----------------------------------------------------

  const allowedShortMessages = [
    "hi",
    "hello",
    "hey",
    "hii",
    "hlo",
    "namaste",
    "namaskar",
    "yes",
    "yeah",
    "yep",
    "ok",
    "okay",
    "sure",
    "haan",
    "ha",
    "ji",
    "thanks",
    "thank you",
    "good morning",
    "good evening",
    "good night"
  ];

  if (
    allowedShortMessages.includes(lower)
  ) {
    return true;
  }

  // ----------------------------------------------------
  // Common cooking-style sentences
  // ----------------------------------------------------

  const cookingPatterns = [
    /\bwhat can i cook\b/i,
    /\bwhat should i cook\b/i,
    /\bwhat can i make\b/i,
    /\bwhat should i make\b/i,
    /\bwhat can we cook\b/i,
    /\bsuggest.*(meal|recipe|dish|food)\b/i,
    /\brecommend.*(meal|recipe|dish|food)\b/i,
    /\bhow.*make\b/i,
    /\bhow.*cook\b/i,
    /\bhow.*prepare\b/i,
    /\bhow.*bake\b/i,
    /\bhow.*fry\b/i,
    /\bkya bana\b/i,
    /\bkya banau\b/i,
    /\bkya bana sakta\b/i,
    /\bkya bana sakti\b/i,
    /\bkuch bana\b/i,
    /\brecipe bata\b/i,
    /\brecipe do\b/i
  ];

  if (
    cookingPatterns.some((pattern) =>
      pattern.test(text)
    )
  ) {
    return true;
  }

  // ----------------------------------------------------
  // Unknown single food/dish names should be allowed.
  //
  // Example:
  // "pani puri"
  // "ramen"
  // "sushi"
  // "misal pav"
  //
  // We don't want to hardcode every food in the world.
  // ----------------------------------------------------

  const words = lower.split(" ").filter(Boolean);

  if (
    words.length <= 4 &&
    !blockedPatterns.some((pattern) =>
      pattern.test(text)
    )
  ) {
    return true;
  }

  return false;
};

// ======================================================
// DOMAIN GUARD RESPONSE
// ======================================================

const getDomainGuardMessage = (language) => {
  if (language === "hinglish") {
    return "Bhai, main sirf food, cooking, recipes, ingredients aur meal planning se related help ke liye bana hoon. 🍳\n\nKoi ingredient ya dish batao, main tumhe recipe ya cooking guidance de deta hoon.";
  }

  return "I'm your Smart Kitchen AI Chef, so I can help with food, cooking, recipes, ingredients, nutrition, and meal planning.\n\nTell me what ingredients or dish you're interested in, and I'll help you cook it.";
};

// ======================================================
// KEYWORD EXTRACTION
// ======================================================

const extractKeywords = (text) => {
  const stopWords = new Set([
    "i",
    "me",
    "my",
    "we",
    "you",
    "your",
    "have",
    "has",
    "had",
    "got",
    "get",
    "with",
    "and",
    "or",
    "the",
    "this",
    "that",
    "these",
    "those",
    "a",
    "an",
    "is",
    "are",
    "am",
    "was",
    "were",
    "be",
    "been",
    "it",
    "its",
    "what",
    "which",
    "who",
    "when",
    "where",
    "why",
    "how",
    "can",
    "could",
    "would",
    "should",
    "do",
    "does",
    "did",
    "to",
    "make",
    "cook",
    "cooking",
    "prepare",
    "prepared",
    "recipe",
    "recipes",
    "suggest",
    "suggestion",
    "tell",
    "give",
    "please",
    "want",
    "need",
    "like",
    "from",
    "for",
    "in",
    "on",
    "of",
    "today",
    "tomorrow",
    "something",
    "anything",
    "thing",
    "dish",
    "dishes",
    "food",
    "using",
    "use",
    "me",
    "batao",
    "bata",
    "mujhe",
    "mere",
    "paas",
    "hai",
    "haan",
    "kya",
    "kaise",
    "kaisa",
    "chahiye",
    "bhai"
  ]);

  const words = normalizeText(text)
    .split(" ")
    .filter(
      (word) =>
        word.length >= 3 &&
        !stopWords.has(word)
    );

  return [...new Set(words)];
};

// ======================================================
// INTENT DETECTION
// ======================================================

const detectIntent = (text) => {
  const lower = normalizeText(text);

  if (
    /^(hi|hello|hey|hii|hlo|namaste|namaskar)$/.test(
      lower
    )
  ) {
    return "greeting";
  }

  if (
    lower.includes("ingredient") ||
    lower.includes("ingredients")
  ) {
    return "ingredients";
  }

  if (
    lower.includes("step") ||
    lower.includes("steps") ||
    lower.includes("how to make") ||
    lower.includes("method") ||
    lower.includes("process") ||
    lower.includes("kaise ban") ||
    lower.includes("banane ka tarika")
  ) {
    return "steps";
  }

  if (
    lower.includes("serving") ||
    lower.includes("servings") ||
    lower.includes("people") ||
    lower.includes("persons") ||
    lower.includes("logon") ||
    lower.includes("logo")
  ) {
    return "servings";
  }

  if (
    lower.includes("healthy") ||
    lower.includes("health")
  ) {
    return "healthy";
  }

  if (
    lower.includes("quick") ||
    lower.includes("fast") ||
    lower.includes("easy") ||
    lower.includes("jaldi")
  ) {
    return "quick";
  }

  if (
    lower.includes("suggest") ||
    lower.includes("recommend") ||
    lower.includes("what can i") ||
    lower.includes("what should i") ||
    lower.includes("what can we") ||
    lower.includes("kya bana") ||
    lower.includes("kya banau") ||
    lower.includes("kuch bana") ||
    lower.includes("recipe")
  ) {
    return "recipe_search";
  }

  if (
    /^(yes|yeah|yep|haan|ha|ji|sure|okay|ok|yes please|haan bhai)$/.test(
      lower
    )
  ) {
    return "yes";
  }

  if (
    lower.includes("no") ||
    lower.includes("nahi") ||
    lower.includes("nahin")
  ) {
    return "no";
  }

  return "general";
};

// ======================================================
// EXTRACT SERVINGS
// ======================================================

const extractServings = (text) => {
  const match = text.match(
    /(\d+)\s*(servings?|people|persons?|log|logo)/i
  );

  if (match) {
    return Number(match[1]);
  }

  return null;
};

// ======================================================
// SEARCH MONGODB
// ======================================================

const searchDatabaseRecipes = async (keywords) => {
  if (!keywords.length) {
    return [];
  }

  const conditions = [];

  keywords.forEach((keyword) => {
    const safeKeyword = keyword.replace(
      /[.*+?^${}()|[\]\\]/g,
      "\\$&"
    );

    const regex = new RegExp(
      safeKeyword,
      "i"
    );

    conditions.push(
      { title: regex },
      { description: regex },
      { cuisine: regex },
      { mealType: regex },
      { "ingredients.name": regex },
      { dietaryTags: regex }
    );
  });

  const recipes = await Recipe.find({
    $or: conditions
  })
    .limit(30)
    .select(
      "title description image cuisine mealType servings cookingTime difficulty ingredients steps nutrition dietaryTags"
    );

  const scoredRecipes = recipes.map((recipe) => {
    let score = 0;

    const title =
      recipe.title?.toLowerCase() || "";

    const description =
      recipe.description?.toLowerCase() || "";

    const cuisine =
      recipe.cuisine?.toLowerCase() || "";

    const mealType =
      recipe.mealType?.toLowerCase() || "";

    const ingredientText = (
      recipe.ingredients || []
    )
      .map((item) =>
        item.name.toLowerCase()
      )
      .join(" ");

    const dietaryText = (
      recipe.dietaryTags || []
    )
      .join(" ")
      .toLowerCase();

    const searchableText = `
      ${title}
      ${description}
      ${cuisine}
      ${mealType}
      ${ingredientText}
      ${dietaryText}
    `;

    keywords.forEach((keyword) => {
      if (searchableText.includes(keyword)) {
        score++;
      }

      if (title.includes(keyword)) {
        score += 2;
      }

      if (ingredientText.includes(keyword)) {
        score += 2;
      }
    });

    return {
      recipe,
      score
    };
  });

  scoredRecipes.sort(
    (a, b) => b.score - a.score
  );

  return scoredRecipes
    .filter((item) => item.score > 0)
    .slice(0, 5)
    .map((item) => item.recipe);
};

// ======================================================
// FIND PREVIOUS RECIPE FROM CHAT
// ======================================================

const findPreviousRecipe = async (chat) => {
  if (!chat || !chat.messages?.length) {
    return null;
  }

  const recentMessages =
    chat.messages.slice(-8);

  const text = recentMessages
    .map((message) => message.content)
    .join(" ");

  const recipes = await Recipe.find({})
    .limit(100)
    .select(
      "title description image cuisine mealType servings cookingTime difficulty ingredients steps nutrition dietaryTags"
    );

  const lowerText = text.toLowerCase();

  const matched = recipes.find((recipe) =>
    lowerText.includes(
      recipe.title.toLowerCase()
    )
  );

  return matched || null;
};

// ======================================================
// FORMAT RECIPE SUMMARY
// ======================================================

const formatRecipeSummary = (
  recipe,
  language = "english"
) => {
  if (language === "hinglish") {
    return `Mujhe tumhare ingredients ke liye ye recipe mili:

### ${recipe.title}

${recipe.description || "Ye ek tasty homemade recipe hai."}

**Cuisine:** ${
      recipe.cuisine || "Not specified"
    }  
**Meal Type:** ${
      recipe.mealType || "Not specified"
    }  
**Cooking Time:** ${
      recipe.cookingTime
        ? `${recipe.cookingTime} minutes`
        : "Not specified"
    }  
**Difficulty:** ${
      recipe.difficulty || "Easy"
    }  
**Servings:** ${recipe.servings}

Agar chaho to main **ingredients** ya **cooking steps** bata sakta hoon.`;
  }

  return `I found a recipe that matches your ingredients:

### ${recipe.title}

${recipe.description || "A delicious homemade recipe."}

**Cuisine:** ${
    recipe.cuisine || "Not specified"
  }  
**Meal Type:** ${
    recipe.mealType || "Not specified"
  }  
**Cooking Time:** ${
    recipe.cookingTime
      ? `${recipe.cookingTime} minutes`
      : "Not specified"
  }  
**Difficulty:** ${
    recipe.difficulty || "Easy"
  }  
**Servings:** ${recipe.servings}

Would you like me to show you the **ingredients** or the **cooking steps**?`;
};

// ======================================================
// FORMAT INGREDIENTS
// ======================================================

const formatIngredients = (
  recipe,
  requestedServings = null,
  language = "english"
) => {
  const originalServings =
    Number(recipe.servings) || 1;

  const targetServings =
    requestedServings || originalServings;

  const multiplier =
    targetServings / originalServings;

  const ingredients =
    recipe.ingredients
      .map((item) => {
        let quantity = item.quantity;

        const numericMatch =
          String(quantity).match(
            /^(\d+(?:\.\d+)?)\s*(.*)$/
          );

        if (numericMatch) {
          const number =
            Number(numericMatch[1]);

          const unit =
            numericMatch[2] || "";

          const scaled =
            Math.round(
              number * multiplier * 100
            ) / 100;

          quantity = `${scaled}${
            unit ? ` ${unit}` : ""
          }`;
        }

        return `- ${quantity} ${item.name}`;
      })
      .join("\n");

  if (language === "hinglish") {
    return `### Ingredients

**Servings:** ${targetServings}

${ingredients}

Ye quantities approximately ${
      targetServings !== originalServings
        ? `adjust ki gayi hain ${targetServings} servings ke liye.`
        : "original recipe ke according hain."
    }`;
  }

  return `### Ingredients

**Servings:** ${targetServings}

${ingredients}

${
  targetServings !== originalServings
    ? `Quantities have been adjusted for ${targetServings} servings.`
    : ""
}`;
};

// ======================================================
// FORMAT STEPS
// ======================================================

const formatSteps = (
  recipe,
  language = "english"
) => {
  const steps = recipe.steps
    .map(
      (step, index) =>
        `${index + 1}. ${step}`
    )
    .join("\n");

  if (language === "hinglish") {
    return `### Cooking Steps

${steps}

Agar kisi step me doubt ho to mujhe batao, main usko detail me explain kar dunga.`;
  }

  return `### Cooking Steps

${steps}

If you need help with any step, just ask me and I'll explain it.`;
};

// ======================================================
// SEND MESSAGE
// ======================================================

const sendMessage = async (req, res) => {
  try {
    const { message, chatId } = req.body;

    if (!message || !message.trim()) {
      return res.status(400).json({
        success: false,
        message: "Message is required"
      });
    }

    const userMessage = message.trim();

    const language =
      detectLanguage(userMessage);

    // ==================================================
    // DOMAIN GUARD
    //
    // IMPORTANT:
    // This happens BEFORE chat creation and BEFORE Gemini.
    // So an invalid programming/cyber/general query
    // never reaches Gemini.
    // ==================================================

    if (!isKitchenRelated(userMessage)) {
      return res.status(400).json({
        success: false,
        domainBlocked: true,
        message:
          getDomainGuardMessage(language)
      });
    }

    const intent =
      detectIntent(userMessage);

    const requestedServings =
      extractServings(userMessage);

    // ==================================================
    // FIND OR CREATE CHAT
    // ==================================================

    let chat;

    if (chatId) {
      chat = await Chat.findOne({
        _id: chatId,
        userId: req.userId
      });
    }

    if (!chat) {
      chat = await Chat.create({
        userId: req.userId,
        title: userMessage.slice(0, 50),
        messages: []
      });
    }

    // ==================================================
    // SAVE USER MESSAGE
    // ==================================================

    chat.messages.push({
      role: "user",
      content: userMessage
    });

    // ==================================================
    // GET PREVIOUS RECIPE CONTEXT
    // ==================================================

    let previousRecipe =
      await findPreviousRecipe(chat);

    // ==================================================
    // GREETING
    // ==================================================

    if (intent === "greeting") {
      const greeting =
        language === "hinglish"
          ? "Hey bhai! 👋 Main tumhara Smart Kitchen AI Chef hoon. Tumhare paas jo ingredients hain wo batao, main recipe suggest karne me help karunga."
          : "Hi! 👋 I'm your Smart Kitchen AI Chef. Tell me what ingredients you have, and I'll help you find something delicious to cook.";

      chat.messages.push({
        role: "assistant",
        content: greeting
      });

      chat.lastMessageAt =
        new Date();

      await chat.save();

      return res.status(200).json({
        success: true,
        source: "local",
        chatId: chat._id,
        message: greeting,
        recipes: []
      });
    }

    // ==================================================
    // INGREDIENTS
    // ==================================================

    if (
      intent === "ingredients" &&
      previousRecipe
    ) {
      const response =
        formatIngredients(
          previousRecipe,
          requestedServings,
          language
        );

      chat.messages.push({
        role: "assistant",
        content: response
      });

      chat.lastMessageAt =
        new Date();

      await chat.save();

      return res.status(200).json({
        success: true,
        source: "mongodb",
        chatId: chat._id,
        message: response,
        recipes: [previousRecipe]
      });
    }

    // ==================================================
    // STEPS
    // ==================================================

    if (
      intent === "steps" &&
      previousRecipe
    ) {
      const response =
        formatSteps(
          previousRecipe,
          language
        );

      chat.messages.push({
        role: "assistant",
        content: response
      });

      chat.lastMessageAt =
        new Date();

      await chat.save();

      return res.status(200).json({
        success: true,
        source: "mongodb",
        chatId: chat._id,
        message: response,
        recipes: [previousRecipe]
      });
    }

    // ==================================================
    // YES
    // ==================================================

    if (
      intent === "yes" &&
      previousRecipe
    ) {
      const response =
        formatIngredients(
          previousRecipe,
          null,
          language
        ) +
        "\n\n" +
        (language === "hinglish"
          ? "Agar chaho to main ab cooking steps bhi bata deta hoon."
          : "If you want, I can also walk you through the cooking steps.");

      chat.messages.push({
        role: "assistant",
        content: response
      });

      chat.lastMessageAt =
        new Date();

      await chat.save();

      return res.status(200).json({
        success: true,
        source: "mongodb",
        chatId: chat._id,
        message: response,
        recipes: [previousRecipe]
      });
    }

    // ==================================================
    // COLLECT CONVERSATION CONTEXT
    // ==================================================

    const previousUserMessages =
      chat.messages
        .filter(
          (item) => item.role === "user"
        )
        .map(
          (item) => item.content
        );

    const fullConversationText =
      previousUserMessages.join(" ");

    const keywords =
      extractKeywords(
        fullConversationText
      );

    console.log(
      "AI Chef language:",
      language
    );

    console.log(
      "AI Chef intent:",
      intent
    );

    console.log(
      "AI Chef keywords:",
      keywords
    );

    // ==================================================
    // SEARCH MONGODB FIRST
    // ==================================================

    const recipes =
      await searchDatabaseRecipes(
        keywords
      );

    console.log(
      "MongoDB recipes found:",
      recipes.length
    );

    // ==================================================
    // FIRST INGREDIENT STYLE MESSAGE
    // ==================================================

    const userHasOnlyIngredientStyleMessage =
      intent === "general" &&
      keywords.length > 0 &&
      !previousRecipe;

    if (
      userHasOnlyIngredientStyleMessage &&
      recipes.length > 0
    ) {
      const response =
        language === "hinglish"
          ? `Nice! ${keywords.join(", ")} se kuch tasty bana sakte hain. 😋

Tumhe kya chahiye?

- Quick dinner
- Healthy meal
- Simple recipe

Bas preference batao, main tumhare ingredients ke basis par recipe suggest karta hoon.`
          : `Nice! You have ${keywords.join(", ")}. There are some recipes I can suggest.

What would you prefer?

- Quick dinner
- Healthy meal
- Simple recipe

Tell me your preference and I'll find a recipe based on what you have.`;

      chat.messages.push({
        role: "assistant",
        content: response
      });

      chat.lastMessageAt =
        new Date();

      await chat.save();

      return res.status(200).json({
        success: true,
        source: "mongodb",
        chatId: chat._id,
        message: response,
        recipes
      });
    }

    // ==================================================
    // RECIPE SEARCH / QUICK / HEALTHY / SERVINGS
    // ==================================================

    if (
      intent === "recipe_search" ||
      intent === "quick" ||
      intent === "healthy" ||
      intent === "servings"
    ) {
      if (recipes.length > 0) {
        const bestRecipe =
          recipes[0];

        const response =
          formatRecipeSummary(
            bestRecipe,
            language
          );

        chat.messages.push({
          role: "assistant",
          content: response
        });

        chat.lastMessageAt =
          new Date();

        await chat.save();

        return res.status(200).json({
          success: true,
          source: "mongodb",
          chatId: chat._id,
          message: response,
          recipes
        });
      }
    }

    // ==================================================
    // GENERAL LOCAL FALLBACK
    // ==================================================

    if (
      recipes.length > 0 &&
      !previousRecipe
    ) {
      const bestRecipe =
        recipes[0];

      const response =
        formatRecipeSummary(
          bestRecipe,
          language
        );

      chat.messages.push({
        role: "assistant",
        content: response
      });

      chat.lastMessageAt =
        new Date();

      await chat.save();

      return res.status(200).json({
        success: true,
        source: "mongodb",
        chatId: chat._id,
        message: response,
        recipes
      });
    }

    // ==================================================
    // GEMINI FALLBACK
    // ==================================================

    const prompt = `
You are Smart Kitchen AI Chef.

You are ONLY a food and cooking assistant.

Allowed topics:
- Cooking
- Recipes
- Ingredients
- Food
- Meals
- Meal planning
- Nutrition related to food
- Cooking techniques
- Food preparation
- Kitchen-related questions

DO NOT answer programming, coding, cybersecurity,
hacking, mathematics, politics, operating systems,
general computer questions, or unrelated requests.

If the user asks something outside the kitchen/food domain,
politely redirect them to food and cooking.

User language:
${language}

Conversation:
${chat.messages
  .slice(-10)
  .map(
    (item) =>
      `${item.role}: ${item.content}`
  )
  .join("\n")}

User's latest message:
${userMessage}

Rules:
- Respond in the user's language style.
- If the user uses Hinglish, use natural Hinglish.
- If the user uses English, use English.
- Be practical and conversational.
- Do not claim a recipe exists in the Smart Kitchen database.
- Do not mention MongoDB.
- Do not mention internal systems.
- Do not answer unrelated technical questions.
- If you need more food-related information, ask a simple follow-up question.
`;

    let response;

    const maxRetries = 3;

    for (
      let attempt = 0;
      attempt <= maxRetries;
      attempt++
    ) {
      try {
        response =
          await ai.models.generateContent({
            model: "gemini-3.8-flash",
            contents: prompt
          });

        break;
      } catch (error) {
        const status =
          error.status;

        if (status === 429) {
          throw error;
        }

        if (
          status !== 503 &&
          status !== 500 &&
          status !== 502 &&
          status !== 504
        ) {
          throw error;
        }

        if (
          attempt === maxRetries
        ) {
          throw error;
        }

        const delay =
          1500 *
          Math.pow(
            2,
            attempt
          );

        console.log(
          `Gemini temporarily unavailable. Retry ${
            attempt + 1
          }/${maxRetries} after ${delay}ms`
        );

        await sleep(delay);
      }
    }

    const aiMessage =
      response?.text ||
      (
        language === "hinglish"
          ? "Sorry bhai, abhi response generate nahi ho paya."
          : "Sorry, I couldn't generate a response right now."
      );

    chat.messages.push({
      role: "assistant",
      content: aiMessage
    });

    chat.lastMessageAt =
      new Date();

    await chat.save();

    return res.status(200).json({
      success: true,
      source: "gemini",
      chatId: chat._id,
      message: aiMessage,
      recipes: []
    });

  } catch (error) {
    console.error(
      "AI chat error:",
      error
    );

    if (error.status === 429) {
      return res.status(429).json({
        success: false,
        quotaExceeded: true,
        message:
          "AI Chef's Gemini limit has been reached, but database recipes are still available."
      });
    }

    return res.status(500).json({
      success: false,
      quotaExceeded: false,
      message:
        "AI assistant is temporarily unavailable. Please try again."
    });
  }
};

// ======================================================
// GET CHAT HISTORY
// ======================================================

const getChatHistory = async (req, res) => {
  try {
    const chats = await Chat.find({
      userId: req.userId
    })
      .sort({
        lastMessageAt: -1
      })
      .select(
        "_id title lastMessageAt createdAt updatedAt"
      );

    return res.status(200).json({
      success: true,
      chats
    });

  } catch (error) {
    console.error(
      "Get chat history error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to load chat history."
    });
  }
};

// ======================================================
// GET SINGLE CHAT
// ======================================================

const getChatById = async (req, res) => {
  try {
    const chat = await Chat.findOne({
      _id: req.params.id,
      userId: req.userId
    });

    if (!chat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found."
      });
    }

    return res.status(200).json({
      success: true,
      chat
    });

  } catch (error) {
    console.error(
      "Get chat error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to load this chat."
    });
  }
};

// ======================================================
// DELETE CHAT
// ======================================================

const deleteChat = async (req, res) => {
  try {
    const deletedChat =
      await Chat.findOneAndDelete({
        _id: req.params.id,
        userId: req.userId
      });

    if (!deletedChat) {
      return res.status(404).json({
        success: false,
        message: "Chat not found."
      });
    }

    return res.status(200).json({
      success: true,
      message: "Chat deleted successfully."
    });

  } catch (error) {
    console.error(
      "Delete chat error:",
      error
    );

    return res.status(500).json({
      success: false,
      message:
        "Unable to delete this chat."
    });
  }
};

// ======================================================
// EXPORTS
// ======================================================

module.exports = {
  sendMessage,
  getChatHistory,
  getChatById,
  deleteChat
};