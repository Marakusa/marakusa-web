const { GalleryImage, GALLERY_TITLE_MAX_LENGTH, GALLERY_DESCRIPTION_MAX_LENGTH } = require('../models/galleryModels');
const mongoose = require('mongoose');
const multer = require('multer');
const path = require('node:path');
const fs = require('node:fs/promises');
const { randomUUID } = require('node:crypto');
const { getDisplayDimensions } = require('../utils/imageDimensions');

const galleryDirectory = path.resolve(process.env.GALLERY_UPLOAD_DIR || path.join(__dirname, '../uploads/gallery'));
const galleryUrlPrefix = '/api/gallery/images/';
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1, fields: 5 } });

// file-type reports PNGs containing an animation chunk as APNG; store them as plain .png
const allowedTypes = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/apng': 'png', 'image/webp': 'webp', 'image/gif': 'gif' };
const storedFilenamePattern = /^[0-9a-f-]{36}\.(jpg|png|webp|gif)$/;

// Returns { value } with the trimmed string (or undefined when not given), or { error }
const parseTextField = (value, name, maxLength) => {
    if (value === undefined || value === null) return { value: undefined };
    if (typeof value !== 'string') return { error: `${name} must be a string` };
    const trimmed = value.trim();
    if (trimmed.length > maxLength) return { error: `${name} must be at most ${maxLength} characters` };
    return { value: trimmed };
};

// Accepts a JSON boolean or the strings 'true'/'false' (multipart form fields are always strings)
const parseBooleanField = (value, name) => {
    if (value === undefined || value === null) return { value: undefined };
    if (value === true || value === 'true') return { value: true };
    if (value === false || value === 'false') return { value: false };
    return { error: `${name} must be true or false` };
};

const parseFields = (body) => {
    const title = parseTextField(body?.title, 'title', GALLERY_TITLE_MAX_LENGTH);
    if (title.error) return { error: title.error };
    const description = parseTextField(body?.description, 'description', GALLERY_DESCRIPTION_MAX_LENGTH);
    if (description.error) return { error: description.error };
    const sensitive = parseBooleanField(body?.sensitive, 'sensitive');
    if (sensitive.error) return { error: sensitive.error };
    return { title: title.value, description: description.value, sensitive: sensitive.value };
};

const removeStoredFile = async (imageUrl) => {
    const filename = (imageUrl || '').startsWith(galleryUrlPrefix) ? imageUrl.slice(galleryUrlPrefix.length) : '';
    if (!storedFilenamePattern.test(filename)) return;
    await fs.unlink(path.join(galleryDirectory, filename)).catch(error => {
        if (error.code !== 'ENOENT') console.error(error);
    });
};

const getGalleryImages = async (req, res) => {
    try {
        const images = await GalleryImage.find().sort({ createdAt: -1 });
        res.json(images);
    } catch (error) {
        console.error(error);
        res.status(500).json({ message: 'Failed to fetch gallery' });
    }
};

const parseGalleryUpload = (req, res, next) => {
    upload.single('image')(req, res, error => {
        if (error) {
            return res.status(error.code === 'LIMIT_FILE_SIZE' ? 413 : 400).json({ message: error.message });
        }
        next();
    });
};

const uploadGalleryImage = async (req, res) => {
    if (!req.file) {
        return res.status(400).json({ message: 'An image is required' });
    }
    const fields = parseFields(req.body);
    if (fields.error) {
        return res.status(400).json({ message: fields.error });
    }

    let filePath;
    try {
        const { fileTypeFromBuffer } = await import('file-type');
        const fileType = await fileTypeFromBuffer(req.file.buffer).catch(() => null);
        const ext = fileType && allowedTypes[fileType.mime];
        if (!ext) {
            console.warn(`Rejected gallery upload with detected type: ${fileType ? fileType.mime : 'unknown'}`);
            return res.status(400).json({ message: 'Image must be a JPEG, PNG, WebP, or GIF' });
        }

        const dimensions = getDisplayDimensions(req.file.buffer);
        if (!dimensions) {
            return res.status(400).json({ message: 'Could not read the image dimensions' });
        }

        const filename = `${randomUUID()}.${ext}`;
        filePath = path.join(galleryDirectory, filename);
        await fs.mkdir(galleryDirectory, { recursive: true });
        await fs.writeFile(filePath, req.file.buffer, { flag: 'wx' });

        const image = await GalleryImage.create({
            image_url: galleryUrlPrefix + filename,
            width: dimensions.width,
            height: dimensions.height,
            title: fields.title || undefined,
            description: fields.description || undefined,
            sensitive: fields.sensitive ?? false,
        });
        return res.status(201).json(image);
    } catch (error) {
        if (filePath) {
            await fs.unlink(filePath).catch(() => {});
        }
        console.error(error);
        return res.status(500).json({ message: 'Failed to upload image' });
    }
};

const updateGalleryImage = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: 'Invalid image ID' });
    }
    const fields = parseFields(req.body);
    if (fields.error) {
        return res.status(400).json({ message: fields.error });
    }

    // An empty value clears the field; an omitted one leaves it unchanged
    const $set = {};
    const $unset = {};
    if (fields.sensitive !== undefined) $set.sensitive = fields.sensitive;
    for (const key of ['title', 'description']) {
        if (fields[key] === undefined) continue;
        if (fields[key]) $set[key] = fields[key];
        else $unset[key] = 1;
    }

    try {
        const image = await GalleryImage.findByIdAndUpdate(id, { $set, $unset }, { returnDocument: 'after', runValidators: true });
        if (!image) {
            return res.status(404).json({ message: 'Image not found' });
        }
        return res.json(image);
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Failed to update image' });
    }
};

const deleteGalleryImage = async (req, res) => {
    const { id } = req.params;
    if (!mongoose.isValidObjectId(id)) {
        return res.status(400).json({ message: 'Invalid image ID' });
    }
    try {
        const image = await GalleryImage.findByIdAndDelete(id);
        if (!image) {
            return res.status(404).json({ message: 'Image not found' });
        }
        await removeStoredFile(image.image_url);
        return res.json({ message: 'Image deleted' });
    } catch (error) {
        console.error(error);
        return res.status(500).json({ message: 'Failed to delete image' });
    }
};

module.exports = {
    galleryUrlPrefix,
    getGalleryImages,
    parseGalleryUpload,
    uploadGalleryImage,
    updateGalleryImage,
    deleteGalleryImage,
    galleryDirectory,
};
