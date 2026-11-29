import React, { useEffect, useRef, useState } from 'react';

const MIN_SCALE = 1;
const MAX_SCALE = 8;
const DOUBLE_CLICK_SCALE = 2.5;

interface Transform {
    scale: number;
    x: number;
    y: number;
}

interface ZoomableImageProps {
    src: string;
    alt: string;
    className?: string;
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

// Image that zooms toward the cursor on scroll, pans by dragging while zoomed in,
// and toggles zoom on double-click. Remount it (via `key`) to reset the zoom.
const ZoomableImage: React.FC<ZoomableImageProps> = ({ src, alt, className }) => {
    const wrapperRef = useRef<HTMLDivElement>(null);
    const [transform, setTransform] = useState<Transform>({ scale: 1, x: 0, y: 0 });
    const drag = useRef<{ pointerId: number; startX: number; startY: number; originX: number; originY: number } | null>(null);
    const [isDragging, setIsDragging] = useState(false);

    // Keep the zoomed image covering its original box, so it can't be dragged out of view
    const bounded = ({ scale, x, y }: Transform): Transform => {
        const rect = wrapperRef.current?.getBoundingClientRect();
        if (!rect) return { scale, x, y };
        const maxX = (rect.width * (scale - 1)) / 2;
        const maxY = (rect.height * (scale - 1)) / 2;
        return { scale, x: clamp(x, -maxX, maxX), y: clamp(y, -maxY, maxY) };
    };

    // Zoom to `nextScale`, keeping the point under the cursor (clientX, clientY) in place
    const zoomAt = (prev: Transform, nextScale: number, clientX: number, clientY: number): Transform => {
        const rect = wrapperRef.current?.getBoundingClientRect();
        const scale = clamp(nextScale, MIN_SCALE, MAX_SCALE);
        if (!rect) return { ...prev, scale };
        // Cursor position relative to the image's untransformed centre (the transform origin)
        const px = clientX - (rect.left + rect.width / 2);
        const py = clientY - (rect.top + rect.height / 2);
        const ratio = scale / prev.scale;
        return bounded({ scale, x: px - (px - prev.x) * ratio, y: py - (py - prev.y) * ratio });
    };

    // React registers wheel listeners as passive, so preventDefault (to stop the page scrolling) needs a manual listener
    useEffect(() => {
        const wrapper = wrapperRef.current;
        if (!wrapper) return;
        const handleWheel = (event: WheelEvent) => {
            event.preventDefault();
            // deltaMode 1 = lines (some mice); normalise to pixels
            const delta = event.deltaMode === 1 ? event.deltaY * 16 : event.deltaY;
            const { clientX, clientY } = event;
            setTransform(prev => zoomAt(prev, prev.scale * Math.exp(-delta * 0.0015), clientX, clientY));
        };
        wrapper.addEventListener('wheel', handleWheel, { passive: false });
        return () => wrapper.removeEventListener('wheel', handleWheel);
        // zoomAt only reads the ref and its arguments
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    const zoomed = transform.scale > 1;

    return (
        <div ref={wrapperRef} className="relative select-none">
            <img
                src={src}
                alt={alt}
                draggable={false}
                className={className}
                style={{
                    transform: `translate(${transform.x}px, ${transform.y}px) scale(${transform.scale})`,
                    transition: isDragging ? 'none' : 'transform 80ms ease-out',
                    cursor: isDragging ? 'grabbing' : zoomed ? 'grab' : 'zoom-in',
                    touchAction: zoomed ? 'none' : 'auto',
                }}
                onDoubleClick={event => {
                    const { clientX, clientY } = event;
                    setTransform(prev => prev.scale > 1
                        ? { scale: 1, x: 0, y: 0 }
                        : zoomAt(prev, DOUBLE_CLICK_SCALE, clientX, clientY));
                }}
                onPointerDown={event => {
                    if (!zoomed || event.button !== 0) return;
                    event.currentTarget.setPointerCapture(event.pointerId);
                    drag.current = { pointerId: event.pointerId, startX: event.clientX, startY: event.clientY, originX: transform.x, originY: transform.y };
                    setIsDragging(true);
                }}
                onPointerMove={event => {
                    const current = drag.current;
                    if (!current || current.pointerId !== event.pointerId) return;
                    setTransform(prev => bounded({
                        scale: prev.scale,
                        x: current.originX + event.clientX - current.startX,
                        y: current.originY + event.clientY - current.startY,
                    }));
                }}
                onPointerUp={() => { drag.current = null; setIsDragging(false); }}
                onPointerCancel={() => { drag.current = null; setIsDragging(false); }}
            />
        </div>
    );
};

export default ZoomableImage;
