import { useEffect, useMemo, useRef, useState } from "react";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { MapContainer, TileLayer, useMap } from "react-leaflet";
import { getAdminMapComplaints } from "../services/api";

const DEPARTMENTS = ["Roads & Engineering", "Sanitation and Solid Waste Management", "Drainage & Sewerage", "Water Supply", "Street Lighting / Electrical", "Public Health"];
const STATUSES = ["Pending", "Assigned", "In Progress", "Resolved", "Rejected"];
const PRIORITIES = ["Low", "Medium", "High", "Critical"];
const PAGE_SIZE = 200;
const DEFAULT_VIEW = [20, 0];
const CLUSTER_CELL_SIZE = 64;

const getPriority = (complaint) => complaint.adminAdjustedPriority || complaint.priority || "Unknown";
const getDepartment = (complaint) => {
    const department = complaint.department;
    if (department === "Drainage" || department === "Drainage and Sewerage") return "Drainage & Sewerage";
    if (department === "Sanitation") return "Sanitation and Solid Waste Management";
    if (department === "Electrical") return "Street Lighting / Electrical";
    return department || "Unassigned";
};
const hasValidCoordinates = (complaint) => {
    const rawLatitude = complaint.latitude;
    const rawLongitude = complaint.longitude;
    if (rawLatitude === undefined || rawLatitude === null || rawLatitude === ""
        || rawLongitude === undefined || rawLongitude === null || rawLongitude === "") return false;
    const latitude = Number(rawLatitude);
    const longitude = Number(rawLongitude);
    return Number.isFinite(latitude) && Number.isFinite(longitude)
        && latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
};
const safePriorityClass = (priority) => PRIORITIES.includes(priority) ? priority.toLowerCase() : "unknown";

function ClusteredComplaintMarkers({ complaints, filterKey, onOpenComplaint, onClusterFallback }) {
    const map = useMap();
    const layerGroupRef = useRef(null);
    const markersByIdRef = useRef(new Map());
    const renderLayersRef = useRef(() => {});

    useEffect(() => {
        const markersById = markersByIdRef.current;
        const layers = L.layerGroup().addTo(map);
        layerGroupRef.current = layers;
        console.info("[CivicConnect map] Initialized map layer", { mapCreated: true });
        const handleZoomEnd = () => renderLayersRef.current();
        map.on("zoomend", handleZoomEnd);
        onClusterFallback("");

        return () => {
            map.off("zoomend", handleZoomEnd);
            layers.clearLayers();
            if (map.hasLayer(layers)) map.removeLayer(layers);
            markersById.clear();
            layerGroupRef.current = null;
        };
    }, [map, onClusterFallback]);

    useEffect(() => {
        const layerGroup = layerGroupRef.current;
        if (!layerGroup) return;
        const incomingIds = new Set(complaints.map((complaint) => String(complaint._id)));
        markersByIdRef.current.forEach((marker, id) => {
            if (!incomingIds.has(id)) markersByIdRef.current.delete(id);
        });

        complaints.forEach((complaint) => {
            const id = String(complaint._id);
            if (markersByIdRef.current.has(id) || !hasValidCoordinates(complaint)) return;
            const latitude = Number(complaint.latitude);
            const longitude = Number(complaint.longitude);
            const priority = getPriority(complaint);
            const marker = L.marker([latitude, longitude], {
                icon: L.divIcon({
                    className: "complaint-marker-shell",
                    html: `<span class="complaint-marker-dot priority-${safePriorityClass(priority)}" aria-label="${safePriorityClass(priority)} priority"></span>`,
                    iconSize: [24, 30],
                    iconAnchor: [12, 27],
                    popupAnchor: [0, -26]
                }),
                title: complaint.title || "Civic complaint"
            });
            marker.options.complaintData = complaint;

            const popup = L.DomUtil.create("div", "complaint-map-popup");
            const heading = L.DomUtil.create("h3", "", popup);
            heading.textContent = complaint.title || "Untitled complaint";
            [["Priority", priority], ["Department", getDepartment(complaint)], ["Status", complaint.status || "Pending"], ["Coordinates", `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`]].forEach(([label, value]) => {
                const row = L.DomUtil.create("p", "", popup);
                const strong = L.DomUtil.create("strong", "", row);
                strong.textContent = `${label}: `;
                row.appendChild(document.createTextNode(value));
            });
            const link = L.DomUtil.create("button", "complaint-map-open-button", popup);
            link.type = "button";
            link.textContent = "Open full complaint details";
            L.DomEvent.on(link, "click", (event) => {
                L.DomEvent.stopPropagation(event);
                onOpenComplaint(complaint._id);
            });
            marker.bindPopup(popup, { maxWidth: 300 });
            markersByIdRef.current.set(id, marker);
        });

        const markers = [...markersByIdRef.current.values()];
        const renderLayers = () => {
            const activeLayerGroup = layerGroupRef.current;
            if (!activeLayerGroup) return;
            try {
                const zoom = map.getZoom();
                const buckets = new Map();
                let clusterCount = 0;

                markers.forEach((marker) => {
                    const point = map.project(marker.getLatLng(), zoom);
                    const cellX = Math.floor(point.x / CLUSTER_CELL_SIZE);
                    const cellY = Math.floor(point.y / CLUSTER_CELL_SIZE);
                    const key = `${cellX}:${cellY}`;
                    if (!buckets.has(key)) buckets.set(key, []);
                    buckets.get(key).push(marker);
                });

                activeLayerGroup.clearLayers();
                buckets.forEach((bucket) => {
                    if (bucket.length === 1) {
                        activeLayerGroup.addLayer(bucket[0]);
                        return;
                    }
                    clusterCount += 1;

                    const bounds = L.featureGroup(bucket).getBounds();
                    const center = bounds.getCenter();
                    const cluster = L.marker(center, {
                        icon: L.divIcon({
                            html: `<span>${bucket.length}</span>`,
                            className: "complaint-marker-cluster",
                            iconSize: L.point(42, 42),
                            iconAnchor: [21, 21]
                        }),
                        title: `${bucket.length} nearby complaints`
                    });
                    const popup = L.DomUtil.create("div", "complaint-map-popup");
                    const heading = L.DomUtil.create("h3", "", popup);
                    heading.textContent = `${bucket.length} nearby complaints`;
                    bucket.forEach((marker) => {
                        const complaint = marker.options.complaintData;
                        if (!complaint) return;
                        const row = L.DomUtil.create("div", "complaint-cluster-popup-row", popup);
                        const title = L.DomUtil.create("strong", "", row);
                        title.textContent = complaint.title || "Untitled complaint";
                        const summary = L.DomUtil.create("small", "", row);
                        summary.textContent = `${getPriority(complaint)} · ${complaint.status || "Pending"} · ${getDepartment(complaint)}`;
                        const openButton = L.DomUtil.create("button", "complaint-map-open-button", row);
                        openButton.type = "button";
                        openButton.textContent = "Open complaint details";
                        L.DomEvent.on(openButton, "click", (event) => {
                            L.DomEvent.stopPropagation(event);
                            onOpenComplaint(complaint._id);
                        });
                    });
                    cluster.bindPopup(popup, { maxWidth: 320, maxHeight: 360 });
                    activeLayerGroup.addLayer(cluster);
                });
                return clusterCount;
            } catch (clusterError) {
                console.error("[CivicConnect map] Grid clustering failed; showing individual markers", clusterError);
                activeLayerGroup.clearLayers();
                markers.forEach((marker) => activeLayerGroup.addLayer(marker));
                onClusterFallback("Clustering failed. Complaint markers are shown individually instead.");
                return 0;
            }
        };

        renderLayersRef.current = renderLayers;
        const clusterCount = renderLayers();
        console.info("[CivicConnect map] Complaint layers updated", {
            reports: markers.length,
            clusters: clusterCount,
            zoom: map.getZoom(),
            filterKey
        });

        if (markers.length) {
            const bounds = L.featureGroup(markers).getBounds();
            if (bounds.isValid()) map.fitBounds(bounds.pad(0.12), { maxZoom: 13 });
        }
    }, [complaints, filterKey, map, onClusterFallback, onOpenComplaint]);

    return null;
}

function AdminComplaintMap({ onOpenComplaint }) {
    const [complaints, setComplaints] = useState([]);
    const [pagination, setPagination] = useState({ page: 1, pages: 1, total: 0, hasMore: false });
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [clusterWarning, setClusterWarning] = useState("");
    const [department, setDepartment] = useState("All");
    const [status, setStatus] = useState("All");
    const [priority, setPriority] = useState("All");
    const [reloadVersion, setReloadVersion] = useState(0);
    const requestKeyRef = useRef("");
    const filterKey = `${department}|${status}|${priority}`;

    useEffect(() => {
        let active = true;
        const controller = new AbortController();
        const currentRequestKey = `${department}|${status}|${priority}|${pagination.page}|${reloadVersion}`;
        requestKeyRef.current = currentRequestKey;
        const fetchMapPage = async () => {
            console.info("[CivicConnect map] Loading complaint page", {
                page: pagination.page,
                limit: PAGE_SIZE,
                department,
                status,
                priority
            });
            try {
                const result = await getAdminMapComplaints({
                    page: pagination.page,
                    limit: PAGE_SIZE,
                    department,
                    status,
                    priority,
                    signal: controller.signal
                });
                if (!active) return;
                if (!Array.isArray(result.complaints) || !result.pagination) {
                    throw new Error("Map API response is missing complaint or pagination data.");
                }
                setComplaints((current) => pagination.page === 1
                    ? (result.complaints || [])
                    : [...current, ...(result.complaints || [])]);
                setPagination(result.pagination || { page: pagination.page, pages: 1, total: 0, hasMore: false });
                setError("");
            } catch (requestError) {
                if (active && requestError.name !== "AbortError") {
                    console.error("[CivicConnect map] Complaint page request failed", requestError);
                    setError(requestError.message || "Unable to load complaint locations");
                }
            } finally {
                if (active && requestKeyRef.current === currentRequestKey) {
                    setLoading(false);
                    console.info("[CivicConnect map] Complaint page request finished", { page: pagination.page });
                }
            }
        };
        fetchMapPage();
        return () => {
            active = false;
            controller.abort();
        };
    }, [department, pagination.page, priority, reloadVersion, status]);

    const visibleComplaints = useMemo(() => complaints.filter(hasValidCoordinates), [complaints]);

    const updateFilter = (setter) => (event) => {
        setLoading(true);
        setError("");
        setComplaints([]);
        setPagination((current) => ({ ...current, page: 1 }));
        setter(event.target.value);
    };

    const loadMore = () => {
        setLoading(true);
        setPagination((current) => ({ ...current, page: current.page + 1 }));
    };

    return (
        <section className="admin-map-page">
            <div className="admin-map-toolbar">
                <div>
                    <span className="admin-eyebrow">GEOGRAPHIC OPERATIONS</span>
                    <h2>Complaint locations</h2>
                    <p>Map markers use complaint GPS coordinates only. Nearby reports are clustered for easier review.</p>
                </div>
                <div className="admin-map-counts">
                    <strong>{loading && !complaints.length ? "…" : pagination.total}</strong>
                    <span>mapped reports</span>
                    <small>{loading ? `Loading page ${pagination.page} of ${pagination.pages || "…"}` : `${complaints.length} loaded of ${pagination.total} · only valid GPS coordinates`}</small>
                </div>
                <button className="admin-map-refresh" type="button" disabled={loading} onClick={() => {
                    setLoading(true);
                    setComplaints([]);
                    setPagination((current) => ({ ...current, page: 1 }));
                    setReloadVersion((version) => version + 1);
                }}>↻ Refresh map</button>
            </div>

            <div className="admin-map-filters">
                <label>Department<select value={department} onChange={updateFilter(setDepartment)}><option value="All">All departments</option>{DEPARTMENTS.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Status<select value={status} onChange={updateFilter(setStatus)}><option value="All">All statuses</option>{STATUSES.map((item) => <option key={item}>{item}</option>)}</select></label>
                <label>Priority<select value={priority} onChange={updateFilter(setPriority)}><option value="All">All priorities</option>{PRIORITIES.map((item) => <option key={item}>{item}</option>)}</select></label>
                <div className="admin-map-legend" aria-label="Priority marker legend">
                    {PRIORITIES.map((item) => <span key={item}><i className={`priority-${item.toLowerCase()}`} />{item}</span>)}
                </div>
            </div>

            {error && <div className="admin-alert" role="alert">{error}</div>}
            {loading && (pagination.page === 1 || !complaints.length) ? <div className="admin-map-empty">Loading complaint locations…</div>
                : !visibleComplaints.length ? <div className="admin-map-empty"><strong>{error ? "Complaint locations could not be loaded" : "No GPS complaints match these filters"}</strong><span>{error || "Complaints without valid coordinates are excluded from the map."}</span></div>
                    : <div className="admin-leaflet-map-wrap">
                        <MapContainer className="admin-leaflet-map" center={DEFAULT_VIEW} zoom={2} scrollWheelZoom>
                            <TileLayer
                                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'
                                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
                            />
                            <ClusteredComplaintMarkers complaints={visibleComplaints} filterKey={filterKey} onOpenComplaint={onOpenComplaint} onClusterFallback={setClusterWarning} />
                        </MapContainer>
                    </div>}
            {pagination.hasMore && <button className="admin-map-load-more" type="button" disabled={loading} onClick={loadMore}>{loading ? "Loading…" : `Load next ${PAGE_SIZE} mapped complaints`}</button>}
            {clusterWarning && <div className="admin-map-fallback-notice" role="status">{clusterWarning}</div>}
            <p className="admin-map-footnote">OpenStreetMap map data and tiles are subject to OpenStreetMap’s usage policy. Marker colors show the current priority, including any admin override.</p>
        </section>
    );
}

export default AdminComplaintMap;
