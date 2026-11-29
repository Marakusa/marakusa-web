const { imageSize } = require('image-size');

// Returns the size the image is displayed at, or null if it can't be read.
// Browsers apply the EXIF orientation of JPEGs, and orientations 5-8 rotate by 90°, so width and height swap.
const getDisplayDimensions = (buffer) => {
    try {
        const { width, height, orientation } = imageSize(buffer);
        if (!width || !height) return null;
        return orientation >= 5 && orientation <= 8 ? { width: height, height: width } : { width, height };
    } catch {
        return null;
    }
};

module.exports = { getDisplayDimensions };
