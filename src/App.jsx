import React from "react";
import { Routes, Route, Navigate } from "react-router-dom";

import Landing from "./pages/Landing.jsx";
import Terms from "./pages/Terms.jsx";
import Admin from "./pages/Admin.jsx";
import Reveal from "./pages/Reveal.jsx";

export default function App() {
  return (
    <Routes>
      <Route path="/" element={<Landing />} />
      <Route path="/terms" element={<Terms />} />
      <Route path="/admin" element={<Admin />} />
      <Route path="/reveal" element={<Reveal />} />
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  );
}
