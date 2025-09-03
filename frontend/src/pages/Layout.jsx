import React from "react";
import { Outlet, NavLink } from "react-router-dom";

const Layout = () => {
  const activeLinkStyle = {
    color: "#34D399", // A bright green color for the active link
    textShadow: "0 0 8px #34D399",
  };

  return (
    <div className="min-h-screen bg-gray-900 text-white">
      <header className="bg-gray-800 bg-opacity-50 backdrop-blur-md sticky top-0 z-10">
        <nav className="container mx-auto px-6 py-4 flex justify-between items-center">
          <h1 className="text-2xl font-bold text-emerald-400">
            Futsal @ELICIT
          </h1>
          <div className="flex space-x-6 text-lg">
            <NavLink
              to="/leaderboard"
              style={({ isActive }) => (isActive ? activeLinkStyle : undefined)}
              className="hover:text-emerald-300 transition-colors"
            >
              Leaderboard
            </NavLink>
            <NavLink
              to="/brackets"
              style={({ isActive }) => (isActive ? activeLinkStyle : undefined)}
              className="hover:text-emerald-300 transition-colors"
            >
              Brackets
            </NavLink>
          </div>
        </nav>
      </header>
      <main className="container mx-auto px-6 py-8">
        <Outlet /> {/* Child routes will render here */}
      </main>
    </div>
  );
};

export default Layout;
