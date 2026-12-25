/**
 * A clue's pictures.
 *
 * One picture is drawn full size. Two or more switch on gallery mode and are
 * badged 1, 2, 3… so teams can match them — and if a second set carries its
 * own "A", "B", "C" labels, the two sets are drawn as two groups rather than
 * one run, so 1 sits above A instead of A landing beside 6.
 *
 * Which shape the boxes take is the question's own business: `imageLayout`
 * comes through as `data-image-layout`, and the theme does the rest. The
 * component places nothing.
 *
 * Both the board overlay and the Last Dance show a clue's pictures, and they
 * showed them through two copies of this markup that had to be kept in step
 * by hand. They do not any more.
 */
import type { ReactNode } from 'react';
import { galleryGroups, numericLabel } from '../engine';
import type { ImageLayout, MediaImageData } from '../engine';
import { mediaUrl } from './paths';

function Figure({ label, image }: { label: string; image: MediaImageData }) {
  return (
    <figure className="question-view__image">
      <img className="question-view__image-frame" src={mediaUrl(image.src)} alt={image.alt} />
      <span className="question-view__image-number" aria-hidden="true">
        {label}
      </span>
    </figure>
  );
}

interface GalleryProps {
  images: MediaImageData[];
  /** How this question wants its gallery arranged. Ignored for one picture. */
  layout: ImageLayout;
  /** The audio block, when the clue has one: it shares the media row. */
  children?: ReactNode;
}

export function Gallery({ images, layout, children }: GalleryProps) {
  const isGallery = images.length > 1;
  const groups = isGallery ? galleryGroups(images) : [];
  return (
    <div
      className={isGallery ? 'question-view__media question-view__media--gallery' : 'question-view__media'}
      data-image-count={images.length || undefined}
      data-image-layout={isGallery ? layout : undefined}
      data-groups={isGallery ? groups.length : undefined}
    >
      {isGallery
        ? groups.map((group) => (
            <div
              className="question-view__gallery-group"
              key={group.labels}
              data-labels={group.labels}
              data-count={group.images.length}
            >
              {group.images.map((item, i) => (
                <Figure key={`${item.image.src}-${i}`} label={item.label} image={item.image} />
              ))}
            </div>
          ))
        : images.map((image, i) => (
            <Figure key={`${image.src}-${i}`} label={image.label ?? numericLabel(i)} image={image} />
          ))}
      {children}
    </div>
  );
}
