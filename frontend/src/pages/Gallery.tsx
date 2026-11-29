import { useState, useEffect } from 'react';
import type { GalleryImageType } from '../interfaces/GalleryImage';
import { Spinner } from '../components/Spinner';
import { apiFetch } from '../utils/api';

function Gallery() {
    const [images, setImages] = useState<GalleryImageType[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selected, setSelected] = useState<GalleryImageType | null>(null);

    useEffect(() => {
        const fetchImages = async () => {
            try {
                setImages(await apiFetch<GalleryImageType[]>('/api/gallery'));
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to fetch gallery. Please try again later.');
            } finally {
                setIsLoading(false);
            }
        };
        fetchImages();
    }, []);

    useEffect(() => {
        if (!selected) return;
        const handleKeyDown = (event: KeyboardEvent) => {
            if (event.key === 'Escape') setSelected(null);
        };
        document.addEventListener('keydown', handleKeyDown);
        return () => document.removeEventListener('keydown', handleKeyDown);
    }, [selected]);

    return (
        <div className="content text-left grow flex flex-col gap-4">
            <h1>Gallery</h1>
            {isLoading && <Spinner />}
            {error && <p>{error}</p>}
            {!isLoading && !error && (images.length === 0 ? (
                <p>No pictures yet.</p>
            ) : (
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 md:grid-cols-3">
                    {images.map(image => (
                        <button
                            key={image._id}
                            type="button"
                            onClick={() => setSelected(image)}
                            className="cursor-pointer text-left group"
                        >
                            <img
                                src={image.image_url}
                                alt={image.title ?? 'Gallery picture'}
                                loading="lazy"
                                className="rounded-2xl object-cover w-full"
                            />
                            {image.title && <h2 className="font-extrabold px-1 pt-2 group-hover:underline">{image.title}</h2>}
                        </button>
                    ))}
                </div>
            ))}

            {selected && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={selected.title ?? 'Gallery picture'}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 cursor-zoom-out"
                    onClick={() => setSelected(null)}
                >
                    <div className="flex flex-col gap-3 max-w-5xl max-h-full" onClick={event => event.stopPropagation()}>
                        <img
                            src={selected.image_url}
                            alt={selected.title ?? 'Gallery picture'}
                            className="rounded-2xl max-h-[80vh] object-contain"
                        />
                        {(selected.title || selected.description) && (
                            <div className="text-left">
                                {selected.title && <h2 className="font-extrabold">{selected.title}</h2>}
                                {selected.description && <p className="whitespace-pre-line opacity-80">{selected.description}</p>}
                            </div>
                        )}
                    </div>
                </div>
            )}
        </div>
    );
}

export default Gallery;
