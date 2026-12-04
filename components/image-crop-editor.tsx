"use client";

import {
  useEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent
} from "react";
import { Crop, LoaderCircle, Move, RotateCcw, X } from "lucide-react";

import { useLanguage } from "@/components/language-provider";
import {
  cropRectFor,
  INITIAL_CROP_STATE as INITIAL_STATE,
  initialCropSize,
  loadBrowserImage,
  renderCrop,
  type CropRect,
  type ImageSize,
  type ProcessedClientImage
} from "@/lib/image-crop";

export type { ProcessedClientImage } from "@/lib/image-crop";

type ImageCropEditorProps = {
  source: File;
  eyebrow?: string;
  title?: string;
  onCancel: () => void;
  onConfirm: (result: ProcessedClientImage) => void;
};

const MIN_CROP_PIXELS = 72;

export function ImageCropEditor({
  source,
  eyebrow,
  title,
  onCancel,
  onConfirm
}: ImageCropEditorProps) {
  const { t } = useLanguage();
  const displayEyebrow = eyebrow ?? t("Editor de imagen", "Image editor");
  const displayTitle = title ?? t("Elige el recorte", "Choose the crop");
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{
    mode: "move" | "resize";
    corner?: "nw" | "ne" | "sw" | "se";
    pointerId: number;
    clientX: number;
    clientY: number;
    centerX: number;
    centerY: number;
    zoom: number;
    crop: CropRect;
  } | null>(null);
  const [sourceUrl, setSourceUrl] = useState<string | null>(null);
  const [size, setSize] = useState<ImageSize | null>(null);
  const [rotation, setRotation] = useState(0);
  const [state, setState] = useState(INITIAL_STATE);
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const nextSourceUrl = URL.createObjectURL(source);
    setSourceUrl(nextSourceUrl);
    setSize(null);
    setState(INITIAL_STATE);
    setRotation(0);
    void loadBrowserImage(nextSourceUrl)
      .then((image) => {
        if (!cancelled) {
          setSize({ width: image.naturalWidth, height: image.naturalHeight });
          setError(null);
        }
      })
      .catch(() => {
        if (!cancelled) setError(t("No se pudo abrir esta imagen.", "Couldn't open this image."));
      });
    return () => {
      cancelled = true;
      URL.revokeObjectURL(nextSourceUrl);
    };
  }, [source, t]);

  useEffect(() => {
    const close = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCancel();
    };
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onCancel]);

  const rotatedSize = size
    ? rotation % 180 === 0
      ? size
      : { width: size.height, height: size.width }
    : null;
  const crop = rotatedSize ? cropRectFor(rotatedSize, state) : null;
  const imageRatio = rotatedSize ? rotatedSize.width / rotatedSize.height : 1;
  const stageStyle = {
    "--source-ratio": String(imageRatio),
    "--stage-width": `${52 * imageRatio}vh`
  } as CSSProperties;

  const manipulateCrop = (event: ReactPointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    const bounds = stageRef.current?.getBoundingClientRect();
    if (!drag || !bounds || drag.pointerId !== event.pointerId) return;
    const deltaX = event.clientX - drag.clientX;
    const deltaY = event.clientY - drag.clientY;

    if (drag.mode === "move") {
      const nextCenterX = drag.centerX + deltaX / bounds.width;
      const nextCenterY = drag.centerY + deltaY / bounds.height;
      setState({
        zoom: drag.zoom,
        centerX: Math.min(
          Math.max(nextCenterX, drag.crop.width / 2),
          1 - drag.crop.width / 2
        ),
        centerY: Math.min(
          Math.max(nextCenterY, drag.crop.height / 2),
          1 - drag.crop.height / 2
        )
      });
      return;
    }

    const corner = drag.corner ?? "se";
    const horizontalDirection = corner.endsWith("e") ? 1 : -1;
    const verticalDirection = corner.startsWith("s") ? 1 : -1;
    const initialPixels = drag.crop.width * bounds.width;
    const requestedPixels =
      initialPixels +
      (deltaX * horizontalDirection + deltaY * verticalDirection) / 2;
    const base = rotatedSize ? initialCropSize(rotatedSize) : { width: 1, height: 1 };
    const basePixels = base.width * bounds.width;
    const oppositeX = corner.endsWith("e")
      ? drag.crop.x
      : drag.crop.x + drag.crop.width;
    const oppositeY = corner.startsWith("s")
      ? drag.crop.y
      : drag.crop.y + drag.crop.height;
    const horizontalRoom = corner.endsWith("e")
      ? (1 - oppositeX) * bounds.width
      : oppositeX * bounds.width;
    const verticalRoom = corner.startsWith("s")
      ? (1 - oppositeY) * bounds.height
      : oppositeY * bounds.height;
    const nextPixels = Math.min(
      Math.max(requestedPixels, MIN_CROP_PIXELS),
      basePixels,
      horizontalRoom,
      verticalRoom
    );
    const width = nextPixels / bounds.width;
    const height = nextPixels / bounds.height;
    const x = corner.endsWith("e") ? oppositeX : oppositeX - width;
    const y = corner.startsWith("s") ? oppositeY : oppositeY - height;
    setState({
      zoom: base.width / width,
      centerX: x + width / 2,
      centerY: y + height / 2
    });
  };

  return (
    <div className="evidence-modal-backdrop" role="presentation" onMouseDown={onCancel}>
      <section
        className="evidence-modal image-editor-modal"
        role="dialog"
        aria-modal="true"
        aria-labelledby="image-editor-title"
        onMouseDown={(event) => event.stopPropagation()}
      >
        <header>
          <div>
            <span className="eyebrow">{displayEyebrow}</span>
            <h3 id="image-editor-title">{displayTitle}</h3>
          </div>
          <button type="button" className="icon-button" onClick={onCancel} aria-label={t("Cerrar", "Close")}>
            <X size={19} />
          </button>
        </header>

        {sourceUrl && rotatedSize && crop ? (
          <>
            <p className="image-editor-help">
              {t("Arrastra para mover. Tira de una esquina para redimensionar.", "Drag to move. Pull a corner to resize.")}
            </p>
            <div ref={stageRef} className="image-editor-stage" style={stageStyle}>
              {/* Local blob URLs must not go through next/image. */}
              <img
                src={sourceUrl}
                alt={t("Imagen completa para recortar", "Full image to crop")}
                style={{
                  width: rotation % 180 === 0 ? "100%" : `${100 / imageRatio}%`,
                  transform: `translate(-50%, -50%) rotate(${rotation}deg)`
                }}
              />
              <div
                className="image-crop-box"
                style={{
                  left: `${crop.x * 100}%`,
                  top: `${crop.y * 100}%`,
                  width: `${crop.width * 100}%`,
                  height: `${crop.height * 100}%`
                }}
                role="application"
                aria-label={t("Área de recorte arrastrable", "Draggable crop area")}
                onPointerDown={(event) => {
                  event.currentTarget.setPointerCapture(event.pointerId);
                  const corner = (event.target as HTMLElement).dataset.cropCorner as
                    | "nw"
                    | "ne"
                    | "sw"
                    | "se"
                    | undefined;
                  dragRef.current = {
                    mode: corner ? "resize" : "move",
                    corner,
                    pointerId: event.pointerId,
                    clientX: event.clientX,
                    clientY: event.clientY,
                    centerX: state.centerX,
                    centerY: state.centerY,
                    zoom: state.zoom,
                    crop
                  };
                }}
                onPointerMove={manipulateCrop}
                onPointerUp={(event) => {
                  dragRef.current = null;
                  if (event.currentTarget.hasPointerCapture(event.pointerId)) {
                    event.currentTarget.releasePointerCapture(event.pointerId);
                  }
                }}
                onPointerCancel={() => {
                  dragRef.current = null;
                }}
              >
                <span className="crop-grid-line crop-grid-v-one" />
                <span className="crop-grid-line crop-grid-v-two" />
                <span className="crop-grid-line crop-grid-h-one" />
                <span className="crop-grid-line crop-grid-h-two" />
                <span className="crop-move-hint"><Move size={16} /></span>
                <span className="crop-resize-handle crop-resize-nw" data-crop-corner="nw" />
                <span className="crop-resize-handle crop-resize-ne" data-crop-corner="ne" />
                <span className="crop-resize-handle crop-resize-sw" data-crop-corner="sw" />
                <span className="crop-resize-handle crop-resize-se" data-crop-corner="se" />
              </div>
            </div>
            <div className="image-editor-meta">
              <span><Crop size={15} /> {t("Encuadre cuadrado", "Square crop")}</span>
              <button
                type="button"
                onClick={() => {
                  setRotation((current) => (current + 270) % 360);
                  setState(INITIAL_STATE);
                }}
              >
                <RotateCcw size={14} /> {t("Girar 90°", "Rotate 90°")}
              </button>
            </div>
          </>
        ) : (
          <div className="image-editor-loading">
            {error ? null : <LoaderCircle className="spin" size={22} />}
            {error ?? t("Preparando la imagen…", "Preparing image…")}
          </div>
        )}

        {error && size ? <p className="form-message error">{error}</p> : null}
        <div className="evidence-modal-actions">
          <button type="button" className="ghost-button" onClick={onCancel} disabled={pending}>
            {t("Cancelar", "Cancel")}
          </button>
          <button
            type="button"
            className="primary-button"
            disabled={!rotatedSize || !crop || pending}
            onClick={async () => {
              if (!sourceUrl || !rotatedSize || !crop) return;
              setPending(true);
              setError(null);
              try {
                onConfirm(
                  await renderCrop(sourceUrl, source.name, rotatedSize, crop, rotation)
                );
              } catch (caught) {
                void caught;
                setError(t("No se pudo guardar el recorte.", "Couldn't save the crop."));
                setPending(false);
              }
            }}
          >
            {pending ? <LoaderCircle className="spin" size={17} /> : <Crop size={17} />}
            {pending ? t("Comprimiendo…", "Compressing…") : t("Usar este recorte", "Use this crop")}
          </button>
        </div>
      </section>
    </div>
  );
}
