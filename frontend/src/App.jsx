
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";

import LandingPage from "./pages/LandingPage";
import Login from "./pages/Login";
import Register from "./pages/Register";

import UserDashboard from "./pages/UserDashboard";
import CreateComplaint from "./pages/CreateComplaint";
import MyComplaints from "./pages/MyComplaints";
import ComplaintDetails from "./pages/ComplaintDetails";
import AdminDashboard from "./pages/AdminDashboard";

import ProtectedRoute from "./components/ProtectedRoute";

import {
    LanguageProvider,
    LanguageSwitcher
} from "./components/LanguageContext";

import "./App.css";

function App() {
    return (
        <LanguageProvider>
            <BrowserRouter>
                <LanguageSwitcher />

                <Routes>
                    <Route path="/" element={<LandingPage />} />
                    <Route path="/login" element={<Login />} />
                    <Route path="/register" element={<Register />} />

                    <Route
                        path="/dashboard"
                        element={
                            <ProtectedRoute allowedRole="user">
                                <UserDashboard />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/create-complaint"
                        element={
                            <ProtectedRoute allowedRole="user">
                                <CreateComplaint />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/my-complaints"
                        element={
                            <ProtectedRoute allowedRole="user">
                                <MyComplaints />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/complaints/:id"
                        element={
                            <ProtectedRoute>
                                <ComplaintDetails />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/admin"
                        element={
                            <ProtectedRoute allowedRole="admin">
                                <AdminDashboard />
                            </ProtectedRoute>
                        }
                    />

                    <Route
                        path="/admin-dashboard"
                        element={<Navigate to="/admin" replace />}
                    />

                    <Route path="*" element={<Navigate to="/" replace />} />
                </Routes>
            </BrowserRouter>
        </LanguageProvider>
    );
}

export default App;
