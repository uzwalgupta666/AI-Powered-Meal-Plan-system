import { useNavigate } from "react-router-dom";
import {
  ChefHat,
  UtensilsCrossed,
  Users,
  Plus,
  LogOut
} from "lucide-react";

import "./AdminDashboard.css";

function AdminDashboard() {
  const navigate = useNavigate();

  const adminUser = JSON.parse(
    localStorage.getItem("adminUser") || "{}"
  );

  const handleLogout = () => {
    localStorage.removeItem("adminToken");
    localStorage.removeItem("adminUser");

    navigate("/admin/login");
  };

  return (
    <div className="admin-dashboard">

      {/* Sidebar */}

      <aside className="admin-sidebar">

        <div className="admin-sidebar-brand">

          <div className="admin-sidebar-icon">
            <ChefHat size={24} />
          </div>

          <div>
            <h1>Smart Kitchen</h1>
            <span>Administration</span>
          </div>

        </div>

        <nav className="admin-nav">

          <button className="admin-nav-item active">
            <ChefHat size={19} />
            Dashboard
          </button>

          <button
            className="admin-nav-item"
            onClick={() => navigate("/admin/recipes")}
          >
            <UtensilsCrossed size={19} />
            Recipes
          </button>

        </nav>

        <button
          className="admin-logout"
          onClick={handleLogout}
        >
          <LogOut size={18} />
          Logout
        </button>

      </aside>


      {/* Main Content */}

      <main className="admin-main">

        <header className="admin-topbar">

          <div>
            <p className="admin-eyebrow">
              Administration
            </p>

            <h2>Dashboard</h2>

            <p className="admin-welcome">
              Welcome back, {adminUser.name || "Admin"}.
            </p>
          </div>

          <div className="admin-profile">

            <div className="admin-avatar">
              {(adminUser.name || "A")
                .charAt(0)
                .toUpperCase()}
            </div>

            <div>
              <strong>
                {adminUser.name || "Admin"}
              </strong>

              <span>Administrator</span>
            </div>

          </div>

        </header>


        {/* Statistics */}

        <section className="admin-stats">

          <div className="admin-stat-card">

            <div className="admin-stat-icon">
              <UtensilsCrossed size={21} />
            </div>

            <div>
              <span>Total Recipes</span>
              <strong>1</strong>
            </div>

          </div>


          <div className="admin-stat-card">

            <div className="admin-stat-icon">
              <Users size={21} />
            </div>

            <div>
              <span>Total Users</span>
              <strong>—</strong>
            </div>

          </div>


          <div className="admin-stat-card">

            <div className="admin-stat-icon">
              <ChefHat size={21} />
            </div>

            <div>
              <span>AI Features</span>
              <strong>3</strong>
            </div>

          </div>

        </section>


        {/* Quick Actions */}

        <section className="admin-section">

          <div className="admin-section-heading">

            <div>
              <h3>Quick actions</h3>

              <p>
                Manage the content of your Smart Kitchen application.
              </p>
            </div>

          </div>


          <div className="admin-actions">

            <button
              className="admin-action-card"
              onClick={() => navigate("/admin/recipes")}
            >

              <div className="admin-action-icon">
                <UtensilsCrossed size={22} />
              </div>

              <div>
                <strong>Manage Recipes</strong>

                <span>
                  View, edit and remove recipes.
                </span>
              </div>

            </button>


            <button
              className="admin-action-card"
              onClick={() => navigate("/admin/recipes/new")}
            >

              <div className="admin-action-icon">
                <Plus size={22} />
              </div>

              <div>
                <strong>Add Recipe</strong>

                <span>
                  Create a new recipe for users.
                </span>
              </div>

            </button>

          </div>

        </section>


        {/* Information */}

        <section className="admin-info-card">

          <div className="admin-info-icon">
            <ChefHat size={22} />
          </div>

          <div>
            <h3>Smart Kitchen content management</h3>

            <p>
              Recipes added through the administration panel
              will be stored in MongoDB and become available
              throughout the Smart Kitchen application.
            </p>
          </div>

        </section>

      </main>

    </div>
  );
}

export default AdminDashboard;