const mongoose = require('mongoose');

const GALLERY_TITLE_MAX_LENGTH = 100;
const GALLERY_DESCRIPTION_MAX_LENGTH = 1000;

const galleryImageSchema = new mongoose.Schema({
    image_url: { type: String, required: true },
    width: { type: Number, min: 1 },
    height: { type: Number, min: 1 },
    title: { type: String, trim: true, maxlength: GALLERY_TITLE_MAX_LENGTH },
    description: { type: String, trim: true, maxlength: GALLERY_DESCRIPTION_MAX_LENGTH },
    // 18+ content: blurred in the gallery until the viewer chooses to show it
    sensitive: { type: Boolean, default: false },
}, { timestamps: true });

const GalleryImage = mongoose.model('GalleryImage', galleryImageSchema);

module.exports = { GalleryImage, GALLERY_TITLE_MAX_LENGTH, GALLERY_DESCRIPTION_MAX_LENGTH };
