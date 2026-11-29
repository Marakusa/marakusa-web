import React, { useState, useEffect } from 'react';
import type { GalleryImageType } from '../interfaces/GalleryImage';
import { Spinner } from '../components/Spinner';
import { apiFetch } from '../utils/api';
import ZoomableImage from '../components/ZoomableImage';
import Button from '../components/Button';

function Gallery() {
    const [images, setImages] = useState<GalleryImageType[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);
    const [selected, setSelected] = useState<GalleryImageType | null>(null);
    // Aspect ratios read from loaded images that have no stored dimensions
    const [loadedRatios, setLoadedRatios] = useState<Record<string, number>>({});
    // Sensitive images the viewer has chosen to show
    const [revealed, setRevealed] = useState<Set<string>>(new Set());

    const aspectRatio = (image: GalleryImageType) =>
        image.width && image.height ? image.width / image.height : loadedRatios[image._id] ?? 1;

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
                // Justified rows: every picture in a row shares one height and keeps its proportions.
                // flex-grow by aspect ratio gives wider pictures a larger share of the row, and the
                // ::after spacer absorbs the leftover space so the last row isn't stretched.
                <div className="flex flex-wrap gap-2 [--row-height:160px] sm:[--row-height:220px] lg:[--row-height:280px] after:content-[''] after:grow-[999999]">
                    {images.map(image => {
                        const ratio = aspectRatio(image);
                        const hidden = image.sensitive && !revealed.has(image._id);
                        const onLoad = (event: React.SyntheticEvent<HTMLImageElement>) => {
                            if (image.width && image.height) return;
                            const { naturalWidth, naturalHeight } = event.currentTarget;
                            if (naturalWidth && naturalHeight) {
                                setLoadedRatios(prev => ({ ...prev, [image._id]: naturalWidth / naturalHeight }));
                            }
                        };
                        return (
                            <div
                                key={image._id}
                                className="relative overflow-hidden rounded-2xl hover:scale-101 transition-transform duration-100"
                                style={{ flexGrow: ratio, flexBasis: `calc(var(--row-height) * ${ratio})` }}
                            >
                                {hidden ? (
                                    <>
                                        <img
                                            src={image.thumbnail_url ?? image.image_url}
                                            alt=""
                                            loading="lazy"
                                            className="block w-full h-auto object-cover blur-2xl scale-110"
                                            style={{ aspectRatio: ratio }}
                                            onLoad={onLoad}
                                        />
                                        <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 p-2 text-center bg-black/40">
                                            <p className="font-bold">Sensitive content</p>
                                            <Button className="small-button" onClick={() => setRevealed(prev => new Set(prev).add(image._id))}>
                                                Show
                                            </Button>
                                        </div>
                                    </>
                                ) : (
                                    <button
                                        type="button"
                                        onClick={() => setSelected(image)}
                                        title={image.title}
                                        className="block w-full cursor-pointer"
                                    >
                                        <img
                                            src={image.thumbnail_url ?? image.image_url}
                                            alt={image.title ?? 'Gallery picture'}
                                            loading="lazy"
                                            className="block w-full h-auto object-cover"
                                            style={{ aspectRatio: ratio }}
                                            onLoad={onLoad}
                                        />
                                    </button>
                                )}
                            </div>
                        );
                    })}
                </div>
            ))}

            {selected && (
                <div
                    role="dialog"
                    aria-modal="true"
                    aria-label={selected.title ?? 'Gallery picture'}
                    className="fixed inset-0 z-50 flex items-center justify-center bg-black/85 p-4 overflow-hidden cursor-zoom-out"
                    onClick={() => setSelected(null)}
                >
                    <div className="flex flex-col gap-3 max-w-5xl max-h-full" onClick={event => event.stopPropagation()}>
                        <ZoomableImage
                            key={selected._id}
                            src={selected.image_url}
                            alt={selected.title ?? 'Gallery picture'}
                            className="rounded-2xl max-h-[80vh] object-contain"
                        />
                        {(selected.title || selected.description) && (
                            <div className="text-left relative z-10">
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
