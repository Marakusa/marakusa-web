const express = require('express');
const { authAdmin } = require('../middlewares/auth');
const {
    getGalleryImages,
    parseGalleryUpload,
    uploadGalleryImage,
    updateGalleryImage,
    deleteGalleryImage,
    galleryDirectory,
} = require('../controllers/galleryControllers');

const router = express.Router();

router.get('/', getGalleryImages);

// Serve gallery images from the upload directory
const serveGalleryImages = [
    express.static(galleryDirectory, {
        setHeaders: res => res.setHeader('X-Content-Type-Options', 'nosniff'),
    }),
    (req, res) => res.sendStatus(404),
];

router.use(authAdmin);
router.post('/', parseGalleryUpload, uploadGalleryImage);
router.put('/:id', updateGalleryImage);
router.delete('/:id', deleteGalleryImage);

module.exports = { router, serveGalleryImages };
