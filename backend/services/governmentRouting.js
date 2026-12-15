const GovernmentAuthority = require("../models/GovernmentAuthority");

const PILOT_JURISDICTION = "Kurnool Municipal Corporation limits";
const DEPARTMENT_CATALOG = [
    { name: "Roads & Engineering", categories: ["Roads"] },
    { name: "Sanitation and Solid Waste Management", categories: ["Garbage"] },
    { name: "Drainage & Sewerage", categories: ["Drainage"] },
    { name: "Water Supply", categories: ["Water Supply"] },
    { name: "Street Lighting / Electrical", categories: ["Street Light"] },
    { name: "Public Health", categories: ["Public Health"] }
];

const categoryDepartment = new Map(DEPARTMENT_CATALOG.flatMap((department) =>
    department.categories.map((category) => [category, department.name])
));

const pointInRing = (longitude, latitude, ring) => {
    let inside = false;
    for (let i = 0, j = ring.length - 1; i < ring.length; j = i, i += 1) {
        const [xi, yi] = ring[i];
        const [xj, yj] = ring[j];
        const crosses = ((yi > latitude) !== (yj > latitude))
            && (longitude < ((xj - xi) * (latitude - yi)) / ((yj - yi) || Number.EPSILON) + xi);
        if (crosses) inside = !inside;
    }
    return inside;
};

const pointInPolygon = (longitude, latitude, polygon) => {
    if (!Array.isArray(polygon) || !polygon.length || !pointInRing(longitude, latitude, polygon[0])) return false;
    return !polygon.slice(1).some((hole) => pointInRing(longitude, latitude, hole));
};

const isPointInsideBoundary = (coordinates, boundary) => {
    if (!coordinates || !boundary?.type || !Array.isArray(boundary.coordinates)) return false;
    const { latitude, longitude } = coordinates;
    if (boundary.type === "Polygon") return pointInPolygon(longitude, latitude, boundary.coordinates);
    if (boundary.type === "MultiPolygon") {
        return boundary.coordinates.some((polygon) => pointInPolygon(longitude, latitude, polygon));
    }
    return false;
};

const suggestGovernmentRouting = async ({ category, department, coordinates, aiManualReviewRequired = false }) => {
    const suggestedDepartment = department || categoryDepartment.get(category) || null;
    if (aiManualReviewRequired) {
        return {
            suggestedDepartment,
            suggestedAuthority: null,
            routingStatus: "Manual Review Required",
            routingReason: "Gemini marked this classification for manual review; authority routing is withheld until an administrator reviews it."
        };
    }
    if (!suggestedDepartment || !coordinates) {
        return {
            suggestedDepartment,
            suggestedAuthority: null,
            routingStatus: "Manual Review Required",
            routingReason: !coordinates
                ? "GPS coordinates are required to verify the Kurnool Municipal Corporation boundary."
                : "No supported AI category is available for government routing."
        };
    }

    try {
        const categoryConfiguredForDepartment = DEPARTMENT_CATALOG
            .find((item) => item.name === suggestedDepartment)?.categories.includes(category);
        if (!categoryConfiguredForDepartment) {
            return {
                suggestedDepartment,
                suggestedAuthority: null,
                routingStatus: "Manual Review Required",
                routingReason: "The AI category is not configured for this pilot department. Administrator review is required."
            };
        }

        const baseCriteria = {
            departmentName: suggestedDepartment,
            jurisdiction: PILOT_JURISDICTION,
            supportedCategories: category
        };
        const candidates = await GovernmentAuthority.find({
            ...baseCriteria,
            active: true,
            verificationStatus: "Verified",
            officialSourceUrl: { $type: "string", $ne: "" },
            lastVerifiedDate: { $type: "date" },
            "jurisdictionBoundary.type": { $in: ["Polygon", "MultiPolygon"] }
        }).select("_id authorityName departmentName jurisdictionBoundary").maxTimeMS(3000).lean();

        const matches = candidates.filter((authority) =>
            isPointInsideBoundary(coordinates, authority.jurisdictionBoundary)
        );
        if (matches.length === 1) {
            return {
                suggestedDepartment,
                suggestedAuthority: matches[0]._id,
                routingStatus: "Pending Verification",
                routingReason: "A verified authority boundary matched the GPS point; an administrator must confirm the routing."
            };
        }
        const unverifiedRecords = await GovernmentAuthority.countDocuments({
            ...baseCriteria,
            $or: [
                { active: false },
                { verificationStatus: { $ne: "Verified" } },
                { officialSourceUrl: { $exists: false } },
                { lastVerifiedDate: { $exists: false } },
                { "jurisdictionBoundary.type": { $nin: ["Polygon", "MultiPolygon"] } }
            ]
        }).maxTimeMS(3000);
        return {
            suggestedDepartment,
            suggestedAuthority: null,
            routingStatus: "Manual Review Required",
            routingReason: matches.length > 1
                ? "More than one verified authority boundary matched this GPS point. Administrator review is required."
                : unverifiedRecords
                    ? "A proposed authority exists for this department, but its source, activation, or jurisdiction boundary is not fully verified. Administrator review is required."
                    : "No active, verified authority with a configured boundary matched this GPS point."
        };
    } catch (error) {
        console.error("Government authority routing lookup failed:", error.message);
        return {
            suggestedDepartment,
            suggestedAuthority: null,
            routingStatus: "Manual Review Required",
            routingReason: "Authority verification data is unavailable. Administrator review is required."
        };
    }
};

module.exports = {
    PILOT_JURISDICTION,
    DEPARTMENT_CATALOG,
    categoryDepartment,
    isPointInsideBoundary,
    suggestGovernmentRouting
};
