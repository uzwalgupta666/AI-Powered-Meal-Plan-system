import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import axios from "axios";

import {
  ChefHat,
  Search,
  CalendarDays,
  Refrigerator,
  Sparkles,
  User,
  ArrowRight,
  Clock3,
  Flame,
  Heart
} from "lucide-react";

import "./Home.css";
import kitchenHeroImg from "../assets/kitchen_hero.jpg";

function Home() {
  const navigate = useNavigate();

  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);
  const [recipes, setRecipes] = useState([]);
  const [savedCount, setSavedCount] = useState(0);
  const [recipesLoading, setRecipesLoading] = useState(true);

  useEffect(() => {
    const fetchProfile = async () => {
      const token = localStorage.getItem("token");

      if (!token) {
        navigate("/login");
        return;
      }

      try {
        const response = await axios.get(
          "http://localhost:5000/api/user/profile",
          {
            headers: {
              Authorization: `Bearer ${token}`
            }
          }
        );

        setUser(response.data.user);
      } catch (error) {
        console.error("Profile error:", error);
        localStorage.removeItem("token");
        navigate("/login");
      } finally {
        setLoading(false);
      }
    };

    const fetchRecipes = async () => {
      try {
        const response = await axios.get(
          "http://localhost:5000/api/recipes"
        );

        setRecipes(response.data.recipes || []);
      } catch (error) {
        console.error("Recipes error:", error);
      } finally {
        setRecipesLoading(false);
      }
    };

    fetchProfile();
    fetchRecipes();
    fetchSavedCount()
  }, [navigate]);

  const fetchSavedCount = async () => {
  try {
    const token = localStorage.getItem("token");

    if (!token) return;

    const response = await axios.get(
      "http://localhost:5000/api/saved-recipes",
      {
        headers: {
          Authorization: `Bearer ${token}`
        }
      }
    );

    setSavedCount(response.data.count || 0);
  } catch (error) {
    console.error("Failed to fetch saved recipes:", error);
    setSavedCount(0);
  }
};

  const handleLogout = () => {
    localStorage.removeItem("token");
    navigate("/login");
  };

  const getGreeting = () => {
    const hour = new Date().getHours();

    if (hour < 12) return "Good morning";
    if (hour < 17) return "Good afternoon";
    return "Good evening";
  };

  if (loading) {
    return (
      <div className="loading-screen">
        Preparing your kitchen...
      </div>
    );
  }

  return (
    <div className="home-page">

      {/* NAVBAR */}
      <header className="home-navbar">
        <div className="brand">
          <div className="brand-icon">
            <ChefHat size={21} />
          </div>

          <span>Smart Kitchen</span>
        </div>

        <div className="nav-right">
          <button
            className="profile-mini"
            aria-label="Open profile"
            title="View Profile"
            onClick={() => navigate("/profile")}
          >
            {user?.name?.charAt(0)?.toUpperCase() || "U"}
          </button>

          <button
            className="logout-btn"
            onClick={handleLogout}
          >
            Logout
          </button>
        </div>
      </header>


      <main className="home-content">

        {/* HERO */}
        <section className="hero-section">

          <div className="hero-text">

            <div className="hero-greeting">
              {getGreeting()} {user?.name || "User"} ☀️
            </div>

            <h1 className="hero-title">
              What's cooking <span>today?</span>
            </h1>

            <p className="hero-description">
              Turn the ingredients in your kitchen into delicious
              meals with your smart cooking assistant.
            </p>

            {/* DESKTOP SEARCH */}
            <div className="search-box">

              <Search
                className="search-icon"
                size={19}
              />

              <input
                type="text"
                placeholder="Search recipes or ingredients..."
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    navigate("/meal-search");
                  }
                }}
              />

              <button
                className="search-button"
                onClick={() => navigate("/meal-search")}
              >
                Search
                <ArrowRight size={17} />
              </button>

            </div>


            {/* MOBILE BUTTON */}
            <button
              className="hero-primary-btn"
              onClick={() => navigate("/meal-search")}
            >
              <Sparkles size={17} />
              Start Cooking
              <ArrowRight size={16} />
            </button>

          </div>


          {/* HERO VISUAL */}
          <div
            className="hero-visual"
            aria-hidden="true"
          >
            <div className="hero-image-wrapper">
              <img
                src={kitchenHeroImg}
                alt="Fresh culinary kitchen ingredients"
                className="hero-kitchen-img"
              />
              <div className="hero-image-overlay"></div>
            </div>

            <div className="hero-food-card">
              <div className="hero-food-card-icon">
                <ChefHat
                  size={24}
                  strokeWidth={2}
                />
              </div>

              <div className="hero-food-card-text">
                <strong>Cook Smarter</strong>
                <span>Fresh & Healthy AI Meals</span>
              </div>
            </div>
          </div>

        </section>


        {/* QUICK ACTIONS */}
        <section>

          <div className="section-header">
            <div>
              <h2>
                What would you like to do?
              </h2>

              <p>
                Smart tools designed for your everyday kitchen
              </p>
            </div>
          </div>


          <div className="quick-grid">

            {/* AI CHEF */}
            <button
              className="action-card"
              onClick={() => navigate("/ai-chef")}
            >
              <div className="action-top">

                <div className="action-icon action-icon-purple">
                  <Sparkles size={21} />
                </div>

                <ArrowRight
                  size={18}
                  className="action-arrow"
                />

              </div>

              <h3>AI Chef</h3>

              <p>
                Get instant cooking advice, substitutions and
                recipe ideas from your AI assistant.
              </p>
            </button>


            {/* MEAL SEARCH */}
            <button
              className="action-card"
              onClick={() => navigate("/meal-search")}
            >
              <div className="action-top">

                <div className="action-icon">
                  <Search size={21} />
                </div>

                <ArrowRight
                  size={18}
                  className="action-arrow"
                />

              </div>

              <h3>Meal Search</h3>

              <p>
                Find recipes based on the ingredients you
                already have at home.
              </p>
            </button>


            {/* MEAL PLANNING */}
            <button
              className="action-card"
              onClick={() => navigate("/meal-plan")}
            >
              <div className="action-top">

                <div className="action-icon">
                  <CalendarDays size={21} />
                </div>

                <ArrowRight
                  size={18}
                  className="action-arrow"
                />

              </div>

              <h3>Meal Planning</h3>

              <p>
                Organize breakfast, lunch and dinner for your
                entire week.
              </p>
            </button>


            {/* PANTRY */}
            <button
              className="action-card"
              onClick={() => navigate("/pantry")}
            >
              <div className="action-top">

                <div className="action-icon">
                  <Refrigerator size={21} />
                </div>

                <ArrowRight
                  size={18}
                  className="action-arrow"
                />

              </div>

              <h3>My Pantry</h3>

              <p>
                Keep track of ingredients and reduce food
                waste by using items before they expire.
              </p>
            </button>

          </div>

        </section>
        <section className="saved-recipes-preview">
  <div className="section-heading">
    <div>
      <h2>Saved Recipes</h2>
      <p>Your favorite recipes, saved for later.</p>
    </div>

    
  </div>

  {savedCount > 0 ? (
    <div className="saved-preview-card">
      <div className="saved-preview-icon">
        <Heart size={22} />
      </div>

      <div>
        <h3>{savedCount} {savedCount === 1 ? "recipe" : "recipes"} saved.</h3>
        <p>
          Open your saved collection and quickly access recipes
          you want to cook again.
        </p>
      </div>

      <button
        className="saved-open-button"
        onClick={() => navigate("/saved-recipes")}
      >
        Open Saved Recipes
        <ArrowRight size={17} />
      </button>
    </div>
  ) : (
    <div className="saved-empty-preview">
      <Heart size={28} />
      <div>
        <h3>No saved recipes yet</h3>
        <p>
          Save recipes you like and they will appear here.
        </p>
      </div>

      <button
        className="saved-open-button"
        onClick={() => navigate("/meal-search")}
      >
        Explore Recipes
      </button>
    </div>
  )}
</section>


        {/* YOUR RECIPES */}
        <section className="inspiration-section">

          <div className="section-header">

            <div>
              <h2>Your Recipes</h2>

              <p>
                {recipes.length > 0
                  ? `${recipes.length} recipe${
                      recipes.length === 1 ? "" : "s"
                    } available in your Smart Kitchen`
                  : "Recipes available in your Smart Kitchen"}
              </p>
            </div>

            <button
              className="view-more"
              onClick={() => navigate("/meal-search")}
            >
              Explore recipes
              <ArrowRight size={16} />
            </button>

          </div>


          {/* LOADING */}
          {recipesLoading ? (
            <div className="recipe-loading-card">
              Loading your recipes...
            </div>

          ) : recipes.length === 0 ? (

            /* EMPTY */
            <div className="recipe-empty-card">
              <div className="recipe-empty-left">
                <div className="recipe-empty-icon">
                  <ChefHat size={28} />
                </div>

                <div>
                  <h3>No recipes available yet</h3>

                  <p>
                    Start exploring recipes using Meal Search.
                  </p>
                </div>
              </div>

              <button
                className="recipe-button"
                onClick={() => navigate("/meal-search")}
              >
                Find recipes
                <ArrowRight size={17} />
              </button>

            </div>

          ) : (

            /* ALL RECIPES */
            <div className="recipe-grid">

              {recipes.map((recipe) => (

                <article
                  className="recipe-card"
                  key={recipe._id}
                >

                  {/* IMAGE */}
                  <div className="recipe-image">

                    <div className="recipe-image-overlay">
                      <span>
                        {recipe.difficulty?.toUpperCase() || "RECIPE"}
                      </span>
                    </div>

                    {recipe.image ? (
                      <img
                        src={recipe.image}
                        alt={recipe.title}
                        loading="lazy"
                      />
                    ) : (
                      <div className="recipe-placeholder">
                        <ChefHat size={42} />
                      </div>
                    )}

                  </div>


                  {/* CONTENT */}
                  <div className="recipe-content">

                    <div className="recipe-title-row">

                      <div className="recipe-title-content">

                        <h3>
                          {recipe.title}
                        </h3>

                        <p>
                          {recipe.description ||
                            "A delicious recipe from your Smart Kitchen."}
                        </p>

                      </div>

                      <button
                        className="favorite-btn"
                        aria-label={`Save ${recipe.title}`}
                      >
                        <Heart size={18} />
                      </button>

                    </div>


                    <div className="recipe-meta">

                      <span>
                        <Clock3 size={14} />
                        {recipe.cookingTime || "--"} min
                      </span>

                      <span>
                        <Flame size={14} />
                        {recipe.nutrition?.calories || 0} kcal
                      </span>

                      <span>
                        {recipe.difficulty || "Easy"}
                      </span>

                    </div>


                    <button
                      className="recipe-button"
                      onClick={() =>
                        navigate(`/recipe/${recipe._id}`)
                      }
                    >
                      View recipe
                      <ArrowRight size={16} />
                    </button>

                  </div>

                </article>

              ))}

            </div>
          )}

        </section>

      </main>


      {/* MOBILE BOTTOM NAV */}
      <nav className="bottom-nav">

        <button
          className="active"
          onClick={() => navigate("/home")}
        >
          <span>
            <ChefHat size={20} />
          </span>
          Home
        </button>

        <button
          onClick={() => navigate("/meal-search")}
        >
          <span>
            <Search size={20} />
          </span>
          Search
        </button>

        <button
          onClick={() => navigate("/meal-plan")}
        >
          <span>
            <CalendarDays size={20} />
          </span>
          Plans
        </button>

        <button
          onClick={() => navigate("/profile")}
        >
          <span>
            <User size={20} />
          </span>
          Profile
        </button>

      </nav>

    </div>
  );
}

export default Home;