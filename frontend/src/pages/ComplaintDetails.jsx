import { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import Navbar from "../components/Navbar";
import StatusBadge from "../components/StatusBadge";
import {
    deleteComplaint,
    getComplaintById,
    updateComplaint
} from "../services/api";

function ComplaintDetails() {
    const { id } = useParams();
    const navigate = useNavigate();

    const [complaint, setComplaint] = useState(null);
    const [editing, setEditing] = useState(false);
    const [message, setMessage] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [deleting, setDeleting] = useState(false);

    useEffect(() => {
        let active = true;
        getComplaintById(id)
            .then((data) => {
                if (active) {
                    setComplaint(data);
                    setMessage("");
                }
            })
            .catch((error) => {
                if (active) setMessage(error.message || "Unable to load complaint");
            })
            .finally(() => {
                if (active) setLoading(false);
            });

        return () => { active = false; };
    }, [id]);

    const handleChange = (e) => {
        setComplaint({
            ...complaint,
            [e.target.name]: e.target.value
        });
    };

    const handleUpdate = async () => {
        try {
            setSaving(true);
            setMessage("");

            const data = await updateComplaint(
                id,
                {
                    title: complaint.title,
                    description: complaint.description,
                    location: complaint.location
                }
            );

            setComplaint(
                data.complaint || complaint
            );

            setEditing(false);

            alert("Complaint updated successfully!");

        } catch (error) {
            setMessage(
                error.message ||
                "Unable to update complaint"
            );
        } finally {
            setSaving(false);
        }
    };

    const handleDelete = async () => {
        const confirmDelete = window.confirm(
            "Are you sure you want to delete this complaint?"
        );

        if (!confirmDelete) {
            return;
        }

        try {
            setDeleting(true);
            setMessage("");

            await deleteComplaint(id);

            navigate("/my-complaints");

        } catch (error) {
            setMessage(
                error.message ||
                "Unable to delete complaint"
            );

            setDeleting(false);
        }
    };

    if (loading) {
        return (
            <>
                <Navbar />

                <div className="page-container">

                    <div className="details-card">

                        <div className="details-loading">
                            <h3>
                                Loading complaint...
                            </h3>

                            <p>
                                Please wait while the complaint details are loaded.
                            </p>
                        </div>

                    </div>

                </div>
            </>
        );
    }

    if (!complaint) {
        return (
            <>
                <Navbar />

                <div className="page-container">

                    <div className="details-card">

                        <div className="details-error">

                            <h3>
                                Complaint not found
                            </h3>

                            <p>
                                {message ||
                                    "Unable to find this complaint."}
                            </p>

                            <button
                                onClick={() =>
                                    navigate("/my-complaints")
                                }
                            >
                                Back to My Complaints
                            </button>

                        </div>

                    </div>

                </div>
            </>
        );
    }

    return (
        <>
            <Navbar />

            <div className="page-container">

                {/* =========================
                    BACK BUTTON
                ========================= */}

                <button
                    className="back-button"
                    onClick={() =>
                        navigate("/my-complaints")
                    }
                >
                    ← Back to My Complaints
                </button>


                <div className="details-card">

                    {/* =========================
                        HEADER
                    ========================= */}

                    <div className="details-header">

                        <div>

                            <h2>
                                Complaint Details
                            </h2>

                            <p>
                                View and manage your complaint.
                            </p>

                        </div>

                        {!editing && (
                            <StatusBadge
                                status={complaint.status}
                            />
                        )}

                    </div>


                    {/* =========================
                        ERROR MESSAGE
                    ========================= */}

                    {message && (
                        <div className="form-error">
                            {message}
                        </div>
                    )}


                    {editing ? (

                        /* =========================
                           EDIT MODE
                        ========================= */

                        <div className="edit-form">

                            <label>
                                Complaint Title
                            </label>

                            <input
                                name="title"
                                value={complaint.title}
                                onChange={handleChange}
                            />


                            <label>
                                Description
                            </label>

                            <textarea
                                name="description"
                                value={complaint.description}
                                onChange={handleChange}
                            />


                            <label>
                                Location
                            </label>

                            <input
                                name="location"
                                value={complaint.location}
                                onChange={handleChange}
                            />


                            <div className="details-actions">

                                <button
                                    onClick={handleUpdate}
                                    disabled={saving}
                                >
                                    {saving
                                        ? "Saving..."
                                        : "Save Changes"}
                                </button>

                                <button
                                    className="secondary-button"
                                    onClick={() =>
                                        setEditing(false)
                                    }
                                    disabled={saving}
                                >
                                    Cancel
                                </button>

                            </div>

                        </div>

                    ) : (

                        /* =========================
                           VIEW MODE
                        ========================= */

                        <div className="complaint-information">

                            <div className="detail-item">

                                <span>
                                    Complaint Title
                                </span>

                                <strong>
                                    {complaint.title}
                                </strong>

                            </div>


                            <div className="detail-item">

                                <span>
                                    AI-predicted category
                                </span>

                                <strong>
                                    {complaint.predictedCategory || complaint.category}
                                </strong>

                            </div>


                            <div className="detail-item">

                                <span>
                                    Routed department
                                </span>

                                <strong>
                                    {complaint.department || (complaint.manualReviewRequired ? "Awaiting manual review" : "Awaiting assignment")}
                                </strong>

                            </div>


                            <div className="detail-item">

                                <span>
                                    Predicted priority
                                </span>

                                <strong className={complaint.priority ? `priority-text priority-${complaint.priority.toLowerCase()}` : "priority-text"}>
                                    {complaint.priority || "Awaiting manual review"}
                                </strong>

                            </div>


                            {complaint.manualReviewRequired && (
                                <div className="manual-review-notice">
                                    <strong>Manual review required</strong>
                                    <span>{complaint.manualReviewReason || "AI could not confidently classify this complaint."}</span>
                                    {complaint.classificationExplanation && <span>{complaint.classificationExplanation}</span>}
                                </div>
                            )}


                            <div className="detail-item">

                                <span>
                                    Location
                                </span>

                                <strong>
                                    📍 {complaint.location}
                                </strong>

                            </div>


                            <div className="detail-item description-item">

                                <span>
                                    Status history
                                </span>

                                <ul className="status-history-list">
                                    {(complaint.statusHistory || []).map((entry, index) => (
                                        <li key={`${entry.status}-${entry.updatedAt}-${index}`}>
                                            <strong>{entry.newStatus || entry.status}</strong>
                                            {entry.previousStatus && <span>{entry.previousStatus} → {entry.newStatus || entry.status}</span>}
                                            <span>{new Date(entry.updatedAt).toLocaleString()}</span>
                                            {entry.remarks && <span>{entry.remarks}</span>}
                                        </li>
                                    ))}
                                </ul>

                            </div>


                            {complaint.images?.length > 0 && (
                                <div className="detail-item description-item">
                                    <span>Evidence images</span>
                                    <div className="complaint-image-gallery">
                                        {complaint.images.map((image, index) => (
                                            <a href={image.url} target="_blank" rel="noreferrer" key={image.publicId || image.url}>
                                                <img src={image.url} alt={`Complaint evidence ${index + 1}`} loading="lazy" />
                                            </a>
                                        ))}
                                    </div>
                                </div>
                            )}


                            <div className="detail-item description-item">

                                <span>
                                    Description
                                </span>

                                <p>
                                    {complaint.description}
                                </p>

                            </div>


                            <div className="detail-item">

                                <span>
                                    Current Status
                                </span>

                                <StatusBadge
                                    status={complaint.status}
                                />

                            </div>


                            {/* ACTION BUTTONS */}

                            <div className="details-actions">

                                <button
                                    onClick={() =>
                                        setEditing(true)
                                    }
                                >
                                    Edit Complaint
                                </button>

                                <button
                                    className="danger-button"
                                    onClick={handleDelete}
                                    disabled={deleting}
                                >
                                    {deleting
                                        ? "Deleting..."
                                        : "Delete Complaint"}
                                </button>

                            </div>

                        </div>

                    )}

                </div>

            </div>
        </>
    );
}

export default ComplaintDetails;