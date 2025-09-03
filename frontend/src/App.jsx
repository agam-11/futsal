import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

// Import page components
import Layout from "./pages/Layout";
import Leaderboard from "./pages/Leaderboard";
import Brackets from "./pages/Brackets";
import Login from "./pages/Login";
import Admin from "./pages/Admin";
import ProtectedRoute from "./components/ProtectedRoute"; // <-- 1. Import ProtectedRoute

function App() {
  return (
    <Routes>
      {/* Public routes with the main layout */}
      <Route path="/" element={<Layout />}>
        <Route index element={<Navigate to="/leaderboard" replace />} />
        <Route path="leaderboard" element={<Leaderboard />} />
        <Route path="brackets" element={<Brackets />} />
      </Route>

      {/* Standalone login route */}
      <Route path="/login" element={<Login />} />

      {/* 2. This is the new protected route setup */}
      <Route path="/admin" element={<ProtectedRoute />}>
        <Route index element={<Admin />} />
      </Route>
    </Routes>
  );
}

export default App;
