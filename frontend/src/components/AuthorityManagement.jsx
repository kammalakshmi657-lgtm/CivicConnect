import { useCallback, useEffect, useState } from "react";
import { createAdminAuthority, getAdminAuthorities, updateAdminAuthority } from "../services/api";

const emptyForm = (departmentName = "") => ({
    authorityName: "",
    departmentName,
    designation: "",
    jurisdiction: "Kurnool Municipal Corporation limits",
    supportedCategories: [],
    officialContactEmail: "",
    officialContactPhone: "",
    officialSourceUrl: "",
    lastVerifiedDate: "",
    verificationStatus: "Pending Verification",
    active: false,
    jurisdictionBoundary: "",
    notes: ""
});

const dateValue = (value) => value ? new Date(value).toISOString().slice(0, 10) : "";

function AuthorityManagement({ onAuthoritiesChanged }) {
    const [authorities, setAuthorities] = useState([]);
    const [departments, setDepartments] = useState([]);
    const [jurisdiction, setJurisdiction] = useState("Kurnool Municipal Corporation limits");
    const [form, setForm] = useState(emptyForm());
    const [editingId, setEditingId] = useState("");
    const [loading, setLoading] = useState(true);
    const [saving, setSaving] = useState(false);
    const [message, setMessage] = useState("");
    const [error, setError] = useState("");

    const loadAuthorities = useCallback(async () => {
        try {
            const result = await getAdminAuthorities();
            const records = result.authorities || [];
            setAuthorities(records);
            onAuthoritiesChanged(records);
            setDepartments(result.departments || []);
            setJurisdiction(result.jurisdiction || "Kurnool Municipal Corporation limits");
            setError("");
        } catch (requestError) {
            setError(requestError.message || "Unable to load authority records");
        } finally {
            setLoading(false);
        }
    }, [onAuthoritiesChanged]);

    useEffect(() => {
        let active = true;
        getAdminAuthorities()
            .then((result) => {
                if (!active) return;
                const records = result.authorities || [];
                setAuthorities(records);
                onAuthoritiesChanged(records);
                setDepartments(result.departments || []);
                setJurisdiction(result.jurisdiction || "Kurnool Municipal Corporation limits");
                setError("");
            })
            .catch((requestError) => {
                if (active) setError(requestError.message || "Unable to load authority records");
            })
            .finally(() => {
                if (active) setLoading(false);
            });
        return () => { active = false; };
    }, [onAuthoritiesChanged]);

    const resetForm = () => {
        setForm(emptyForm(departments[0]?.name || ""));
        setEditingId("");
        setMessage("");
        setError("");
    };

    const refreshAuthorities = async () => {
        setLoading(true);
        await loadAuthorities();
    };

    const editAuthority = (authority) => {
        setEditingId(authority._id);
        setMessage("");
        setError("");
        setForm({
            ...emptyForm(authority.departmentName),
            ...authority,
            lastVerifiedDate: dateValue(authority.lastVerifiedDate),
            supportedCategories: authority.supportedCategories || [],
            jurisdictionBoundary: authority.jurisdictionBoundary ? JSON.stringify(authority.jurisdictionBoundary, null, 2) : ""
        });
        document.getElementById("authority-editor")?.scrollIntoView({ behavior: "smooth", block: "start" });
    };

    const changeField = (event) => {
        const { name, value, type, checked } = event.target;
        setForm((current) => ({ ...current, [name]: type === "checkbox" ? checked : value }));
    };

    const toggleCategory = (category) => {
        setForm((current) => ({
            ...current,
            supportedCategories: current.supportedCategories.includes(category)
                ? current.supportedCategories.filter((item) => item !== category)
                : [...current.supportedCategories, category]
        }));
    };

    const saveAuthority = async (event) => {
        event.preventDefault();
        setSaving(true);
        setError("");
        setMessage("");
        let jurisdictionBoundary;
        if (form.jurisdictionBoundary.trim()) {
            try {
                jurisdictionBoundary = JSON.parse(form.jurisdictionBoundary);
            } catch {
                setError("Boundary must be valid GeoJSON JSON. Use an officially sourced Polygon or MultiPolygon.");
                setSaving(false);
                return;
            }
        }
        const payload = {
            authorityName: form.authorityName,
            departmentName: form.departmentName,
            designation: form.designation,
            jurisdiction,
            supportedCategories: form.supportedCategories,
            officialContactEmail: form.officialContactEmail,
            officialContactPhone: form.officialContactPhone,
            officialSourceUrl: form.officialSourceUrl,
            lastVerifiedDate: form.lastVerifiedDate || null,
            verificationStatus: form.verificationStatus,
            active: form.active,
            jurisdictionBoundary: jurisdictionBoundary || null,
            notes: form.notes
        };
        try {
            if (editingId) await updateAdminAuthority(editingId, payload);
            else await createAdminAuthority(payload);
            const successMessage = editingId ? "Authority record updated." : "Authority record added.";
            resetForm();
            await loadAuthorities();
            setMessage(successMessage);
        } catch (saveError) {
            setError(saveError.message || "Unable to save authority record");
        } finally {
            setSaving(false);
        }
    };

    const toggleActive = async (authority) => {
        const active = !authority.active;
        if (active && authority.verificationStatus !== "Verified") return;
        if (!window.confirm(`${active ? "Activate" : "Deactivate"} ${authority.authorityName}?`)) return;
        try {
            await updateAdminAuthority(authority._id, { active });
            await loadAuthorities();
        } catch (toggleError) {
            setError(toggleError.message || "Unable to change authority status");
        }
    };

    return (
        <div className="authority-management">
            <section className="authority-intro admin-panel">
                <div>
                    <span className="admin-eyebrow">KURNOOL PILOT · INTERNAL ROUTING</span>
                    <h2>Government Authority Database</h2>
                    <p>Only enter an authority and contact when supported by an official source. This system records internal assignments; it does not send complaints to government offices.</p>
                    <strong className="authority-jurisdiction-label">Configured pilot scope: {jurisdiction}</strong>
                </div>
                <div className="authority-trust-note"><strong>Verification required</strong><span>Automatic suggestions require an active verified record, an official source, a verification date, and an administrator-configured jurisdiction boundary.</span></div>
            </section>

            {error && <div className="admin-alert" role="alert"><span>{error}</span><button onClick={() => setError("")}>×</button></div>}
            {message && <div className="authority-success" role="status">{message}</div>}

            <section className="admin-panel">
                <div className="admin-section-title"><div><h3>Configured pilot departments</h3><p>Proposed routing categories; these are not claims that separate verified offices exist.</p></div></div>
                <div className="authority-department-grid">
                    {departments.map((department) => <article key={department.name}>
                        <strong>{department.name}</strong>
                        <span>Categories: {department.categories.join(", ")}</span>
                        <small>{authorities.filter((item) => item.departmentName === department.name && item.active && item.verificationStatus === "Verified").length} active verified authority record(s)</small>
                        <button className="admin-text-action" type="button" onClick={() => { resetForm(); setForm((current) => ({ ...current, departmentName: department.name, supportedCategories: department.categories })); document.getElementById("authority-editor")?.scrollIntoView({ behavior: "smooth", block: "start" }); }}>Add authority for this department</button>
                    </article>)}
                </div>
            </section>

            <section className="admin-panel">
                <div className="admin-section-title"><div><h3>Authority records</h3><p>Officially sourced records for {jurisdiction} only.</p></div><button className="admin-text-action" onClick={refreshAuthorities} disabled={loading}>↻ Refresh</button></div>
                {loading ? <div className="admin-workspace-empty">Loading authority records…</div>
                    : authorities.length ? <div className="authority-record-grid">{authorities.map((authority) => <article className="authority-record" key={authority._id}>
                        <div className="authority-record-heading"><div><strong>{authority.authorityName}</strong><span>{authority.departmentName}{authority.designation ? ` · ${authority.designation}` : ""}</span></div><span className={`authority-status ${authority.active ? "active" : "inactive"}`}>{authority.active ? "Active" : "Inactive"}</span></div>
                        <dl>
                            <div><dt>Jurisdiction</dt><dd>{authority.jurisdiction}</dd></div>
                            <div><dt>Categories</dt><dd>{authority.supportedCategories?.join(", ") || "None configured"}</dd></div>
                            <div><dt>Verification</dt><dd>{authority.verificationStatus} · {authority.lastVerifiedDate ? new Date(authority.lastVerifiedDate).toLocaleDateString() : "No date"}</dd></div>
                            <div><dt>Contact</dt><dd>{authority.officialContactEmail || "No email"}{authority.officialContactPhone ? ` · ${authority.officialContactPhone}` : ""}</dd></div>
                        </dl>
                        {authority.officialSourceUrl && <a className="authority-source-link" href={authority.officialSourceUrl} target="_blank" rel="noreferrer">Open official source ↗</a>}
                        {authority.notes && <p className="admin-muted">{authority.notes}</p>}
                        <div className="authority-record-actions"><button className="admin-text-action" onClick={() => editAuthority(authority)}>Edit record</button><button className="admin-text-action" disabled={!authority.active && authority.verificationStatus !== "Verified"} onClick={() => toggleActive(authority)}>{authority.active ? "Deactivate" : "Activate"}</button></div>
                    </article>)}</div>
                        : <div className="admin-workspace-empty"><strong>No government authority records are configured</strong><span>Department templates are available above; no officer or contact details have been invented.</span></div>}
            </section>

            <section className="admin-panel" id="authority-editor">
                <div className="admin-section-title"><div><h3>{editingId ? "Edit authority record" : "Add authority record"}</h3><p>Use official source material. Keep records pending until source, verification date, and jurisdiction boundary have been checked.</p></div>{editingId && <button className="admin-text-action" onClick={resetForm}>Cancel edit</button>}</div>
                <form className="authority-form" onSubmit={saveAuthority}>
                    <label>Authority name<input name="authorityName" value={form.authorityName} onChange={changeField} maxLength="180" required placeholder="Enter the name exactly as shown in the official source" /></label>
                    <label>Department<select name="departmentName" value={form.departmentName} onChange={changeField} required><option value="">Select proposed department</option>{departments.map((item) => <option key={item.name} value={item.name}>{item.name}</option>)}</select></label>
                    <label>Designation<input name="designation" value={form.designation} onChange={changeField} maxLength="160" placeholder="Optional official designation" /></label>
                    <label>Jurisdiction<input value={jurisdiction} readOnly /></label>
                    <label>Official contact email <small>(optional)</small><input type="email" name="officialContactEmail" value={form.officialContactEmail} onChange={changeField} maxLength="254" /></label>
                    <label>Official contact phone <small>(optional)</small><input type="tel" name="officialContactPhone" value={form.officialContactPhone} onChange={changeField} maxLength="40" /></label>
                    <label className="authority-wide-field">Official source URL<input type="url" name="officialSourceUrl" value={form.officialSourceUrl} onChange={changeField} maxLength="2048" placeholder="https://…" /></label>
                    <label>Last verified date<input type="date" name="lastVerifiedDate" value={form.lastVerifiedDate} onChange={changeField} max={new Date().toISOString().slice(0, 10)} /></label>
                    <label>Verification status<select name="verificationStatus" value={form.verificationStatus} onChange={changeField}><option>Pending Verification</option><option>Verified</option></select></label>
                    <fieldset className="authority-wide-field"><legend>Supported complaint categories</legend><div className="authority-category-list">{(departments.find((item) => item.name === form.departmentName)?.categories || []).map((category) => <label key={category}><input type="checkbox" checked={form.supportedCategories.includes(category)} onChange={() => toggleCategory(category)} />{category}</label>)}</div></fieldset>
                    <label className="authority-wide-field">Jurisdiction boundary GeoJSON <small>(optional until officially configured; Polygon/MultiPolygon coordinates use [longitude, latitude])</small><textarea name="jurisdictionBoundary" value={form.jurisdictionBoundary} onChange={changeField} rows="5" placeholder='{"type":"Polygon","coordinates":[...]}' /></label>
                    <label className="authority-wide-field">Administrative notes<textarea name="notes" value={form.notes} onChange={changeField} maxLength="3000" rows="3" placeholder="Verification notes or source limitations" /></label>
                    <label className="authority-active-toggle"><input type="checkbox" name="active" checked={form.active} onChange={changeField} disabled={form.verificationStatus !== "Verified"} />Active for automatic suggestions (requires Verified)</label>
                    <div className="authority-form-actions authority-wide-field"><button disabled={saving}>{saving ? "Saving…" : editingId ? "Save authority changes" : "Add authority"}</button><span>Activating a record does not send complaints or contact this authority.</span></div>
                </form>
            </section>
        </div>
    );
}

export default AuthorityManagement;
