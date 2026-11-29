const sharp = require('sharp');

const THUMBNAIL_MAX_SIZE = 800;
const THUMBNAIL_QUALITY = 75;

const getDisplayDimensions = async (buffer) => {
    try {
        const { autoOrient } = await sharp(buffer).metadata();
        if (!autoOrient?.width || !autoOrient?.height) return null;
        return { width: autoOrient.width, height: autoOrient.height };
    } catch {
        return null;
    }
};

const createThumbnail = (buffer) => sharp(buffer)
    .autoOrient()
    .resize(THUMBNAIL_MAX_SIZE, THUMBNAIL_MAX_SIZE, { fit: 'inside', withoutEnlargement: true })
    .flatten({ background: '#000000' })
    .jpeg({ quality: THUMBNAIL_QUALITY, mozjpeg: true })
    .toBuffer();

module.exports = { getDisplayDimensions, createThumbnail };
