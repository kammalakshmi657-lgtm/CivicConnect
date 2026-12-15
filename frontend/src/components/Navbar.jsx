
import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
    getMyNotifications,
    markAllMyNotificationsRead,
    markMyNotificationRead
} from "../services/api";
import {
    useLanguage,
    LanguageSwitcher
} from "./LanguageContext";

function Navbar() {
    const navigate = useNavigate();
    const { t } = useLanguage();

    let user;

    try {
        user = JSON.parse(localStorage.getItem("user") || "null");
    } catch {
        user = null;
    }

    const [notifications, setNotifications] = useState([]);
    const [unread, setUnread] = useState(0);
    const [showNotifications, setShowNotifications] = useState(false);

    useEffect(() => {
        if (user?.role !== "user" && user?.role !== "citizen") {
            return undefined;
        }

        let active = true;

        getMyNotifications()
            .then((data) => {
                if (active) {
                    setNotifications(data.notifications || []);
                    setUnread(data.unread || 0);
                }
            })
            .catch(() => {});

        return () => {
            active = false;
        };
    }, [user?.role]);

    const handleLogout = () => {
        localStorage.removeItem("token");
        localStorage.removeItem("user");
        navigate("/");
    };

    const handleMarkAllRead = async () => {
        try {
            await markAllMyNotificationsRead();

            setNotifications((items) =>
                items.map((item) => ({
                    ...item,
                    readAt: item.readAt || new Date().toISOString()
                }))
            );

            setUnread(0);
        } catch {
            // Preserve notification state if the request fails.
        }
    };

    const handleNotificationClick = async (notification) => {
        if (!notification.readAt) {
            try {
                await markMyNotificationRead(notification._id);

                setNotifications((items) =>
                    items.map((item) =>
                        item._id === notification._id
                            ? { ...item, readAt: new Date().toISOString() }
                            : item
                    )
                );

                setUnread((count) => Math.max(0, count - 1));
            } catch {
                // Opening the complaint remains available.
            }
        }

        setShowNotifications(false);

        if (notification.complaint?._id) {
            navigate(`/complaints/${notification.complaint._id}`);
        }
    };

    return (
        <nav className="navbar">
            <Link
                to={user?.role === "admin" ? "/admin" : "/dashboard"}
                className="navbar-brand"
            >
                CivicConnect
            </Link>

            <div className="nav-links">
                {(user?.role === "user" || user?.role === "citizen") && (
                    <>
                        <Link to="/dashboard">{t("dashboard")}</Link>

                        <Link to="/create-complaint">
                            {t("createComplaint")}
                        </Link>

                        <Link to="/my-complaints">
                            {t("myComplaints")}
                        </Link>
                    </>
                )}

                {user?.role === "admin" && (
                    <Link to="/admin">{t("adminDashboard")}</Link>
                )}

                {(user?.role === "user" || user?.role === "citizen") && (
                    <div className="citizen-notification-wrap">
                        <button
                            className="citizen-notification-button"
                            onClick={() =>
                                setShowNotifications((shown) => !shown)
                            }
                        >
                            {t("notifications")}
                            {unread > 0 && <span>{unread}</span>}
                        </button>

                        {showNotifications && (
                            <div className="citizen-notification-menu">
                                <div className="citizen-notification-heading">
                                    <strong>{t("updates")}</strong>

                                    <button
                                        disabled={!unread}
                                        onClick={handleMarkAllRead}
                                    >
                                        {t("markAllRead")}
                                    </button>
                                </div>

                                {notifications.length ? (
                                    notifications.slice(0, 8).map((notification) => (
                                        <button
                                            className={`citizen-notification-item ${
                                                notification.readAt
                                                    ? "read"
                                                    : "unread"
                                            }`}
                                            key={notification._id}
                                            onClick={() =>
                                                handleNotificationClick(notification)
                                            }
                                        >
                                            <strong>{notification.title}</strong>
                                            <small>{notification.message}</small>
                                            <small>
                                                {new Date(
                                                    notification.createdAt
                                                ).toLocaleString()}
                                            </small>
                                        </button>
                                    ))
                                ) : (
                                    <p className="citizen-notification-empty">
                                        {t("noUpdates")}
                                    </p>
                                )}
                            </div>
                        )}
                    </div>
                )}

                <LanguageSwitcher />

                <button
                    onClick={handleLogout}
                    className="logout-button"
                >
                    {t("logout")}
                </button>
            </div>
        </nav>
    );
}

export default Navbar;
