import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import SignIn from "./components/SignIn";
import SignUp from "./components/SignUp";
import MainApp from "./components/MainApp";
import ServicesManager from "./components/ServicesManager";

// Protect routes - check if user is logged in
// Note: Authentication is now cookie-based (httpOnly cookie)
// We check for user data in localStorage as a client-side indicator
// The actual authentication is verified by the backend via the cookie
function ProtectedRoute({ children }) {
  const user = localStorage.getItem("user");
  if (!user) return <Navigate to="/signin" replace />;

  return children;
}

function App() {
  return (
    <BrowserRouter>
      <Routes>

        {/* Public Routes */}
        <Route path="/signin" element={<SignIn />} />
        <Route path="/signup" element={<SignUp />} />

        {/* Protected App Route */}
        <Route
          path="/"
          element={
            <ProtectedRoute>
              <MainApp />
            </ProtectedRoute>
          }
        />

        {/* Services Page Route */}
        <Route
          path="/services"
          element={
            <ProtectedRoute>
              <ServicesManager />
            </ProtectedRoute>
          }
        />

        {/* OAuth callback: simply redirect to services page */}
        <Route path="/oauth/success" element={<Navigate to="/services" replace />} />

        {/* Catch-all */}
        <Route path="*" element={<Navigate to="/" />} />

      </Routes>
    </BrowserRouter>
  );
}

export default App;
