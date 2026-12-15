
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import StatusBadge from "../components/StatusBadge";
import AdminComplaintMap from "../components/AdminComplaintMap";
import AuthorityManagement from "../components/AuthorityManagement";
import {
    assignAdminComplaint,
    assignAdminComplaintAuthority,
    getAdminAnalytics,
    getAdminAuthorities,
    getAdminComplaint,
    getAdminComplaints,
    getAdminDashboard,
    getAdminNotifications,
    markAdminNotificationRead,
    markAllAdminNotificationsRead,
    updateAdminClassification,
    updateAdminComplaintStatus
} from "../services/api";

const DEPARTMENTS = [
    "Roads & Engineering",
    "Sanitation and Solid Waste Management",
    "Drainage & Sewerage",
    "Water Supply",
    "Street Lighting / Electrical",
    "Public Health",
    "Sanitation",
    "Drainage",
    "Drainage and Sewerage",
    "Electrical"
];

const CATEGORIES = ["Roads", "Garbage", "Drainage", "Water Supply", "Street Light", "Manual review"];
const PRIORITIES = ["Critical", "High", "Medium", "Low"];
const STATUSES = ["Pending", "Assigned", "In Progress", "Resolved", "Rejected"];

const navItems = [
    { id: "overview", label: "Overview", icon: "◫" },
    { id: "complaints", label: "All Complaints", icon: "▤" },
    { id: "pending", label: "Pending Complaints", icon: "◷" },
    { id: "map", label: "Complaint Map", icon: "⌖" },
    { id: "authorities", label: "Authority Management", icon: "◇" },
    { id: "departments", label: "Department Management", icon: "⌂" },
    { id: "analytics", label: "Analytics", icon: "▥" },
    { id: "notifications", label: "Notifications", icon: "♧" }
];

const formatDate = (value) =>
    value ? new Date(value).toLocaleString() : "—";

const currentPriority = (complaint) =>
    complaint?.adminAdjustedPriority || complaint?.priority;

const currentDepartment = (complaint) => {
    const department =
        complaint?.confirmedDepartment ||
        complaint?.adminAdjustedDepartment ||
        complaint?.assignedDepartment ||
        complaint?.department;

    if (department === "Drainage") return "Drainage & Sewerage";
    if (department === "Sanitation") return "Sanitation and Solid Waste Management";
    if (department === "Electrical") return "Street Lighting / Electrical";
    if (department === "Drainage and Sewerage") return "Drainage & Sewerage";

    return department;
};

/* =========================
   CHART COMPONENT
========================= */

function BarChart({ title, rows = [], emptyLabel = "No records yet" }) {
    const maximum = Math.max(1, ...rows.map((row) => row.count));

    return (
        <section className="admin-chart-card">
            {title && <h3>{title}</h3>}

            {rows.length ? (
                <div className="admin-bars">
                    {rows.map((row) => (
                        <div className="admin-bar-row" key={row._id}>
                            <span title={row._id}>{row._id}</span>

                            <div className="admin-bar-track">
                                <i
                                    style={{
                                        width: `${Math.max(4, (row.count / maximum) * 100)}%`
                                    }}
                                />
                            </div>

                            <strong>{row.count}</strong>
                        </div>
                    ))}
                </div>
            ) : (
                <p className="admin-muted">{emptyLabel}</p>
            )}
        </section>
    );
}

/* =========================
   MAIN ADMIN DASHBOARD
========================= */

function AdminDashboard() {
    const navigate = useNavigate();

    const [section, setSection] = useState("overview");
    const [stats, setStats] = useState(null);
    const [analytics, setAnalytics] = useState(null);
    const [notifications, setNotifications] = useState([]);
    const [unread, setUnread] = useState(0);
    const [complaints, setComplaints] = useState([]);
    const [pagination, setPagination] = useState({
        page: 1,
        pages: 1,
        total: 0
    });

    const [filters, setFilters] = useState({
        search: "",
        category: "All",
        department: "All",
        priority: "All",
        status: "All",
        sort: "newest",
        page: 1,
        limit: 20
    });

    const [selectedId, setSelectedId] = useState("");
    const [detail, setDetail] = useState(null);

    const [assignment, setAssignment] = useState({
        department: "",
        staffMember: "",
        note: ""
    });

    const [override, setOverride] = useState({
        department: "",
        priority: ""
    });

    const [statusForm, setStatusForm] = useState({
        status: "",
        remarks: ""
    });

    const [loading, setLoading] = useState(true);
    const [listLoading, setListLoading] = useState(false);
    const [detailLoading, setDetailLoading] = useState(false);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");

    const [authorities, setAuthorities] = useState([]);
    const authoritiesLoadedRef = useRef(false);

    const [routingForm, setRoutingForm] = useState({
        departmentName: "",
        authorityId: "",
        remarks: ""
    });

    const loadAuthorities = useCallback(async () => {
        const result = await getAdminAuthorities();
        setAuthorities(result.authorities || []);
        authoritiesLoadedRef.current = true;
        return result.authorities || [];
    }, []);

    const handleAuthoritiesChanged = useCallback((nextAuthorities) => {
        setAuthorities(nextAuthorities);
        authoritiesLoadedRef.current = true;
    }, []);

    const loadSummary = useCallback(async () => {
        try {
            const [nextStats, nextAnalytics, nextNotifications] =
                await Promise.all([
                    getAdminDashboard(),
                    getAdminAnalytics(),
                    getAdminNotifications()
                ]);

            setStats(nextStats);
            setAnalytics(nextAnalytics);
            setNotifications(nextNotifications.notifications || []);
            setUnread(nextNotifications.unread || 0);
            setMessage("");
        } catch (error) {
            setMessage(error.message || "Unable to load administration data");
        } finally {
            setLoading(false);
        }
    }, []);

    const loadComplaints = useCallback(async () => {
        try {
            const result = await getAdminComplaints(filters);
            setComplaints(result.complaints || []);
            setPagination(
                result.pagination || { page: 1, pages: 1, total: 0 }
            );
        } catch (error) {
            setMessage(error.message || "Unable to load complaints");
        } finally {
            setListLoading(false);
        }
    }, [filters]);

    useEffect(() => {
        let active = true;

        Promise.all([
            getAdminDashboard(),
            getAdminAnalytics(),
            getAdminNotifications()
        ])
            .then(([nextStats, nextAnalytics, nextNotifications]) => {
                if (!active) return;

                setStats(nextStats);
                setAnalytics(nextAnalytics);
                setNotifications(nextNotifications.notifications || []);
                setUnread(nextNotifications.unread || 0);
                setMessage("");
            })
            .catch((error) => {
                if (active) {
                    setMessage(error.message || "Unable to load administration data");
                }
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => {
            active = false;
        };
    }, []);

    useEffect(() => {
        let active = true;

        getAdminComplaints(filters)
            .then((result) => {
                if (!active) return;

                setComplaints(result.complaints || []);
                setPagination(
                    result.pagination || { page: 1, pages: 1, total: 0 }
                );
            })
            .catch((error) => {
                if (active) {
                    setMessage(error.message || "Unable to load complaints");
                }
            })
            .finally(() => {
                if (active) setListLoading(false);
            });

        return () => {
            active = false;
        };
    }, [filters]);

    const openComplaint = useCallback(async (id) => {
        setSelectedId(id);
        setDetail(null);
        setDetailLoading(true);

        try {
            const result = await getAdminComplaint(id);

            setDetail(result);

            setAssignment({
                department: currentDepartment(result) || "",
                staffMember: result.assignmentInfo?.staffMember || "",
                note: ""
            });

            setOverride({
                department: result.adminAdjustedDepartment || "",
                priority: result.adminAdjustedPriority || ""
            });

            setStatusForm({
                status: result.status,
                remarks: ""
            });

            setRoutingForm({
                departmentName:
                    result.confirmedDepartment ||
                    currentDepartment(result) ||
                    result.suggestedDepartment ||
                    "",
                authorityId:
                    result.confirmedAuthority?._id ||
                    result.confirmedAuthority ||
                    "",
                remarks: ""
            });

            if (!authoritiesLoadedRef.current) {
                loadAuthorities().catch((error) =>
                    setMessage(error.message || "Unable to load authority records")
                );
            }

            setMessage("");
        } catch (error) {
            setMessage(error.message || "Unable to load complaint details");
        } finally {
            setDetailLoading(false);
        }
    }, [loadAuthorities]);

    useEffect(() => {
        if (section === "authorities" && !authoritiesLoadedRef.current) {
            loadAuthorities().catch((error) =>
                setMessage(error.message || "Unable to load authority records")
            );
        }
    }, [loadAuthorities, section]);

    const openComplaintFromMap = useCallback((id) => {
        setSection("complaints");

        setFilters((current) => ({
            ...current,
            status: "All",
            page: 1
        }));

        openComplaint(id);
    }, [openComplaint]);

    const refresh = async (id = selectedId) => {
        await Promise.all([loadComplaints(), loadSummary()]);
        if (id) await openComplaint(id);
    };

    const saveAssignment = async (event) => {
        event.preventDefault();

        if (!detail || !assignment.department) return;

        if (!window.confirm(`Assign this complaint to ${assignment.department}?`)) {
            return;
        }

        setSaving(true);

        try {
            await assignAdminComplaint(detail._id, assignment);
            setMessage("Department assignment saved.");
            await refresh(detail._id);
        } catch (error) {
            setMessage(error.message || "Unable to save assignment");
        } finally {
            setSaving(false);
        }
    };

    const saveStatus = async (event) => {
        event.preventDefault();

        if (!detail || !statusForm.status) return;

        if (!window.confirm(`Change status to ${statusForm.status}?`)) {
            return;
        }

        setSaving(true);

        try {
            await updateAdminComplaintStatus(
                detail._id,
                statusForm.status,
                statusForm.remarks
            );

            setMessage("Complaint status updated.");
            await refresh(detail._id);
        } catch (error) {
            setMessage(error.message || "Unable to update status");
        } finally {
            setSaving(false);
        }
    };

    const saveOverrides = async (event) => {
        event.preventDefault();

        if (!detail) return;

        const changes = {};

        if (override.department) changes.department = override.department;
        if (override.priority) changes.priority = override.priority;

        if (!Object.keys(changes).length) return;

        if (!window.confirm(
            "Save the selected admin classification override? The AI prediction will remain unchanged."
        )) return;

        setSaving(true);

        try {
            await updateAdminClassification(detail._id, changes);

            setMessage(
                "Admin override saved separately from the AI classification."
            );

            await refresh(detail._id);
        } catch (error) {
            setMessage(error.message || "Unable to save classification override");
        } finally {
            setSaving(false);
        }
    };

    const saveGovernmentRouting = async (event) => {
        event.preventDefault();

        if (!detail || !routingForm.departmentName) return;

        const authority = authorities.find(
            (item) => item._id === routingForm.authorityId
        );

        const actionText = authority
            ? `assign this complaint internally to ${authority.authorityName}`
            : "mark this complaint for manual review";

        if (!window.confirm(
            `Confirm routing: ${actionText}? No external notification will be sent to a government office.`
        )) return;

        setSaving(true);

        try {
            await assignAdminComplaintAuthority(detail._id, {
                departmentName: routingForm.departmentName,
                authorityId: routingForm.authorityId || null,
                routingStatus: authority
                    ? "Assigned"
                    : "Manual Review Required",
                remarks: routingForm.remarks
            });

            setMessage(
                authority
                    ? "Internal government routing assignment saved."
                    : "Complaint marked for manual review."
            );

            await refresh(detail._id);
        } catch (error) {
            setMessage(error.message || "Unable to save government routing");
        } finally {
            setSaving(false);
        }
    };

    const selectSection = (next) => {
        setMessage("");

        if (next === "pending") {
            setSection("complaints");

            setFilters((current) => ({
                ...current,
                status: "Pending",
                page: 1
            }));
        } else {
            setSection(next);
        }
    };

    const markRead = async (notification) => {
        if (notification.readAt) return;

        try {
            await markAdminNotificationRead(notification._id);

            setNotifications((items) =>
                items.map((item) =>
                    item._id === notification._id
                        ? { ...item, readAt: new Date().toISOString() }
                        : item
                )
            );

            setUnread((count) => Math.max(0, count - 1));
        } catch (error) {
            setMessage(error.message || "Unable to update notification");
        }
    };

    const markAllRead = async () => {
        try {
            await markAllAdminNotificationsRead();

            setNotifications((items) =>
                items.map((item) => ({
                    ...item,
                    readAt: item.readAt || new Date().toISOString()
                }))
            );

            setUnread(0);
        } catch (error) {
            setMessage(error.message || "Unable to update notifications");
        }
    };

    const departmentRows = useMemo(
        () => analytics?.department || [],
        [analytics]
    );

    const activeTitle =
        section === "complaints"
            ? filters.status === "Pending"
                ? "Pending Complaints"
                : "All Complaints"
            : navItems.find((item) => item.id === section)?.label || "Overview";

    /* =========================
       COMPLAINT TABLE
    ========================= */

    const renderComplaintTable = () => (
        <>
            <div className="admin-filter-grid">
                <label className="admin-search-field">
                    Search complaints
                    <input
                        value={filters.search}
                        placeholder="Search complaint title..."
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                search: event.target.value,
                                page: 1
                            }))
                        }
                    />
                </label>

                <label>
                    Category
                    <select
                        value={filters.category}
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                category: event.target.value,
                                page: 1
                            }))
                        }
                    >
                        <option>All</option>
                        {CATEGORIES.map((item) => (
                            <option key={item}>{item}</option>
                        ))}
                    </select>
                </label>

                <label>
                    Department
                    <select
                        value={filters.department}
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                department: event.target.value,
                                page: 1
                            }))
                        }
                    >
                        <option>All</option>
                        {DEPARTMENTS.map((item) => (
                            <option key={item}>{item}</option>
                        ))}
                    </select>
                </label>

                <label>
                    Priority
                    <select
                        value={filters.priority}
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                priority: event.target.value,
                                page: 1
                            }))
                        }
                    >
                        <option>All</option>
                        {PRIORITIES.map((item) => (
                            <option key={item}>{item}</option>
                        ))}
                    </select>
                </label>

                <label>
                    Status
                    <select
                        value={filters.status}
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                status: event.target.value,
                                page: 1
                            }))
                        }
                    >
                        <option>All</option>
                        {STATUSES.map((item) => (
                            <option key={item}>{item}</option>
                        ))}
                    </select>
                </label>

                <label>
                    Order
                    <select
                        value={filters.sort}
                        onChange={(event) =>
                            setFilters((current) => ({
                                ...current,
                                sort: event.target.value,
                                page: 1
                            }))
                        }
                    >
                        <option value="newest">Newest first</option>
                        <option value="oldest">Oldest first</option>
                    </select>
                </label>
            </div>

            {listLoading ? (
                <div className="admin-workspace-empty">
                    Loading complaints…
                </div>
            ) : complaints.length === 0 ? (
                <div className="admin-workspace-empty">
                    <strong>No complaints match these filters</strong>
                    <span>Try adjusting the search or filters.</span>
                </div>
            ) : (
                <div className="admin-table-scroll">
                    <table className="admin-modern-table">
                        <thead>
                            <tr>
                                <th>Complaint</th>
                                <th>Citizen</th>
                                <th>Category</th>
                                <th>Priority</th>
                                <th>Department</th>
                                <th>Status</th>
                                <th>Submitted</th>
                            </tr>
                        </thead>

                        <tbody>
                            {complaints.map((complaint) => (
                                <tr
                                    key={complaint._id}
                                    className={
                                        selectedId === complaint._id
                                            ? "is-selected"
                                            : ""
                                    }
                                    onClick={() => openComplaint(complaint._id)}
                                >
                                    <td>
                                        <button
                                            className="admin-link-button"
                                            onClick={(event) => {
                                                event.stopPropagation();
                                                openComplaint(complaint._id);
                                            }}
                                        >
                                            {complaint.title}
                                        </button>
                                        <small>{complaint.location}</small>
                                    </td>

                                    <td>
                                        {complaint.user?.name || "Citizen"}
                                        <small>
                                            {complaint.user?.email ||
                                                "Contact unavailable"}
                                        </small>
                                    </td>

                                    <td>
                                        {complaint.predictedCategory ||
                                            complaint.category ||
                                            <span className="admin-review-tag">
                                                Manual review
                                            </span>}
                                    </td>

                                    <td>
                                        {currentPriority(complaint) ? (
                                            <span
                                                className={`priority-badge priority-${currentPriority(complaint).toLowerCase()}`}
                                            >
                                                {currentPriority(complaint)}
                                            </span>
                                        ) : (
                                            <span className="admin-review-tag">
                                                Review
                                            </span>
                                        )}
                                    </td>

                                    <td>
                                        {currentDepartment(complaint) || "Unassigned"}
                                        {complaint.adminAdjustedDepartment && (
                                            <small>Admin adjusted</small>
                                        )}
                                    </td>

                                    <td>
                                        <StatusBadge status={complaint.status} />
                                    </td>

                                    <td>{formatDate(complaint.createdAt)}</td>
                                </tr>
                            ))}
                        </tbody>
                    </table>
                </div>
            )}

            <div className="admin-pagination">
                <span>
                    {pagination.total || 0} complaints · Page{" "}
                    {pagination.page || 1} of {Math.max(1, pagination.pages || 1)}
                </span>

                <div>
                    <button
                        disabled={filters.page <= 1 || listLoading}
                        onClick={() =>
                            setFilters((current) => ({
                                ...current,
                                page: current.page - 1
                            }))
                        }
                    >
                        Previous
                    </button>

                    <button
                        disabled={
                            filters.page >= (pagination.pages || 1) ||
                            listLoading
                        }
                        onClick={() =>
                            setFilters((current) => ({
                                ...current,
                                page: current.page + 1
                            }))
                        }
                    >
                        Next
                    </button>
                </div>
            </div>
        </>
    );

    /* =========================
       COMPLAINT DETAILS
    ========================= */

    const renderDetail = () =>
        !selectedId ? null : (
            <section className="admin-detail-card" id="complaint-detail">
                <div className="admin-detail-heading">
                    <div>
                        <span className="admin-eyebrow">COMPLAINT RECORD</span>
                        <h2>{detail?.title || "Complaint details"}</h2>
                    </div>

                    <button
                        className="admin-close-button"
                        onClick={() => {
                            setSelectedId("");
                            setDetail(null);
                        }}
                        aria-label="Close complaint details"
                    >
                        ×
                    </button>
                </div>

                {detailLoading ? (
                    <p className="admin-muted">Loading complaint details…</p>
                ) : (
                    detail && (
                        <>
                            <div className="admin-detail-grid">
                                <div>
                                    <span>Citizen</span>
                                    <strong>{detail.user?.name || "Unavailable"}</strong>
                                    <a href={detail.user?.email ? `mailto:${detail.user.email}` : undefined}>
                                        {detail.user?.email || "Contact unavailable"}
                                    </a>
                                </div>

                                <div>
                                    <span>Submitted</span>
                                    <strong>{formatDate(detail.createdAt)}</strong>
                                </div>

                                <div>
                                    <span>Location</span>
                                    <strong>{detail.location || "Not provided"}</strong>
                                </div>

                                <div>
                                    <span>GPS coordinates</span>
                                    <strong>
                                        {detail.coordinates
                                            ? `${detail.coordinates.latitude}, ${detail.coordinates.longitude}`
                                            : "Not captured"}
                                    </strong>
                                </div>

                                <div>
                                    <span>Current department</span>
                                    <strong>{currentDepartment(detail) || "Unassigned"}</strong>
                                </div>

                                <div>
                                    <span>Current status</span>
                                    <StatusBadge status={detail.status} />
                                </div>
                            </div>

                            <section className="government-routing-card">
                                <div className="admin-detail-heading">
                                    <div>
                                        <span className="admin-eyebrow">
                                            INTERNAL · KURNOOL PILOT
                                        </span>
                                        <h3>Government routing</h3>
                                    </div>

                                    <span
                                        className={`routing-state routing-${(detail.routingStatus || "Manual Review Required").toLowerCase().replaceAll(" ", "-")}`}
                                    >
                                        {detail.routingStatus || "Manual Review Required"}
                                    </span>
                                </div>

                                <div className="admin-detail-grid">
                                    <div>
                                        <span>AI-suggested department</span>
                                        <strong>{detail.suggestedDepartment || "Unavailable"}</strong>
                                    </div>

                                    <div>
                                        <span>Suggested authority</span>
                                        <strong>
                                            {detail.suggestedAuthority?.authorityName ||
                                                "No verified authority matched"}
                                        </strong>
                                        {detail.suggestedAuthority?.officialSourceUrl && (
                                            <a
                                                href={detail.suggestedAuthority.officialSourceUrl}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                Official source ↗
                                            </a>
                                        )}
                                    </div>

                                    <div>
                                        <span>Admin-confirmed department</span>
                                        <strong>{detail.confirmedDepartment || "Not confirmed"}</strong>
                                    </div>

                                    <div>
                                        <span>Admin-confirmed authority</span>
                                        <strong>
                                            {detail.confirmedAuthority?.authorityName ||
                                                "Not assigned"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Authority verification</span>
                                        <strong>
                                            {detail.confirmedAuthority?.verificationStatus ||
                                                detail.suggestedAuthority?.verificationStatus ||
                                                "No verified authority"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Jurisdiction</span>
                                        <strong>
                                            {detail.confirmedAuthority?.jurisdiction ||
                                                detail.suggestedAuthority?.jurisdiction ||
                                                "Requires manual boundary review"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>Official contact</span>
                                        <strong>
                                            {detail.confirmedAuthority?.officialContactEmail ||
                                                detail.suggestedAuthority?.officialContactEmail ||
                                                "Not configured"}
                                        </strong>
                                        <small>
                                            {detail.confirmedAuthority?.officialContactPhone ||
                                                detail.suggestedAuthority?.officialContactPhone ||
                                                "No phone configured"}
                                        </small>
                                    </div>

                                    <div>
                                        <span>Last verified</span>
                                        <strong>
                                            {formatDate(
                                                detail.confirmedAuthority?.lastVerifiedDate ||
                                                detail.suggestedAuthority?.lastVerifiedDate
                                            )}
                                        </strong>
                                    </div>
                                </div>

                                {detail.routingReason && (
                                    <p className="government-routing-reason">
                                        {detail.routingReason}
                                    </p>
                                )}

                                {(detail.confirmedAuthority?.officialSourceUrl ||
                                    detail.suggestedAuthority?.officialSourceUrl) && (
                                    <a
                                        className="authority-source-link"
                                        href={
                                            detail.confirmedAuthority?.officialSourceUrl ||
                                            detail.suggestedAuthority?.officialSourceUrl
                                        }
                                        target="_blank"
                                        rel="noreferrer"
                                    >
                                        View official authority source ↗
                                    </a>
                                )}

                                <form
                                    className="authority-routing-form"
                                    onSubmit={saveGovernmentRouting}
                                >
                                    <h4>Confirm or override routing</h4>

                                    <label>
                                        Department
                                        <select
                                            required
                                            value={routingForm.departmentName}
                                            onChange={(event) =>
                                                setRoutingForm((current) => ({
                                                    ...current,
                                                    departmentName: event.target.value,
                                                    authorityId: ""
                                                }))
                                            }
                                        >
                                            <option value="">Select proposed department</option>
                                            {DEPARTMENTS.map((item) => (
                                                <option key={item}>{item}</option>
                                            ))}
                                        </select>
                                    </label>

                                    <label>
                                        Verified authority
                                        <select
                                            value={routingForm.authorityId}
                                            onChange={(event) =>
                                                setRoutingForm((current) => ({
                                                    ...current,
                                                    authorityId: event.target.value
                                                }))
                                            }
                                        >
                                            <option value="">
                                                No authority — manual review required
                                            </option>

                                            {authorities
                                                .filter(
                                                    (item) =>
                                                        item.departmentName ===
                                                            routingForm.departmentName &&
                                                        item.active &&
                                                        item.verificationStatus === "Verified"
                                                )
                                                .map((item) => (
                                                    <option key={item._id} value={item._id}>
                                                        {item.authorityName}
                                                        {item.designation
                                                            ? ` · ${item.designation}`
                                                            : ""}
                                                    </option>
                                                ))}
                                        </select>
                                    </label>

                                    <label>
                                        Internal routing remarks
                                        <textarea
                                            maxLength="1000"
                                            rows="2"
                                            value={routingForm.remarks}
                                            onChange={(event) =>
                                                setRoutingForm((current) => ({
                                                    ...current,
                                                    remarks: event.target.value
                                                }))
                                            }
                                            placeholder="Optional admin-only context"
                                        />
                                    </label>

                                    <button
                                        disabled={saving || !routingForm.departmentName}
                                    >
                                        {saving
                                            ? "Saving…"
                                            : routingForm.authorityId
                                                ? "Confirm internal assignment"
                                                : "Mark manual review"}
                                    </button>

                                    <small>
                                        This action records an internal assignment only.
                                        It never emails or transmits complaints to an
                                        external authority.
                                    </small>
                                </form>

                                <div className="admin-detail-block">
                                    <span>Routing assignment history</span>

                                    {detail.routingHistory?.length ? (
                                        <ol className="admin-timeline">
                                            {detail.routingHistory
                                                .slice()
                                                .reverse()
                                                .map((entry, index) => (
                                                    <li key={`${entry._id || entry.updatedAt}-${index}`}>
                                                        <strong>{entry.status || entry.action}</strong>
                                                        <small>
                                                            {entry.department || "Department unavailable"}
                                                            {entry.authority?.authorityName
                                                                ? ` · ${entry.authority.authorityName}`
                                                                : " · No authority confirmed"}
                                                        </small>
                                                        <small>
                                                            {formatDate(entry.updatedAt)} ·{" "}
                                                            {entry.updatedBy?.name || "System / administrator"}
                                                        </small>
                                                        {entry.remarks && <p>{entry.remarks}</p>}
                                                    </li>
                                                ))}
                                        </ol>
                                    ) : (
                                        <p className="admin-muted">
                                            No routing history recorded.
                                        </p>
                                    )}
                                </div>
                            </section>

                            <div className="admin-detail-block">
                                <span>Description</span>
                                <p>{detail.description}</p>
                            </div>

                            <div className="admin-ai-card">
                                <div>
                                    <span className="admin-eyebrow">AI CLASSIFICATION</span>
                                    <span className="admin-ai-status">
                                        {detail.classificationStatus === "classified" &&
                                        !detail.manualReviewRequired
                                            ? "AI classified"
                                            : "Manual review required"}
                                    </span>
                                </div>

                                <div className="admin-detail-grid">
                                    <div>
                                        <span>Predicted category</span>
                                        <strong>
                                            {detail.predictedCategory || detail.category || "Unavailable"}
                                        </strong>
                                    </div>

                                    <div>
                                        <span>AI-recommended department</span>
                                        <strong>{detail.suggestedDepartment || "Unavailable"}</strong>
                                    </div>

                                    <div>
                                        <span>AI-predicted priority</span>
                                        <strong>{detail.priority || "Unavailable"}</strong>
                                    </div>

                                    <div>
                                        <span>Confidence</span>
                                        <strong>
                                            {Number.isFinite(detail.classificationConfidence)
                                                ? `${Math.round(detail.classificationConfidence * 100)}%`
                                                : "Unavailable"}
                                        </strong>
                                    </div>
                                </div>

                                <p>
                                    {detail.classificationExplanation ||
                                        detail.manualReviewReason ||
                                        "No AI explanation is available; manual review is required."}
                                </p>
                            </div>

                            {detail.images?.length > 0 && (
                                <div className="admin-detail-block">
                                    <span>Evidence images</span>

                                    <div className="admin-evidence-grid">
                                        {detail.images.map((image, index) => (
                                            <a
                                                key={image.publicId || image.url}
                                                href={image.url}
                                                target="_blank"
                                                rel="noreferrer"
                                            >
                                                <img
                                                    src={image.url}
                                                    alt={`Complaint evidence ${index + 1}`}
                                                />
                                                <small>Open image {index + 1}</small>
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}

                            <div className="admin-action-grid">
                                <form
                                    className="admin-action-card"
                                    onSubmit={saveAssignment}
                                >
                                    <h3>Department assignment</h3>

                                    <label>
                                        Assigned department
                                        <select
                                            required
                                            value={assignment.department}
                                            onChange={(event) =>
                                                setAssignment((current) => ({
                                                    ...current,
                                                    department: event.target.value
                                                }))
                                            }
                                        >
                                            <option value="">Select department</option>
                                            {DEPARTMENTS.map((item) => (
                                                <option key={item}>{item}</option>
                                            ))}
                                        </select>
                                    </label>

                                    <label>
                                        Responsible staff member <small>(optional)</small>
                                        <input
                                            maxLength="160"
                                            value={assignment.staffMember}
                                            onChange={(event) =>
                                                setAssignment((current) => ({
                                                    ...current,
                                                    staffMember: event.target.value
                                                }))
                                            }
                                            placeholder="Staff member name"
                                        />
                                    </label>

                                    <label>
                                        Internal admin note <small>(optional)</small>
                                        <textarea
                                            maxLength="2000"
                                            value={assignment.note}
                                            onChange={(event) =>
                                                setAssignment((current) => ({
                                                    ...current,
                                                    note: event.target.value
                                                }))
                                            }
                                            placeholder="Visible only to administrators"
                                        />
                                    </label>

                                    <button disabled={saving || !assignment.department}>
                                        {saving ? "Saving…" : "Save assignment"}
                                    </button>

                                    {detail.assignmentInfo?.assignedAt && (
                                        <small>
                                            Assigned {formatDate(detail.assignmentInfo.assignedAt)} by{" "}
                                            {detail.assignmentInfo.assignedBy?.name ||
                                                "an administrator"}
                                        </small>
                                    )}
                                </form>

                                <div className="admin-action-stack">
                                    <form
                                        className="admin-action-card"
                                        onSubmit={saveStatus}
                                    >
                                        <h3>Update status</h3>

                                        <label>
                                            Status
                                            <select
                                                value={statusForm.status}
                                                onChange={(event) =>
                                                    setStatusForm((current) => ({
                                                        ...current,
                                                        status: event.target.value
                                                    }))
                                                }
                                            >
                                                {STATUSES.map((item) => (
                                                    <option key={item}>{item}</option>
                                                ))}
                                            </select>
                                        </label>

                                        <label>
                                            Remarks <small>(optional)</small>
                                            <textarea
                                                maxLength="1000"
                                                value={statusForm.remarks}
                                                onChange={(event) =>
                                                    setStatusForm((current) => ({
                                                        ...current,
                                                        remarks: event.target.value
                                                    }))
                                                }
                                                placeholder="Update for the status history"
                                            />
                                        </label>

                                        <button disabled={saving}>
                                            {saving ? "Saving…" : "Update status"}
                                        </button>
                                    </form>

                                    <form
                                        className="admin-action-card"
                                        onSubmit={saveOverrides}
                                    >
                                        <h3>Admin overrides</h3>

                                        <p className="admin-muted">
                                            AI predictions below remain unchanged and
                                            are stored separately.
                                        </p>

                                        <label>
                                            Department override
                                            <select
                                                value={override.department}
                                                onChange={(event) =>
                                                    setOverride((current) => ({
                                                        ...current,
                                                        department: event.target.value
                                                    }))
                                                }
                                            >
                                                <option value="">Keep AI recommendation</option>
                                                {DEPARTMENTS.map((item) => (
                                                    <option key={item}>{item}</option>
                                                ))}
                                            </select>
                                        </label>

                                        <label>
                                            Priority override
                                            <select
                                                value={override.priority}
                                                onChange={(event) =>
                                                    setOverride((current) => ({
                                                        ...current,
                                                        priority: event.target.value
                                                    }))
                                                }
                                            >
                                                <option value="">Keep AI priority</option>
                                                {PRIORITIES.slice().reverse().map((item) => (
                                                    <option key={item}>{item}</option>
                                                ))}
                                            </select>
                                        </label>

                                        <button
                                            className="admin-secondary-action"
                                            disabled={
                                                saving ||
                                                (!override.department && !override.priority)
                                            }
                                        >
                                            {saving ? "Saving…" : "Save overrides"}
                                        </button>
                                    </form>
                                </div>
                            </div>

                            <div className="admin-history-grid">
                                <div className="admin-detail-block">
                                    <span>Status history</span>

                                    {detail.statusHistory?.length ? (
                                        <ol className="admin-timeline">
                                            {detail.statusHistory
                                                .slice()
                                                .reverse()
                                                .map((entry, index) => (
                                                    <li key={`${entry._id || entry.updatedAt}-${index}`}>
                                                        <strong>
                                                            {entry.newStatus || entry.status}
                                                        </strong>
                                                        <small>
                                                            {entry.previousStatus
                                                                ? `${entry.previousStatus} → ${entry.newStatus || entry.status}`
                                                                : "Initial status"}{" "}
                                                            · {formatDate(entry.updatedAt)}
                                                        </small>
                                                        <small>
                                                            By {entry.updatedBy?.name ||
                                                                "Citizen / administrator"}
                                                        </small>
                                                        {entry.remarks && <p>{entry.remarks}</p>}
                                                    </li>
                                                ))}
                                        </ol>
                                    ) : (
                                        <p className="admin-muted">
                                            No status history recorded.
                                        </p>
                                    )}
                                </div>

                                <div className="admin-detail-block">
                                    <span>Internal admin notes</span>

                                    {detail.adminNotes?.length ? (
                                        <ul className="admin-notes-list">
                                            {detail.adminNotes
                                                .slice()
                                                .reverse()
                                                .map((entry, index) => (
                                                    <li key={`${entry._id || entry.createdAt}-${index}`}>
                                                        <p>{entry.note}</p>
                                                        <small>
                                                            {entry.addedBy?.name || "Administrator"} ·{" "}
                                                            {formatDate(entry.createdAt)}
                                                        </small>
                                                    </li>
                                                ))}
                                        </ul>
                                    ) : (
                                        <p className="admin-muted">
                                            No internal notes recorded.
                                        </p>
                                    )}
                                </div>
                            </div>
                        </>
                    )
                )}
            </section>
        );

    /* =========================
       OVERVIEW
    ========================= */

    const renderOverview = () => (
        <>
            <div className="admin-welcome-banner">
                <div>
                    <span>YOUR MUNICIPAL CONTROL CENTRE</span>
                    <h2>Making every report count.</h2>
                    <p>
                        Monitor civic issues, coordinate departments, and
                        keep track of the city's progress.
                    </p>
                </div>

                <div className="admin-welcome-decoration">C</div>
            </div>

            <div className="admin-stats-grid">
                {[
                    ["Total complaints", stats?.total, "All submissions", "blue", "▤"],
                    ["Pending", stats?.pending, "Awaiting review", "amber", "◷"],
                    ["Assigned", stats?.assigned, "Routed to departments", "violet", "↗"],
                    ["In progress", stats?.inProgress, "Work underway", "cyan", "⚙"],
                    ["Resolved", stats?.resolved, "Completed cases", "green", "✓"],
                    ["Critical priority", stats?.critical, "Requires attention", "red", "!"]
                ].map(([label, value, hint, color, icon]) => (
                    <article
                        className={`admin-stat-card ${color}`}
                        key={label}
                    >
                        <div className="admin-stat-top">
                            <span>{label}</span>
                            <i>{icon}</i>
                        </div>

                        <strong>
                            {loading || !stats ? "—" : value ?? 0}
                        </strong>

                        <small>{hint}</small>
                    </article>
                ))}
            </div>

            <div className="admin-chart-grid">
                <BarChart
                    title="Complaints by department"
                    rows={analytics?.department}
                />

                <BarChart
                    title="Priority distribution"
                    rows={analytics?.priority}
                />
            </div>

            <section className="admin-chart-card admin-trend-card">
                <div className="admin-section-title">
                    <div>
                        <h3>Monthly complaint trend</h3>
                        <p>
                            Rolling 12 months · Based on complaint submission dates
                        </p>
                    </div>

                    <button
                        className="admin-text-action"
                        onClick={() => selectSection("analytics")}
                    >
                        View analytics →
                    </button>
                </div>

                <BarChart
                    rows={(analytics?.trends || []).map((item) => ({
                        _id: new Date(
                            item.year,
                            item.month - 1,
                            1
                        ).toLocaleString(undefined, {
                            month: "short",
                            year: "2-digit"
                        }),
                        count: item.count
                    }))}
                />
            </section>

            <section className="admin-panel">
                <div className="admin-section-title">
                    <div>
                        <h3>Recent complaints</h3>
                        <p>Latest citizen submissions</p>
                    </div>

                    <button
                        className="admin-text-action"
                        onClick={() => selectSection("complaints")}
                    >
                        View all →
                    </button>
                </div>

                {renderComplaintTable()}
            </section>
        </>
    );

    let adminUser = {};

    try {
        adminUser = JSON.parse(localStorage.getItem("user") || "{}");
    } catch {
        adminUser = {};
    }

    /* =========================
       MAIN PAGE
    ========================= */

    return (
        <>
            <style>{`
                @import url('https://fonts.googleapis.com/css2?family=DM+Sans:wght@400;500;600;700;800&family=Manrope:wght@400;500;600;700;800&display=swap');

                .admin-shell {
                    --admin-green: #174f3c;
                    --admin-green-dark: #103b2d;
                    --admin-teal: #25a88b;
                    --admin-cream: #f8f6ef;
                    --admin-sage: #e8f0e9;
                    --admin-text: #26382f;
                    --admin-muted: #829087;
                    --admin-border: #e7e9df;
                    display: flex;
                    min-height: 100vh;
                    background: var(--admin-cream);
                    color: var(--admin-text);
                    font-family: 'DM Sans', sans-serif;
                    font-size: 14px;
                }

                .admin-shell * {
                    box-sizing: border-box;
                }

                .admin-sidebar {
                    width: 260px;
                    min-width: 260px;
                    min-height: 100vh;
                    background: var(--admin-green-dark);
                    color: #fff;
                    display: flex;
                    flex-direction: column;
                    padding: 27px 17px 18px;
                    position: sticky;
                    top: 0;
                    height: 100vh;
                    z-index: 10;
                }

                .admin-brand {
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    border: 0;
                    background: transparent;
                    color: white;
                    text-align: left;
                    padding: 5px 3px 35px;
                    cursor: pointer;
                    font-family: 'Manrope', sans-serif;
                    font-size: 19px;
                    font-weight: 800;
                }

                .admin-brand > span:last-child {
                    line-height: 1.35;
                }

                .admin-brand > span:last-child > span {
                    color: #5bd2b4;
                }

                .admin-brand small {
                    display: block;
                    color: #a9c4b8;
                    font-size: 11px;
                    font-weight: 400;
                    margin-top: 4px;
                    letter-spacing: .2px;
                }

                .admin-brand-mark {
                    width: 43px;
                    height: 43px;
                    display: grid;
                    place-items: center;
                    border-radius: 14px;
                    background: #27ad8d;
                    color: white;
                    font-size: 25px;
                    font-weight: 800;
                }

                .admin-nav-label {
                    padding: 0 12px 12px;
                    font-size: 10px;
                    letter-spacing: 2px;
                    font-weight: 800;
                    color: #8eafa1;
                }

                .admin-sidebar nav {
                    display: grid;
                    gap: 6px;
                }

                .admin-nav-item {
                    min-height: 46px;
                    display: flex;
                    align-items: center;
                    gap: 12px;
                    width: 100%;
                    padding: 10px 12px;
                    border: 0;
                    border-radius: 10px;
                    background: transparent;
                    color: #c6d9d0;
                    font-family: inherit;
                    font-size: 13px;
                    font-weight: 500;
                    text-align: left;
                    cursor: pointer;
                    transition: background .2s, color .2s, transform .2s;
                }

                .admin-nav-item:hover {
                    background: rgba(255,255,255,.09);
                    color: white;
                    transform: translateX(3px);
                }

                .admin-nav-item.active {
                    background: #28634e;
                    color: white;
                    box-shadow: inset 3px 0 #5bd2b4;
                }

                .admin-nav-icon {
                    width: 23px;
                    text-align: center;
                    font-size: 18px;
                    color: #9fd2bd;
                }

                .admin-nav-item b {
                    margin-left: auto;
                    display: grid;
                    place-items: center;
                    min-width: 22px;
                    height: 22px;
                    border-radius: 50%;
                    background: #e66b5d;
                    color: white;
                    font-size: 11px;
                }

                .admin-sidebar-footer {
                    display: flex;
                    align-items: center;
                    gap: 10px;
                    margin-top: auto;
                    padding: 18px 3px 2px;
                    border-top: 1px solid rgba(255,255,255,.15);
                }

                .admin-avatar {
                    width: 38px;
                    height: 38px;
                    flex-shrink: 0;
                    display: grid;
                    place-items: center;
                    border-radius: 50%;
                    background: #d7eee3;
                    color: var(--admin-green);
                    font-weight: 800;
                    font-size: 15px;
                }

                .admin-sidebar-footer div:nth-child(2) {
                    min-width: 0;
                    display: grid;
                    gap: 3px;
                }

                .admin-sidebar-footer strong {
                    font-size: 12px;
                    overflow: hidden;
                    text-overflow: ellipsis;
                }

                .admin-sidebar-footer small {
                    color: #a9c4b8;
                    font-size: 11px;
                }

                .admin-sidebar-footer button {
                    margin-left: auto;
                    border: 0;
                    background: transparent;
                    color: #c5ddd2;
                    cursor: pointer;
                    font-size: 20px;
                }

                .admin-main {
                    flex: 1;
                    min-width: 0;
                }

                .admin-topbar {
                    height: 67px;
                    padding: 0 4%;
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    background: rgba(255,255,255,.88);
                    border-bottom: 1px solid var(--admin-border);
                    position: sticky;
                    top: 0;
                    z-index: 8;
                    backdrop-filter: blur(14px);
                }

                .admin-topbar > div:first-child {
                    display: flex;
                    gap: 9px;
                    align-items: center;
                    color: #89968e;
                    font-size: 12px;
                }

                .admin-topbar strong {
                    color: var(--admin-green);
                    font-weight: 700;
                }

                .admin-topbar-actions {
                    display: flex;
                    align-items: center;
                    gap: 20px;
                }

                .admin-live-indicator {
                    display: flex;
                    align-items: center;
                    gap: 8px;
                    color: #718078;
                    font-size: 12px;
                }

                .admin-live-indicator:before {
                    content: "";
                    width: 8px;
                    height: 8px;
                    border-radius: 50%;
                    background: #28b68c;
                    box-shadow: 0 0 0 4px #e2f4eb;
                    animation: adminPulse 2s infinite;
                }

                @keyframes adminPulse {
                    50% { box-shadow: 0 0 0 7px rgba(40,182,140,0); }
                }

                .admin-topbar-actions button {
                    position: relative;
                    border: 1px solid var(--admin-border);
                    border-radius: 10px;
                    width: 37px;
                    height: 37px;
                    background: white;
                    color: var(--admin-green);
                    cursor: pointer;
                    font-size: 17px;
                }

                .admin-topbar-actions button i {
                    position: absolute;
                    top: -7px;
                    right: -7px;
                    background: #e66b5d;
                    color: white;
                    border-radius: 20px;
                    padding: 3px 6px;
                    font-size: 9px;
                    font-style: normal;
                }

                .admin-content {
                    max-width: 1600px;
                    margin: auto;
                    padding: 32px 4% 55px;
                }

                .admin-page-heading {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 20px;
                    margin-bottom: 27px;
                }

                .admin-eyebrow {
                    display: block;
                    color: #23977a;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 2px;
                    margin-bottom: 9px;
                }

                .admin-page-heading h1 {
                    margin: 0;
                    color: #193d30;
                    font-family: 'Manrope', sans-serif;
                    font-size: clamp(27px, 3vw, 37px);
                    font-weight: 800;
                    letter-spacing: -1.4px;
                }

                .admin-page-heading p {
                    color: #829087;
                    margin: 7px 0 0;
                    font-size: 13px;
                }

                .admin-refresh-button {
                    padding: 11px 17px;
                    border: 1px solid #dce5db;
                    border-radius: 9px;
                    background: white;
                    color: var(--admin-green);
                    font-family: inherit;
                    font-weight: 700;
                    font-size: 12px;
                    cursor: pointer;
                    transition: .2s;
                }

                .admin-refresh-button:hover {
                    background: var(--admin-green);
                    color: white;
                    transform: translateY(-2px);
                }

                .admin-welcome-banner {
                    position: relative;
                    overflow: hidden;
                    min-height: 170px;
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    padding: 29px 34px;
                    margin-bottom: 23px;
                    border-radius: 17px;
                    background: linear-gradient(112deg, #174f3c, #26785c);
                    color: white;
                    box-shadow: 0 12px 30px rgba(23,79,60,.13);
                }

                .admin-welcome-banner > div:first-child {
                    position: relative;
                    z-index: 1;
                    max-width: 570px;
                }

                .admin-welcome-banner span {
                    color: #a7e5ce;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: 2px;
                }

                .admin-welcome-banner h2 {
                    margin: 10px 0 7px;
                    font-family: 'Manrope', sans-serif;
                    font-size: clamp(23px, 3vw, 31px);
                    letter-spacing: -.8px;
                }

                .admin-welcome-banner p {
                    margin: 0;
                    color: #d1e6db;
                    font-size: 13px;
                    line-height: 1.7;
                }

                .admin-welcome-decoration {
                    position: absolute;
                    right: 55px;
                    top: -83px;
                    width: 280px;
                    height: 280px;
                    border: 1px solid rgba(255,255,255,.17);
                    border-radius: 50%;
                    display: grid;
                    place-items: center;
                    color: rgba(255,255,255,.09);
                    font-size: 210px;
                    font-weight: 800;
                }

                .admin-stats-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 15px;
                    margin-bottom: 20px;
                }

                .admin-stat-card {
                    min-width: 0;
                    position: relative;
                    overflow: hidden;
                    padding: 19px 20px;
                    border: 1px solid var(--admin-border);
                    border-radius: 13px;
                    background: #fff;
                    box-shadow: 0 4px 15px rgba(36,66,49,.025);
                    transition: transform .22s, box-shadow .22s;
                }

                .admin-stat-card:hover {
                    transform: translateY(-4px);
                    box-shadow: 0 12px 25px rgba(36,66,49,.08);
                }

                .admin-stat-top {
                    display: flex;
                    align-items: center;
                    justify-content: space-between;
                    gap: 8px;
                    color: #78867d;
                    font-size: 12px;
                    font-weight: 600;
                }

                .admin-stat-top i {
                    width: 31px;
                    height: 31px;
                    display: grid;
                    place-items: center;
                    border-radius: 10px;
                    background: #edf4ee;
                    color: var(--admin-green);
                    font-style: normal;
                    font-size: 16px;
                }

                .admin-stat-card > strong {
                    display: block;
                    margin: 11px 0 5px;
                    font-family: 'Manrope', sans-serif;
                    font-size: 32px;
                    line-height: 1.2;
                    color: #203b30;
                }

                .admin-stat-card > small {
                    color: #9aa59d;
                    font-size: 11px;
                }

                .admin-stat-card.amber .admin-stat-top i { background: #fff3df; color: #b47b24; }
                .admin-stat-card.violet .admin-stat-top i { background: #f0edfa; color: #7862a8; }
                .admin-stat-card.cyan .admin-stat-top i { background: #e8f5f4; color: #318d8b; }
                .admin-stat-card.green .admin-stat-top i { background: #e5f4e9; color: #318b55; }
                .admin-stat-card.red .admin-stat-top i { background: #fbecea; color: #c65d52; }

                .admin-chart-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 18px;
                    margin-bottom: 19px;
                }

                .admin-chart-card,
                .admin-panel,
                .admin-detail-card {
                    min-width: 0;
                    padding: 23px;
                    border: 1px solid var(--admin-border);
                    border-radius: 14px;
                    background: #fff;
                    box-shadow: 0 5px 20px rgba(36,66,49,.025);
                }

                .admin-chart-card h3,
                .admin-panel h3 {
                    margin: 0 0 19px;
                    color: #284437;
                    font-family: 'Manrope', sans-serif;
                    font-size: 15px;
                    font-weight: 800;
                }

                .admin-bars {
                    display: grid;
                    gap: 19px;
                }

                .admin-bar-row {
                    display: grid;
                    grid-template-columns: minmax(90px, 155px) 1fr 25px;
                    align-items: center;
                    gap: 12px;
                    color: #738178;
                    font-size: 11px;
                }

                .admin-bar-row > span {
                    overflow: hidden;
                    white-space: nowrap;
                    text-overflow: ellipsis;
                }

                .admin-bar-row strong {
                    text-align: right;
                    color: #334c3e;
                    font-size: 12px;
                }

                .admin-bar-track {
                    height: 8px;
                    overflow: hidden;
                    border-radius: 20px;
                    background: #edf1eb;
                }

                .admin-bar-track i {
                    display: block;
                    height: 100%;
                    border-radius: 20px;
                    background: linear-gradient(90deg, #229b7c, #67c9a9);
                    transition: width .6s ease;
                }

                .admin-trend-card {
                    margin-bottom: 19px;
                }

                .admin-trend-card .admin-chart-card {
                    border: 0;
                    padding: 0;
                    box-shadow: none;
                }

                .admin-section-title {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 15px;
                    margin-bottom: 19px;
                }

                .admin-section-title h3 {
                    margin: 0 0 5px;
                }

                .admin-section-title p {
                    margin: 0;
                    color: #94a097;
                    font-size: 11px;
                }

                .admin-text-action {
                    border: 0;
                    background: transparent;
                    color: #21876a;
                    font-family: inherit;
                    font-size: 12px;
                    font-weight: 800;
                    cursor: pointer;
                    white-space: nowrap;
                }

                .admin-text-action:hover {
                    color: #103b2d;
                }

                .admin-filter-grid {
                    display: grid;
                    grid-template-columns: repeat(3, minmax(0, 1fr));
                    gap: 13px;
                    margin-bottom: 20px;
                }

                .admin-filter-grid label,
                .admin-action-card label,
                .authority-routing-form label {
                    display: grid;
                    gap: 7px;
                    color: #607268;
                    font-size: 11px;
                    font-weight: 700;
                }

                .admin-shell input,
                .admin-shell select,
                .admin-shell textarea {
                    width: 100%;
                    min-width: 0;
                    min-height: 42px;
                    padding: 10px 12px;
                    border: 1px solid #dfe7df;
                    border-radius: 8px;
                    outline: none;
                    background: #fcfdfb;
                    color: #30483b;
                    font-family: inherit;
                    font-size: 12px;
                    transition: border-color .2s, box-shadow .2s;
                }

                .admin-shell input:focus,
                .admin-shell select:focus,
                .admin-shell textarea:focus {
                    border-color: #36a987;
                    box-shadow: 0 0 0 3px rgba(54,169,135,.11);
                }

                .admin-shell textarea {
                    min-height: 80px;
                    resize: vertical;
                }

                .admin-search-field {
                    grid-column: span 1;
                }

                .admin-table-scroll {
                    width: 100%;
                    overflow-x: auto;
                    border: 1px solid #edf0e9;
                    border-radius: 10px;
                }

                .admin-modern-table {
                    width: 100%;
                    min-width: 850px;
                    border-collapse: collapse;
                    text-align: left;
                }

                .admin-modern-table th {
                    padding: 14px 13px;
                    background: #f4f7f1;
                    color: #75847a;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: .5px;
                    white-space: nowrap;
                }

                .admin-modern-table td {
                    padding: 14px 13px;
                    border-top: 1px solid #edf0e9;
                    color: #53665b;
                    font-size: 11px;
                    vertical-align: middle;
                }

                .admin-modern-table tbody tr {
                    cursor: pointer;
                    transition: background .2s;
                }

                .admin-modern-table tbody tr:hover,
                .admin-modern-table tbody tr.is-selected {
                    background: #f0f7f1;
                }

                .admin-modern-table td small {
                    display: block;
                    margin-top: 5px;
                    color: #99a59c;
                    font-size: 10px;
                }

                .admin-link-button {
                    padding: 0;
                    border: 0;
                    background: transparent;
                    color: #236e53;
                    font-family: inherit;
                    font-size: 11px;
                    font-weight: 800;
                    text-align: left;
                    cursor: pointer;
                }

                .admin-link-button:hover {
                    text-decoration: underline;
                }

                .priority-badge,
                .admin-review-tag,
                .routing-state,
                .admin-ai-status {
                    display: inline-flex;
                    align-items: center;
                    padding: 5px 9px;
                    border-radius: 20px;
                    font-size: 10px;
                    font-weight: 800;
                    white-space: nowrap;
                }

                .priority-critical { background: #fce9e6; color: #c04f43; }
                .priority-high { background: #fff0e1; color: #b66a28; }
                .priority-medium { background: #e9f2e7; color: #397d4f; }
                .priority-low { background: #edf1f2; color: #657c81; }

                .admin-review-tag {
                    background: #f5f0e4;
                    color: #9b783a;
                }

                .admin-pagination {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 15px;
                    padding-top: 17px;
                    color: #89958c;
                    font-size: 11px;
                }

                .admin-pagination > div {
                    display: flex;
                    gap: 8px;
                }

                .admin-pagination button {
                    padding: 8px 13px;
                    border: 1px solid #dfe7df;
                    border-radius: 7px;
                    background: white;
                    color: #35634c;
                    font-family: inherit;
                    font-size: 11px;
                    cursor: pointer;
                }

                .admin-pagination button:disabled {
                    opacity: .4;
                    cursor: not-allowed;
                }

                .admin-workspace-empty {
                    display: grid;
                    place-items: center;
                    gap: 8px;
                    min-height: 150px;
                    color: #89978d;
                    text-align: center;
                    font-size: 12px;
                }

                .admin-workspace-empty strong {
                    color: #365344;
                    font-size: 14px;
                }

                .admin-muted {
                    color: #89968d;
                    font-size: 12px;
                    line-height: 1.7;
                }

                .admin-detail-card {
                    margin-top: 20px;
                    scroll-margin-top: 85px;
                    animation: adminEnter .3s ease both;
                }

                @keyframes adminEnter {
                    from { opacity: 0; transform: translateY(10px); }
                    to { opacity: 1; transform: translateY(0); }
                }

                .admin-detail-heading {
                    display: flex;
                    justify-content: space-between;
                    align-items: flex-start;
                    gap: 15px;
                    margin-bottom: 22px;
                }

                .admin-detail-heading h2,
                .admin-detail-heading h3 {
                    margin: 0;
                    color: #254333;
                    font-family: 'Manrope', sans-serif;
                }

                .admin-detail-heading h2 {
                    font-size: 22px;
                }

                .admin-detail-heading h3 {
                    font-size: 17px;
                }

                .admin-close-button {
                    width: 34px;
                    height: 34px;
                    border: 1px solid #e4e9e1;
                    border-radius: 9px;
                    background: #f8faf6;
                    color: #52705e;
                    font-size: 21px;
                    cursor: pointer;
                }

                .admin-detail-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 16px;
                    margin-bottom: 19px;
                }

                .admin-detail-grid > div {
                    min-width: 0;
                    padding: 13px;
                    border-radius: 9px;
                    background: #f7f9f5;
                }

                .admin-detail-grid > div > span,
                .admin-detail-block > span {
                    display: block;
                    margin-bottom: 7px;
                    color: #849288;
                    font-size: 10px;
                    font-weight: 800;
                    letter-spacing: .4px;
                    text-transform: uppercase;
                }

                .admin-detail-grid strong {
                    display: block;
                    color: #304d3c;
                    font-size: 12px;
                    overflow-wrap: anywhere;
                }

                .admin-detail-grid a {
                    display: inline-block;
                    margin-top: 5px;
                    color: #26866b;
                    font-size: 11px;
                }

                .admin-detail-grid small {
                    display: block;
                    margin-top: 5px;
                    color: #8b988f;
                    font-size: 10px;
                }

                .government-routing-card {
                    margin: 22px 0;
                    padding: 20px;
                    border: 1px solid #dce9dd;
                    border-radius: 12px;
                    background: #f7faf5;
                }

                .routing-state {
                    background: #e8f1e8;
                    color: #36734e;
                }

                .routing-manual-review-required {
                    background: #fff2df;
                    color: #a8752e;
                }

                .government-routing-reason {
                    padding: 12px;
                    border-radius: 8px;
                    background: white;
                    color: #6e7f73;
                    font-size: 12px;
                    line-height: 1.7;
                }

                .authority-source-link {
                    display: inline-block;
                    margin: 5px 0 15px;
                    color: #23836a;
                    font-size: 12px;
                    font-weight: 700;
                }

                .authority-routing-form,
                .admin-action-card {
                    display: grid;
                    gap: 14px;
                    padding: 19px;
                    border: 1px solid #e5eae2;
                    border-radius: 11px;
                    background: white;
                }

                .authority-routing-form h4 {
                    margin: 0;
                    color: #315542;
                    font-family: 'Manrope', sans-serif;
                    font-size: 14px;
                }

                .authority-routing-form button,
                .admin-action-card > button {
                    min-height: 42px;
                    padding: 10px 15px;
                    border: 0;
                    border-radius: 8px;
                    background: #1d684c;
                    color: white;
                    font-family: inherit;
                    font-size: 12px;
                    font-weight: 800;
                    cursor: pointer;
                    transition: background .2s, transform .2s;
                }

                .authority-routing-form button:hover,
                .admin-action-card > button:hover {
                    background: #124a35;
                    transform: translateY(-1px);
                }

                .authority-routing-form button:disabled,
                .admin-action-card > button:disabled {
                    opacity: .55;
                    cursor: not-allowed;
                    transform: none;
                }

                .authority-routing-form > small,
                .admin-action-card > small {
                    color: #89978e;
                    font-size: 10px;
                    line-height: 1.6;
                }

                .admin-detail-block {
                    margin: 19px 0;
                    padding: 16px;
                    border: 1px solid #e9ede6;
                    border-radius: 10px;
                    background: #fff;
                }

                .admin-detail-block p {
                    color: #65756a;
                    font-size: 12px;
                    line-height: 1.8;
                    overflow-wrap: anywhere;
                }

                .admin-ai-card {
                    margin: 18px 0;
                    padding: 19px;
                    border: 1px solid #dceae2;
                    border-radius: 11px;
                    background: #f4f9f4;
                }

                .admin-ai-status {
                    margin-left: 9px;
                    background: #e2f1e6;
                    color: #38764f;
                }

                .admin-ai-card > p {
                    color: #718176;
                    font-size: 12px;
                    line-height: 1.7;
                }

                .admin-evidence-grid {
                    display: grid;
                    grid-template-columns: repeat(auto-fill, minmax(130px, 1fr));
                    gap: 12px;
                }

                .admin-evidence-grid a {
                    overflow: hidden;
                    border: 1px solid #e4eae2;
                    border-radius: 9px;
                    background: #f8faf6;
                    color: #327353;
                    text-decoration: none;
                    font-size: 11px;
                }

                .admin-evidence-grid img {
                    width: 100%;
                    height: 110px;
                    display: block;
                    object-fit: cover;
                }

                .admin-evidence-grid small {
                    display: block;
                    padding: 8px;
                }

                .admin-action-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 16px;
                    margin-top: 20px;
                }

                .admin-action-card h3 {
                    margin: 0;
                    color: #2e4d3b;
                    font-family: 'Manrope', sans-serif;
                    font-size: 15px;
                }

                .admin-action-stack {
                    display: grid;
                    gap: 16px;
                }

                .admin-secondary-action {
                    background: #eaf2e9 !important;
                    color: #286448 !important;
                }

                .admin-secondary-action:hover {
                    background: #dcebdd !important;
                }

                .admin-history-grid {
                    display: grid;
                    grid-template-columns: repeat(2, minmax(0, 1fr));
                    gap: 16px;
                }

                .admin-timeline {
                    display: grid;
                    gap: 16px;
                    padding-left: 20px;
                }

                .admin-timeline li {
                    padding-left: 5px;
                    color: #617469;
                    font-size: 12px;
                }

                .admin-timeline li::marker {
                    color: #279a78;
                }

                .admin-timeline strong,
                .admin-timeline small {
                    display: block;
                    margin-bottom: 5px;
                }

                .admin-timeline small {
                    color: #8b988e;
                    font-size: 10px;
                }

                .admin-notes-list {
                    display: grid;
                    gap: 12px;
                    padding-left: 17px;
                }

                .admin-notes-list li::marker {
                    color: #269778;
                }

                .admin-notes-list p {
                    margin: 0 0 5px;
                }

                .admin-notes-list small {
                    color: #89968e;
                    font-size: 10px;
                }

                .admin-resolution-banner {
                    display: flex;
                    align-items: center;
                    gap: 35px;
                    padding: 23px;
                    margin-bottom: 19px;
                    border: 1px solid #dce9dc;
                    border-radius: 13px;
                    background: #f1f7ef;
                }

                .admin-resolution-banner > div:first-child {
                    display: grid;
                    gap: 5px;
                }

                .admin-resolution-banner span {
                    color: #668071;
                    font-size: 11px;
                    font-weight: 700;
                }

                .admin-resolution-banner strong {
                    color: #205b40;
                    font-family: 'Manrope', sans-serif;
                    font-size: 32px;
                }

                .admin-resolution-banner small {
                    color: #85958a;
                    font-size: 10px;
                }

                .admin-resolution-track {
                    flex: 1;
                    height: 11px;
                    overflow: hidden;
                    border-radius: 20px;
                    background: #dce8dc;
                }

                .admin-resolution-track i {
                    display: block;
                    height: 100%;
                    border-radius: 20px;
                    background: linear-gradient(90deg, #218363, #6bc49c);
                }

                .admin-trend-grid {
                    display: grid;
                    grid-template-columns: repeat(6, minmax(0, 1fr));
                    gap: 10px;
                }

                .admin-trend-grid > div {
                    padding: 13px;
                    border-radius: 9px;
                    background: #f3f7f1;
                    text-align: center;
                }

                .admin-trend-grid span {
                    display: block;
                    color: #85958a;
                    font-size: 10px;
                }

                .admin-trend-grid strong {
                    display: block;
                    margin-top: 7px;
                    color: #28684b;
                    font-size: 18px;
                }

                .admin-department-list {
                    display: grid;
                    gap: 10px;
                }

                .admin-department-list > div {
                    display: flex;
                    justify-content: space-between;
                    gap: 10px;
                    padding: 11px 12px;
                    border-radius: 8px;
                    background: #f5f8f3;
                    color: #607267;
                    font-size: 11px;
                }

                .admin-department-list strong {
                    color: #28694d;
                }

                .admin-alert {
                    display: flex;
                    justify-content: space-between;
                    align-items: center;
                    gap: 15px;
                    margin-bottom: 18px;
                    padding: 12px 15px;
                    border: 1px solid #e8d7ad;
                    border-radius: 9px;
                    background: #fff9e9;
                    color: #806632;
                    font-size: 12px;
                }

                .admin-alert button {
                    border: 0;
                    background: transparent;
                    color: inherit;
                    cursor: pointer;
                    font-size: 19px;
                }

                .admin-notification-list {
                    display: grid;
                    gap: 9px;
                }

                .admin-notification {
                    display: flex;
                    gap: 13px;
                    align-items: flex-start;
                    width: 100%;
                    padding: 15px;
                    border: 1px solid #e9ede6;
                    border-radius: 10px;
                    background: white;
                    text-align: left;
                    cursor: pointer;
                    transition: background .2s, border .2s;
                }

                .admin-notification:hover {
                    background: #f5f9f4;
                    border-color: #cbded0;
                }

                .admin-notification-dot {
                    width: 9px;
                    height: 9px;
                    flex-shrink: 0;
                    margin-top: 5px;
                    border-radius: 50%;
                    background: #2baa83;
                }

                .admin-notification.read .admin-notification-dot {
                    background: #c9d3cb;
                }

                .admin-notification > span:last-child {
                    display: grid;
                    gap: 6px;
                }

                .admin-notification strong {
                    color: #315340;
                    font-size: 12px;
                }

                .admin-notification small {
                    color: #8b988e;
                    font-size: 11px;
                    line-height: 1.5;
                }

                @media (min-width: 1450px) {
                    .admin-stats-grid {
                        grid-template-columns: repeat(6, minmax(0, 1fr));
                    }
                }

                @media (max-width: 1050px) {
                    .admin-sidebar {
                        width: 220px;
                        min-width: 220px;
                    }

                    .admin-content {
                        padding-left: 25px;
                        padding-right: 25px;
                    }

                    .admin-stats-grid {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }
                }

                @media (max-width: 760px) {
                    .admin-shell {
                        display: block;
                    }

                    .admin-sidebar {
                        position: relative;
                        width: 100%;
                        min-width: 0;
                        height: auto;
                        min-height: 0;
                        padding: 13px;
                    }

                    .admin-brand {
                        padding: 2px 3px 14px;
                    }

                    .admin-nav-label {
                        padding-bottom: 8px;
                    }

                    .admin-sidebar nav {
                        display: flex;
                        overflow-x: auto;
                        padding-bottom: 5px;
                    }

                    .admin-nav-item {
                        flex: 0 0 auto;
                        width: auto;
                        min-height: 39px;
                        font-size: 11px;
                    }

                    .admin-sidebar-footer {
                        display: none;
                    }

                    .admin-topbar {
                        position: relative;
                        padding: 0 17px;
                    }

                    .admin-content {
                        padding: 24px 15px 35px;
                    }

                    .admin-page-heading {
                        align-items: flex-start;
                    }

                    .admin-refresh-button {
                        padding: 9px;
                        font-size: 10px;
                    }

                    .admin-chart-grid,
                    .admin-action-grid,
                    .admin-history-grid {
                        grid-template-columns: 1fr;
                    }

                    .admin-filter-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .admin-detail-grid {
                        grid-template-columns: 1fr 1fr;
                    }

                    .admin-trend-grid {
                        grid-template-columns: repeat(3, minmax(0, 1fr));
                    }

                    .admin-welcome-decoration {
                        right: -100px;
                    }
                }

                @media (max-width: 460px) {
                    .admin-stats-grid {
                        grid-template-columns: repeat(2, minmax(0, 1fr));
                    }

                    .admin-stat-card {
                        padding: 14px;
                    }

                    .admin-stat-card > strong {
                        font-size: 27px;
                    }

                    .admin-filter-grid,
                    .admin-detail-grid {
                        grid-template-columns: 1fr;
                    }

                    .admin-page-heading {
                        flex-direction: column;
                    }

                    .admin-resolution-banner {
                        align-items: flex-start;
                        flex-direction: column;
                        gap: 15px;
                    }

                    .admin-resolution-track {
                        width: 100%;
                        flex: auto;
                    }

                    .admin-pagination {
                        align-items: flex-start;
                        flex-direction: column;
                    }

                    .admin-chart-card,
                    .admin-panel,
                    .admin-detail-card {
                        padding: 16px;
                    }
                }
                    .admin-shell {
    display: grid !important;
    grid-template-columns: 280px minmax(0, 1fr) !important;
    width: 100% !important;
    max-width: 100% !important;
    min-height: 100vh;
    overflow-x: hidden;
}

.admin-sidebar {
    width: 280px !important;
    min-width: 280px !important;
    position: sticky;
    top: 0;
    height: 100vh;
}

.admin-main {
    grid-column: 2;
    width: 100% !important;
    min-width: 0 !important;
    margin: 0 !important;
    padding: 0 !important;
}

.admin-topbar {
    width: 100% !important;
    margin: 0 !important;
}

.admin-content {
    width: 100% !important;
    max-width: none !important;
    margin: 0 !important;
    padding: 36px 40px !important;
    box-sizing: border-box;
}

.admin-stats-grid,
.admin-chart-grid {
    width: 100%;
    min-width: 0;
}

@media (max-width: 900px) {
    .admin-shell {
        grid-template-columns: 220px minmax(0, 1fr) !important;
    }

    .admin-sidebar {
        width: 220px !important;
        min-width: 220px !important;
    }

    .admin-content {
        padding: 24px 20px !important;
    }
}.admin-sidebar {
    display: flex !important;
    flex-direction: column !important;
    min-height: 100vh !important;
    height: 100vh !important;
    box-sizing: border-box !important;
    overflow-y: auto !important;
    background: #103f32 !important;
}

.admin-sidebar nav {
    flex: 1 0 auto;
}

.admin-sidebar-footer {
    margin-top: auto !important;
    flex-shrink: 0 !important;
    width: 100% !important;
    box-sizing: border-box !important;
    padding: 18px 12px !important;
    background: #103f32 !important;
    border-top: 1px solid rgba(255,255,255,0.14) !important;
    color: #ffffff !important;
}

.admin-sidebar-footer strong {
    color: #ffffff !important;
}

.admin-sidebar-footer small {
    color: #b9d6cd !important;
}

.admin-sidebar-footer button {
    color: #b9d6cd !important;
}.admin-sidebar {
    display: flex !important;
    flex-direction: column !important;
    min-height: 100vh !important;
    height: 100vh !important;
    box-sizing: border-box !important;
    overflow-y: auto !important;
    background: #103f32 !important;
}

.admin-sidebar nav {
    flex: 1 0 auto;
}

.admin-sidebar-footer {
    margin-top: auto !important;
    flex-shrink: 0 !important;
    width: 100% !important;
    box-sizing: border-box !important;
    padding: 18px 12px !important;
    background: #103f32 !important;
    border-top: 1px solid rgba(255,255,255,0.14) !important;
    color: #ffffff !important;
}

.admin-sidebar-footer strong {
    color: #ffffff !important;
}

.admin-sidebar-footer small {
    color: #b9d6cd !important;
}

.admin-sidebar-footer button {
    color: #b9d6cd !important;
}/* Main application layout */
.admin-shell {
    display: flex !important;
    width: 100% !important;
    height: 100vh !important;
    min-height: 100vh !important;
    overflow: hidden !important;
}

/* Fixed left sidebar */
.admin-sidebar {
    position: fixed !important;
    top: 0 !important;
    left: 0 !important;
    bottom: 0 !important;
    width: 280px !important;
    height: 100vh !important;
    min-height: 100vh !important;
    display: flex !important;
    flex-direction: column !important;
    overflow: hidden !important;
    z-index: 1000 !important;
}

/* Sidebar navigation scrolls only if necessary */
.admin-sidebar nav {
    flex: 1 !important;
    min-height: 0 !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
}

/* Profile remains at the bottom */
.admin-sidebar-footer {
    flex-shrink: 0 !important;
    margin-top: auto !important;
}

/* Right dashboard is independently scrollable */
.admin-main {
    margin-left: 280px !important;
    width: calc(100% - 280px) !important;
    height: 100vh !important;
    min-width: 0 !important;
    overflow-y: auto !important;
    overflow-x: hidden !important;
}

/* Keep dashboard content within its area */
.admin-content {
    width: 100% !important;
    max-width: none !important;
    box-sizing: border-box !important;
}
            `}</style>

            <div className="admin-shell">
                <aside className="admin-sidebar">
                    <button
                        className="admin-brand"
                        onClick={() => selectSection("overview")}
                    >
                        <span className="admin-brand-mark">C</span>

                        <span>
                            Civic<span>Connect</span>
                            <small>Municipal operations</small>
                        </span>
                    </button>

                    <div className="admin-nav-label">WORKSPACE</div>

                    <nav>
                        {navItems.map((item) => (
                            <button
                                key={item.id}
                                className={`admin-nav-item ${
                                    section === item.id ||
                                    (section === "complaints" &&
                                        item.id === "pending" &&
                                        filters.status === "Pending")
                                        ? "active"
                                        : ""
                                }`}
                                onClick={() => selectSection(item.id)}
                            >
                                <span className="admin-nav-icon">
                                    {item.icon}
                                </span>

                                {item.label}

                                {item.id === "notifications" && unread > 0 && (
                                    <b>{unread}</b>
                                )}
                            </button>
                        ))}
                    </nav>

                    <div className="admin-sidebar-footer">
                        <div className="admin-avatar">
                            {(adminUser.name || "A").slice(0, 1).toUpperCase()}
                        </div>

                        <div>
                            <strong>{adminUser.name || "Administrator"}</strong>
                            <small>Administrator</small>
                        </div>

                        <button
                            title="Log out"
                            onClick={() => {
                                localStorage.removeItem("token");
                                localStorage.removeItem("user");
                                navigate("/");
                            }}
                        >
                            ↗
                        </button>
                    </div>
                </aside>

                <main className="admin-main">
                    <header className="admin-topbar">
                        <div>
                            <span>Administration</span>
                            <strong>/ {activeTitle}</strong>
                        </div>

                        <div className="admin-topbar-actions">
                            <span className="admin-live-indicator">
                                Live system data
                            </span>

                            <button
                                aria-label="Notifications"
                                onClick={() => selectSection("notifications")}
                            >
                                ♧
                                {unread > 0 && <i>{unread}</i>}
                            </button>
                        </div>
                    </header>

                    <div className="admin-content">
                        <div className="admin-page-heading">
                            <div>
                                <span className="admin-eyebrow">
                                    CIVICCONNECT · ADMIN CONSOLE
                                </span>

                                <h1>{activeTitle}</h1>

                                <p>
                                    {section === "overview"
                                        ? "A real-time view of reports and municipal response."
                                        : section === "complaints"
                                            ? "Review citizen reports, route work, and track outcomes."
                                            : section === "map"
                                                ? "Explore GPS-tagged reports and open their details."
                                                : section === "authorities"
                                                    ? "Maintain official, verified authority records for the Kurnool pilot."
                                                    : section === "departments"
                                                        ? "Monitor incoming workload across municipal departments."
                                                        : section === "analytics"
                                                            ? "Operational insight from complaints stored in MongoDB."
                                                            : "System activity and complaint updates."}
                                </p>
                            </div>

                            <button
                                className="admin-refresh-button"
                                onClick={() => {
                                    loadSummary();
                                    loadComplaints();

                                    if (section === "authorities") {
                                        loadAuthorities();
                                    }
                                }}
                            >
                                ↻ Refresh data
                            </button>
                        </div>

                        {message && (
                            <div className="admin-alert" role="alert">
                                <span>{message}</span>
                                <button onClick={() => setMessage("")}>×</button>
                            </div>
                        )}

                        {section === "overview" && renderOverview()}

                        {section === "complaints" && (
                            <section className="admin-panel">
                                {renderComplaintTable()}
                            </section>
                        )}

                        {section === "map" && (
                            <AdminComplaintMap
                                onOpenComplaint={openComplaintFromMap}
                            />
                        )}

                        {section === "authorities" && (
                            <AuthorityManagement
                                onAuthoritiesChanged={handleAuthoritiesChanged}
                            />
                        )}

                        {section === "departments" && (
                            <>
                                <div className="admin-chart-grid">
                                    <BarChart
                                        title="Current department workload"
                                        rows={departmentRows}
                                        emptyLabel="No complaint records to summarize"
                                    />

                                    <section className="admin-chart-card">
                                        <h3>Department routing</h3>

                                        <p className="admin-muted">
                                            Assignments are persisted per complaint.
                                            Select a complaint from the list to assign
                                            or change its department, add the
                                            responsible staff member, and record an
                                            internal note.
                                        </p>

                                        <div className="admin-department-list">
                                            {DEPARTMENTS.map((department) => (
                                                <div key={department}>
                                                    <span>{department}</span>
                                                    <strong>
                                                        {departmentRows.find(
                                                            (row) => row._id === department
                                                        )?.count || 0}
                                                    </strong>
                                                </div>
                                            ))}
                                        </div>
                                    </section>
                                </div>

                                <section className="admin-panel">
                                    {renderComplaintTable()}
                                </section>
                            </>
                        )}

                        {section === "analytics" && analytics && (
                            <>
                                <div className="admin-resolution-banner">
                                    <div>
                                        <span>Resolution performance</span>

                                        <strong>
                                            {analytics.total
                                                ? Math.round(
                                                    (analytics.resolved /
                                                        analytics.total) *
                                                    100
                                                )
                                                : 0}%
                                        </strong>

                                        <small>
                                            {analytics.resolved} resolved ·{" "}
                                            {analytics.unresolved} unresolved of{" "}
                                            {analytics.total} total
                                        </small>
                                    </div>

                                    <div className="admin-resolution-track">
                                        <i
                                            style={{
                                                width: `${
                                                    analytics.total
                                                        ? (analytics.resolved /
                                                            analytics.total) *
                                                        100
                                                        : 0
                                                }%`
                                            }}
                                        />
                                    </div>
                                </div>

                                <div className="admin-chart-grid">
                                    <BarChart
                                        title="Department-wise distribution"
                                        rows={analytics.department}
                                    />

                                    <BarChart
                                        title="Priority-wise distribution"
                                        rows={analytics.priority}
                                    />

                                    <BarChart
                                        title="Status-wise distribution"
                                        rows={analytics.status}
                                    />
                                </div>

                                <section className="admin-chart-card">
                                    <h3>Complaint trends over time</h3>

                                    <p className="admin-muted">
                                        Monthly submissions for the latest 12-month period.
                                    </p>

                                    <div className="admin-trend-grid">
                                        {(analytics.trends || []).map((item) => (
                                            <div key={`${item.year}-${item.month}`}>
                                                <span>
                                                    {new Date(
                                                        item.year,
                                                        item.month - 1,
                                                        1
                                                    ).toLocaleString(undefined, {
                                                        month: "short"
                                                    })}
                                                </span>

                                                <strong>{item.count}</strong>
                                            </div>
                                        ))}
                                    </div>

                                    {!analytics.trends?.length && (
                                        <p className="admin-muted">
                                            No dated complaints in this period.
                                        </p>
                                    )}
                                </section>
                            </>
                        )}

                        {section === "notifications" && (
                            <section className="admin-panel">
                                <div className="admin-section-title">
                                    <div>
                                        <h3>Notifications</h3>
                                        <p>
                                            {unread} unread notification
                                            {unread === 1 ? "" : "s"}
                                        </p>
                                    </div>

                                    <button
                                        className="admin-text-action"
                                        onClick={markAllRead}
                                        disabled={!unread}
                                    >
                                        Mark all as read
                                    </button>
                                </div>

                                {notifications.length ? (
                                    <div className="admin-notification-list">
                                        {notifications.map((item) => (
                                            <button
                                                key={item._id}
                                                className={`admin-notification ${
                                                    item.readAt ? "read" : "unread"
                                                }`}
                                                onClick={() => {
                                                    markRead(item);

                                                    if (item.complaint?._id) {
                                                        openComplaint(item.complaint._id);
                                                    }
                                                }}
                                            >
                                                <span className="admin-notification-dot" />

                                                <span>
                                                    <strong>{item.title}</strong>
                                                    <small>{item.message}</small>
                                                    <small>
                                                        {formatDate(item.createdAt)}
                                                        {item.complaint?.status
                                                            ? ` · ${item.complaint.status}`
                                                            : ""}
                                                    </small>
                                                </span>
                                            </button>
                                        ))}
                                    </div>
                                ) : (
                                    <div className="admin-workspace-empty">
                                        <strong>No notifications yet</strong>
                                        <span>
                                            New citizen submissions will appear here.
                                        </span>
                                    </div>
                                )}
                            </section>
                        )}

                        {renderDetail()}
                    </div>
                </main>
            </div>
        </>
    );
}

export default AdminDashboard;
