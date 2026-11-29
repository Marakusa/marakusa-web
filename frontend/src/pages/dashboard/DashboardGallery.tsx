import React, { useState, useEffect, useRef } from 'react';
import type { GalleryImageType } from '../../interfaces/GalleryImage';
import { Spinner } from '../../components/Spinner';
import Button from '../../components/Button';
import { apiFetch } from '../../utils/api';

const TITLE_MAX_LENGTH = 100;
const DESCRIPTION_MAX_LENGTH = 1000;
const PREVIEW_MAX_SIZE = 1024;

const authHeader = () => ({ 'Authorization': `Bearer ${localStorage.getItem('token')}` });

interface EditState {
    title: string;
    description: string;
    sensitive: boolean;
    saving: boolean;
    error: string | null;
}

const DashboardGallery: React.FC = () => {
    const [images, setImages] = useState<GalleryImageType[]>([]);
    const [isLoading, setIsLoading] = useState(true);
    const [error, setError] = useState<string | null>(null);

    const fileInput = useRef<HTMLInputElement>(null);
    const [file, setFile] = useState<File | null>(null);
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [sensitive, setSensitive] = useState(false);
    const [isUploading, setIsUploading] = useState(false);
    const [uploadError, setUploadError] = useState<string | null>(null);

    const [editing, setEditing] = useState<Record<string, EditState>>({});
    const [deleting, setDeleting] = useState<Record<string, boolean>>({});
    // Image whose Delete button was clicked once and now reads "Confirm Delete"
    const [confirmingDeleteId, setConfirmingDeleteId] = useState<string | null>(null);

    // Revert an unconfirmed Delete button after a few seconds
    useEffect(() => {
        if (!confirmingDeleteId) return;
        const timeout = setTimeout(() => setConfirmingDeleteId(null), 4000);
        return () => clearTimeout(timeout);
    }, [confirmingDeleteId]);

    useEffect(() => {
        const fetchImages = async () => {
            try {
                setImages(await apiFetch<GalleryImageType[]>('/api/gallery'));
            } catch (err) {
                setError(err instanceof Error ? err.message : 'Failed to fetch gallery');
            } finally {
                setIsLoading(false);
            }
        };
        fetchImages();
    }, []);

    // Local preview of the chosen file, drawn onto a canvas. Decoding the file into pixels (rather than giving
    // an <img> a URL made from it) keeps file data out of any URL or markup.
    const previewCanvas = useRef<HTMLCanvasElement>(null);
    useEffect(() => {
        const canvas = previewCanvas.current;
        if (!file || !canvas) return;
        let cancelled = false;
        createImageBitmap(file)
            .then(bitmap => {
                if (!cancelled) {
                    // Cap the preview's resolution so large photos don't use a lot of memory
                    const scale = Math.min(1, PREVIEW_MAX_SIZE / Math.max(bitmap.width, bitmap.height));
                    canvas.width = Math.round(bitmap.width * scale);
                    canvas.height = Math.round(bitmap.height * scale);
                    canvas.getContext('2d')?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
                }
                bitmap.close();
            })
            .catch(() => {
                // Not a decodable image: show no preview (the server rejects it on upload anyway)
                if (!cancelled) canvas.width = canvas.height = 0;
            });
        return () => { cancelled = true; };
    }, [file]);

    const resetUploadForm = () => {
        setFile(null);
        setTitle('');
        setDescription('');
        setSensitive(false);
    };

    const uploadImage = async (event: React.FormEvent) => {
        event.preventDefault();
        if (!file || isUploading) return;

        setUploadError(null);
        setIsUploading(true);
        try {
            const body = new FormData();
            body.append('title', title);
            body.append('description', description);
            body.append('sensitive', String(sensitive));
            body.append('image', file);
            const image = await apiFetch<GalleryImageType>('/api/gallery', {
                method: 'POST',
                headers: authHeader(),
                body,
            });
            setImages(prev => [image, ...prev]);
            resetUploadForm();
        } catch (err) {
            setUploadError(err instanceof Error ? err.message : 'Failed to upload image');
        } finally {
            setIsUploading(false);
        }
    };

    const startEditing = (image: GalleryImageType) => {
        setEditing(prev => ({
            ...prev,
            [image._id]: { title: image.title ?? '', description: image.description ?? '', sensitive: !!image.sensitive, saving: false, error: null },
        }));
    };

    const stopEditing = (id: string) => {
        setEditing(prev => {
            const next = { ...prev };
            delete next[id];
            return next;
        });
    };

    const updateEdit = (id: string, changes: Partial<EditState>) => {
        setEditing(prev => prev[id] ? { ...prev, [id]: { ...prev[id], ...changes } } : prev);
    };

    const saveEdit = async (id: string) => {
        const edit = editing[id];
        if (!edit || edit.saving) return;

        updateEdit(id, { saving: true, error: null });
        try {
            const image = await apiFetch<GalleryImageType>(`/api/gallery/${id}`, {
                method: 'PUT',
                headers: { ...authHeader(), 'Content-Type': 'application/json' },
                body: JSON.stringify({ title: edit.title, description: edit.description, sensitive: edit.sensitive }),
            });
            setImages(prev => prev.map(i => i._id === id ? image : i));
            stopEditing(id);
        } catch (err) {
            updateEdit(id, { saving: false, error: err instanceof Error ? err.message : 'Failed to save' });
        }
    };

    const deleteImage = async (image: GalleryImageType) => {
        setConfirmingDeleteId(null);
        setDeleting(prev => ({ ...prev, [image._id]: true }));
        try {
            await apiFetch(`/api/gallery/${image._id}`, { method: 'DELETE', headers: authHeader() });
            setImages(prev => prev.filter(i => i._id !== image._id));
            stopEditing(image._id);
        } catch (err) {
            window.alert(err instanceof Error ? err.message : 'Failed to delete image');
        } finally {
            setDeleting(prev => {
                const next = { ...prev };
                delete next[image._id];
                return next;
            });
        }
    };

    return (
        <div className="content text-left grow flex flex-col w-full gap-6">
            <h2>Gallery</h2>

            <form onSubmit={uploadImage} className="box p-3 flex flex-col gap-2 max-w-xl">
                <p className="font-bold">Upload a picture</p>
                <input
                    ref={fileInput}
                    type="file"
                    accept="image/jpeg,image/png,image/webp,image/gif"
                    className="hidden"
                    onChange={event => {
                        setFile(event.target.files?.[0] ?? null);
                        event.target.value = '';
                    }}
                />
                {file && <canvas ref={previewCanvas} width={0} height={0} role="img" aria-label="Selected picture preview" className="max-h-64 max-w-full self-start rounded-2xl" />}
                <Button type="button" onClick={() => fileInput.current?.click()} disabled={isUploading}>
                    {file ? 'Choose a different picture' : 'Choose a picture'}
                </Button>
                <input
                    type="text"
                    placeholder="Title (optional)"
                    value={title}
                    maxLength={TITLE_MAX_LENGTH}
                    disabled={isUploading}
                    onChange={event => setTitle(event.target.value)}
                />
                <textarea
                    rows={3}
                    placeholder="Description (optional)"
                    value={description}
                    maxLength={DESCRIPTION_MAX_LENGTH}
                    disabled={isUploading}
                    onChange={event => setDescription(event.target.value)}
                />
                <label className="flex gap-2 items-center cursor-pointer select-none self-start">
                    <input
                        type="checkbox"
                        checked={sensitive}
                        disabled={isUploading}
                        onChange={event => setSensitive(event.target.checked)}
                    />
                    18+ (blurred)
                </label>
                <div className="flex gap-2 items-center">
                    <Button type="submit" disabled={!file || isUploading}>
                        {isUploading ? 'Uploading...' : 'Upload'}
                    </Button>
                    {file && !isUploading && <button type="button" className="text-button" onClick={resetUploadForm}>Clear</button>}
                    {isUploading && <Spinner />}
                </div>
                {uploadError && <p role="alert" className="text-red-500">{uploadError}</p>}
            </form>

            {isLoading ? (
                <Spinner />
            ) : error ? (
                <p>{error}</p>
            ) : images.length === 0 ? (
                <p>No pictures uploaded yet.</p>
            ) : (
                <table>
                    <thead>
                        <tr>
                            <th>Picture</th>
                            <th>Title</th>
                            <th>Description</th>
                            <th>18+</th>
                            <th>Uploaded</th>
                            <th>Actions</th>
                        </tr>
                    </thead>
                    <tbody>
                        {images.map(image => {
                            const edit = editing[image._id];
                            const busy = edit?.saving || deleting[image._id];
                            return (
                                <tr key={image._id}>
                                    <td>
                                        <a href={image.image_url} target="_blank" rel="noopener noreferrer">
                                            <img src={image.thumbnail_url ?? image.image_url} alt={image.title ?? 'Gallery picture'} width="80" className="object-cover aspect-square" />
                                        </a>
                                    </td>
                                    {edit ? (
                                        <>
                                            <td>
                                                <input
                                                    type="text"
                                                    value={edit.title}
                                                    maxLength={TITLE_MAX_LENGTH}
                                                    disabled={edit.saving}
                                                    onChange={event => updateEdit(image._id, { title: event.target.value })}
                                                />
                                            </td>
                                            <td>
                                                <textarea
                                                    rows={3}
                                                    value={edit.description}
                                                    maxLength={DESCRIPTION_MAX_LENGTH}
                                                    disabled={edit.saving}
                                                    onChange={event => updateEdit(image._id, { description: event.target.value })}
                                                />
                                                {edit.error && <p role="alert" className="text-red-500">{edit.error}</p>}
                                            </td>
                                            <td>
                                                <input
                                                    type="checkbox"
                                                    aria-label="18+"
                                                    checked={edit.sensitive}
                                                    disabled={edit.saving}
                                                    onChange={event => updateEdit(image._id, { sensitive: event.target.checked })}
                                                />
                                            </td>
                                        </>
                                    ) : (
                                        <>
                                            <td>{image.title ?? '-'}</td>
                                            <td className="whitespace-pre-line">{image.description ?? '-'}</td>
                                            <td>{image.sensitive ? 'Yes' : '-'}</td>
                                        </>
                                    )}
                                    <td>{new Date(image.createdAt).toLocaleDateString()}</td>
                                    <td>
                                        {busy ? <Spinner /> : edit ? (
                                            <>
                                                <button className="text-button" onClick={() => saveEdit(image._id)}>Save</button>
                                                <button className="text-button" onClick={() => stopEditing(image._id)}>Cancel</button>
                                            </>
                                        ) : (
                                            <>
                                                <button className="text-button" onClick={() => startEditing(image)}>Edit</button>
                                                <button
                                                    className="text-button"
                                                    onClick={() => confirmingDeleteId === image._id ? deleteImage(image) : setConfirmingDeleteId(image._id)}
                                                >
                                                    {confirmingDeleteId === image._id ? 'Confirm Delete' : 'Delete'}
                                                </button>
                                            </>
                                        )}
                                    </td>
                                </tr>
                            );
                        })}
                    </tbody>
                </table>
            )}
        </div>
    );
};

export default DashboardGallery;
