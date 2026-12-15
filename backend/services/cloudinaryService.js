const cloudinary = require("cloudinary").v2;

const configureCloudinary = () => {
    const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;
    if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
        const error = new Error("Image storage is not configured. Add the Cloudinary credentials to the backend environment.");
        error.code = "CLOUDINARY_NOT_CONFIGURED";
        throw error;
    }

    cloudinary.config({
        cloud_name: CLOUDINARY_CLOUD_NAME,
        api_key: CLOUDINARY_API_KEY,
        api_secret: CLOUDINARY_API_SECRET,
        secure: true
    });
    return cloudinary;
};

const validateComplaintImages = async (files = []) => {
    if (files.length > 3) {
        const error = new Error("A complaint can include a maximum of 3 images.");
        error.code = "IMAGE_LIMIT_EXCEEDED";
        throw error;
    }
    let fileTypeFromBuffer;
    try {
        ({ fileTypeFromBuffer } = await import("file-type"));
    } catch {
        const error = new Error("Image validation could not initialize. Contact the administrator.");
        error.code = "IMAGE_VALIDATION_UNAVAILABLE";
        throw error;
    }
    const allowed = new Map([
        ["image/jpeg", new Set(["jpg", "jpeg"])],
        ["image/png", new Set(["png"])]
    ]);

    for (const file of files) {
        if (!Buffer.isBuffer(file.buffer) || file.size > 5 * 1024 * 1024) {
            const error = new Error("Each image must be 5 MB or smaller.");
            error.code = "IMAGE_TOO_LARGE";
            throw error;
        }
        const detected = await fileTypeFromBuffer(file.buffer);
        const allowedExtensions = detected && allowed.get(detected.mime);
        const extension = file.originalname.split(".").pop().toLowerCase();
        if (!detected || !allowedExtensions?.has(extension) || file.mimetype !== detected.mime) {
            const error = new Error(`Unsupported or mismatched image format for ${file.originalname}. Upload JPG, JPEG, or PNG images.`);
            error.code = "INVALID_IMAGE_TYPE";
            throw error;
        }
    }
};

const uploadImageBuffer = (buffer, originalName) => {
    const cloudinaryClient = configureCloudinary();
    const publicId = `civicconnect/${Date.now()}-${Math.random().toString(36).slice(2, 10)}-${originalName
        .replace(/\.[^.]+$/, "")
        .replace(/[^a-zA-Z0-9_-]/g, "-")}`;

    return new Promise((resolve, reject) => {
        const stream = cloudinaryClient.uploader.upload_stream(
            {
                public_id: publicId,
                resource_type: "image",
                allowed_formats: ["jpg", "jpeg", "png"],
                transformation: [{ width: 2400, height: 2400, crop: "limit" }]
            },
            (error, result) => {
                if (error) return reject(error);
                resolve({
                    url: result.secure_url,
                    publicId: result.public_id,
                    format: result.format,
                    bytes: result.bytes
                });
            }
        );
        stream.end(buffer);
    });
};

const uploadComplaintImages = async (files = []) => {
    if (!files.length) return [];

    await validateComplaintImages(files);
    const uploaded = [];
    try {
        for (const file of files) {
            uploaded.push(await uploadImageBuffer(file.buffer, file.originalname));
        }
        return uploaded;
    } catch (error) {
        await deleteComplaintImages(uploaded).catch(() => {});
        throw error;
    }
};

const deleteComplaintImages = async (images = []) => {
    const entries = images.filter((image) => image?.publicId);
    if (!entries.length) return;

    const cloudinaryClient = configureCloudinary();
    await Promise.allSettled(entries.map((image) =>
        cloudinaryClient.uploader.destroy(image.publicId, { resource_type: "image", invalidate: true })
    ));
};

module.exports = { validateComplaintImages, uploadComplaintImages, deleteComplaintImages };
