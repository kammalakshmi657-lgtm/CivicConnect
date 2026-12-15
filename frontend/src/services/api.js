const API_BASE_URL = "http://localhost:5000/api";

const adminRequest = async (path, options = {}) => {
    const token = localStorage.getItem("token");
    const { signal: callerSignal, timeoutMs = 12000, ...fetchOptions } = options;
    const controller = new AbortController();
    const abortFromCaller = () => controller.abort(callerSignal?.reason);
    if (callerSignal?.aborted) abortFromCaller();
    else callerSignal?.addEventListener("abort", abortFromCaller, { once: true });
    const timeout = setTimeout(() => controller.abort(new DOMException("Admin API request timed out", "TimeoutError")), timeoutMs);
    const startedAt = performance.now();

    try {
        const response = await fetch(`${API_BASE_URL}/admin${path}`, {
            ...fetchOptions,
            cache: "no-store",
            signal: controller.signal,
            headers: {
                "Content-Type": "application/json",
                "Cache-Control": "no-cache",
                Authorization: `Bearer ${token}`,
                ...fetchOptions.headers
            }
        });
        const responseText = await response.text();
        if (response.status === 304) {
            throw new Error("Admin API returned a cached 304 response without data. Retry the request.");
        }
        let data = {};
        if (responseText) {
            try {
                data = JSON.parse(responseText);
            } catch {
                throw new Error(`Admin API returned invalid JSON (HTTP ${response.status})`);
            }
        }
        if (!response.ok) throw new Error(data.message || `Admin request failed (HTTP ${response.status})`);
        console.info(`[CivicConnect API] GET ${path} completed`, {
            status: response.status,
            elapsedMs: Math.round(performance.now() - startedAt)
        });
        return data;
    } catch (error) {
        if (!callerSignal?.aborted) {
            console.error(`[CivicConnect API] GET ${path} failed`, {
                elapsedMs: Math.round(performance.now() - startedAt),
                error: error.name === "AbortError" || error.name === "TimeoutError"
                    ? "Request timed out"
                    : error.message
            });
        }
        if (controller.signal.aborted && !callerSignal?.aborted) {
            throw new Error(`Admin API request timed out after ${Math.round(timeoutMs / 1000)} seconds. Check the backend connection and retry.`, { cause: error });
        }
        throw error;
    } finally {
        clearTimeout(timeout);
        callerSignal?.removeEventListener("abort", abortFromCaller);
    }
};

export const getAdminDashboard = () => adminRequest("/dashboard");

export const getAdminComplaints = (filters = {}) => {
    const params = new URLSearchParams();
    Object.entries(filters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") params.set(key, value);
    });
    return adminRequest(`/complaints?${params.toString()}`);
};

export const getAdminMapComplaints = (filters = {}) => {
    const { signal, ...queryFilters } = filters;
    const params = new URLSearchParams();
    Object.entries(queryFilters).forEach(([key, value]) => {
        if (value !== undefined && value !== null && value !== "") params.set(key, value);
    });
    return adminRequest(`/map-complaints?${params.toString()}`, { signal });
};

export const getAdminComplaint = (id) => adminRequest(`/complaints/${id}`);

export const getAdminAuthorities = () => adminRequest("/authorities");

export const getAdminAuthorityDepartments = () => adminRequest("/authority-departments");

export const createAdminAuthority = (authority) => adminRequest("/authorities", {
    method: "POST",
    body: JSON.stringify(authority)
});

export const updateAdminAuthority = (id, authority) => adminRequest(`/authorities/${id}`, {
    method: "PUT",
    body: JSON.stringify(authority)
});

export const assignAdminComplaintAuthority = (id, routing) => adminRequest(`/complaints/${id}/authority`, {
    method: "PATCH",
    body: JSON.stringify(routing)
});

export const assignAdminComplaint = (id, assignment) => adminRequest(`/complaints/${id}/assignment`, {
    method: "PATCH",
    body: JSON.stringify(assignment)
});

export const updateAdminComplaintStatus = (id, status, remarks) => adminRequest(`/complaints/${id}/status`, {
    method: "PATCH",
    body: JSON.stringify({ status, remarks })
});

export const updateAdminClassification = (id, overrides) => adminRequest(`/complaints/${id}/classification`, {
    method: "PATCH",
    body: JSON.stringify(overrides)
});

export const getAdminAnalytics = () => adminRequest("/analytics");

export const getAdminNotifications = () => adminRequest("/notifications");

export const markAdminNotificationRead = (id) => adminRequest(`/notifications/${id}/read`, {
    method: "PATCH",
    body: JSON.stringify({})
});

export const markAllAdminNotificationsRead = () => adminRequest("/notifications/read-all", {
    method: "PATCH",
    body: JSON.stringify({})
});

export const getMyNotifications = async () => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_BASE_URL}/notifications`, { headers: { Authorization: `Bearer ${token}` } });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to load notifications");
    return data;
};

export const markMyNotificationRead = async (id) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_BASE_URL}/notifications/${id}/read`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to update notification");
    return data;
};

export const markAllMyNotificationsRead = async () => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_BASE_URL}/notifications/read-all`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` },
        body: JSON.stringify({})
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to update notifications");
    return data;
};

export const registerUser = async (userData) => {
    const response = await fetch(`${API_BASE_URL}/users/register`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(userData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Registration failed");
    }

    return data;
};

export const loginUser = async (credentials) => {
    const response = await fetch(`${API_BASE_URL}/users/login`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify(credentials)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Login failed");
    }

    return data;
};

export const forgotPassword = async (email) => {
    const response = await fetch(`${API_BASE_URL}/users/forgot-password`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json"
        },
        body: JSON.stringify({ email })
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Request failed");
    }

    return data;
};

export const resetPassword = async (token, password) => {
    const response = await fetch(
        `${API_BASE_URL}/users/reset-password/${token}`,
        {
            method: "POST",
            headers: {
                "Content-Type": "application/json"
            },
            body: JSON.stringify({ password })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Password reset failed");
    }

    return data;
};

export const getComplaints = async () => {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_BASE_URL}/complaints`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to fetch complaints");
    }

    return data;
};

export const getComplaintById = async (id) => {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_BASE_URL}/complaints/${id}`, {
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to fetch complaint");
    }

    return data;
};

export const createComplaint = async (complaintData) => {
    const token = localStorage.getItem("token");
    const formData = new FormData();
    formData.append("title", complaintData.title);
    formData.append("description", complaintData.description);
    formData.append("location", complaintData.location);
    if (complaintData.coordinates) {
        formData.append("coordinates", JSON.stringify(complaintData.coordinates));
    }
    if (complaintData.classificationToken) {
        formData.append("classificationToken", complaintData.classificationToken);
    }
    if (complaintData.duplicateCheckToken) {
        formData.append("duplicateCheckToken", complaintData.duplicateCheckToken);
    }
    if (complaintData.allowSeparateComplaint) {
        formData.append("allowSeparateComplaint", "true");
    }
    if (complaintData.manualReviewRequested) {
        formData.append("manualReviewRequested", "true");
    }
    (complaintData.images || []).forEach((image) => formData.append("images", image));

    const response = await fetch(`${API_BASE_URL}/complaints`, {
        method: "POST",
        headers: {
            Authorization: `Bearer ${token}`
        },
        body: formData
    });

    const data = await response.json();

    if (!response.ok) {
        const error = new Error(data.message || "Unable to create complaint");
        error.code = data.code;
        error.manualReviewAvailable = data.manualReviewAvailable === true;
        error.matches = data.matches || [];
        error.screeningToken = data.screeningToken;
        throw error;
    }

    return data;
};

export const checkDuplicateComplaints = async (complaintData) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_BASE_URL}/complaints/duplicates/check`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            title: complaintData.title,
            description: complaintData.description,
            location: complaintData.location,
            coordinates: complaintData.coordinates,
            classificationToken: complaintData.classificationToken
        })
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || "Unable to check for duplicate complaints");
    return data;
};

export const classifyComplaint = async (complaintData) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_BASE_URL}/complaints/classify`, {
        method: "POST",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({
            title: complaintData.title,
            description: complaintData.description
        })
    });

    const data = await response.json();
    if (!response.ok) {
        const error = new Error(data.message || "Unable to classify complaint");
        error.code = data.code;
        error.manualReviewAvailable = data.manualReviewAvailable === true;
        throw error;
    }
    return data;
};

export const updateComplaint = async (id, complaintData) => {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_BASE_URL}/complaints/${id}`, {
        method: "PUT",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify(complaintData)
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to update complaint");
    }

    return data;
};

export const deleteComplaint = async (id) => {
    const token = localStorage.getItem("token");

    const response = await fetch(`${API_BASE_URL}/complaints/${id}`, {
        method: "DELETE",
        headers: {
            Authorization: `Bearer ${token}`
        }
    });

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to delete complaint");
    }

    return data;
};

export const updateComplaintStatus = async (id, status) => {
    const token = localStorage.getItem("token");

    const response = await fetch(
        `${API_BASE_URL}/complaints/${id}/status`,
        {
            method: "PATCH",
            headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ status })
        }
    );

    const data = await response.json();

    if (!response.ok) {
        throw new Error(data.message || "Unable to update status");
    }

    return data;
};

export const assignComplaintDepartment = async (id, department) => {
    const token = localStorage.getItem("token");
    const response = await fetch(`${API_BASE_URL}/complaints/${id}/department`, {
        method: "PATCH",
        headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`
        },
        body: JSON.stringify({ department })
    });

    const data = await response.json();
    if (!response.ok) {
        throw new Error(data.message || "Unable to reassign department");
    }
    return data;
};