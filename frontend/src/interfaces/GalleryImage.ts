export interface GalleryImageType {
    _id: string;
    // Original upload, shown in the full-size view
    image_url: string;
    // Low-resolution JPEG for the grid; missing on images uploaded before thumbnails were generated
    thumbnail_url?: string;
    width?: number;
    height?: number;
    title?: string;
    description?: string;
    // 18+ content, blurred in the gallery until the viewer chooses to show it
    sensitive?: boolean;
    createdAt: string;
    updatedAt: string;
}
