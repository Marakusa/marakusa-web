export interface GalleryImageType {
    _id: string;
    image_url: string;
    width?: number;
    height?: number;
    title?: string;
    description?: string;
    // 18+ content, blurred in the gallery until the viewer chooses to show it
    sensitive?: boolean;
    createdAt: string;
    updatedAt: string;
}
