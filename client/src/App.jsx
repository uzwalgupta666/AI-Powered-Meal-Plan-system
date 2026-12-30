import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { GoogleOAuthProvider } from "@react-oauth/google";

import Login from "./components/login";
import Signup from "./components/signup";
import ForgotPassword from "./components/ForgotPassword";
import Home from "./pages/Home";
import ProtectedRoute from "./components/protectedRoute";
import MealSearch from "./pages/MealSearch";
import RecipeDetails from "./pages/RecipeDetails";
import AIChef from "./pages/AIChef";
import MealPlan from "./pages/MealPlan";
import Pantry from "./pages/Pantry";
import Profile from "./pages/Profile";
import AdminLogin from "./pages/admin/AdminLogin";
import AdminDashboard from "./pages/admin/AdminDashboard";
import AdminRecipes from "./pages/admin/AdminRecipes";
import AdminAddRecipe from "./pages/admin/AdminAddRecipe";
import AdminEditRecipe from "./pages/admin/AdminEditRecipe";
import SavedRecipes from "./pages/SavedRecipes";



function App() {
  return (
    <GoogleOAuthProvider clientId="952672326923-4t8l8i4dc95ngcmrjrrbuhfcc80o4n61.apps.googleusercontent.com">
      <BrowserRouter>
        <Routes>
          <Route
            path="/admin/login"
            element={<AdminLogin />}
          />

          <Route
            path="/admin/dashboard"
            element={<AdminDashboard />}
          />
          <Route
            path="/admin/recipes"
            element={<AdminRecipes />}
          />
          <Route
            path="/admin/recipes/new"
            element={<AdminAddRecipe />}
          />
          <Route
            path="/admin/recipes/edit/:id"
            element={<AdminEditRecipe />}
          />
          <Route
            path="/saved-recipes"
            element={
            <ProtectedRoute>
            <SavedRecipes />
            </ProtectedRoute>
          }
          />
          <Route path="/login" element={<Login />} />

          <Route path="/signup" element={<Signup />} />

          <Route path="/forgot-password" element={<ForgotPassword />} />

          <Route
            path="/home"
            element={
              <ProtectedRoute>
                <Home />
              </ProtectedRoute>
            }
          />
          <Route
  path="/meal-search"
  element={
    <ProtectedRoute>
      <MealSearch />
    </ProtectedRoute>
  }
/>

<Route
  path="/recipe/:id"
  element={
    <ProtectedRoute>
      <RecipeDetails />
    </ProtectedRoute>
  }
/>

<Route
  path="/ai-chef"
  element={
    <ProtectedRoute>
      <AIChef />
    </ProtectedRoute>
  }
/>

<Route
  path="/meal-plan"
  element={
    <ProtectedRoute>
      <MealPlan />
    </ProtectedRoute>
  }
/>
<Route
  path="/pantry"
  element={
    <ProtectedRoute>
      <Pantry />
    </ProtectedRoute>
  }
/>
<Route
  path="/profile"
  element={
    <ProtectedRoute>
      <Profile />
    </ProtectedRoute>
  }
/>

          <Route
            path="*"
            element={<Navigate to="/login" replace />}
          />

        </Routes>
      </BrowserRouter>
    </GoogleOAuthProvider>
  );
}

export default App;