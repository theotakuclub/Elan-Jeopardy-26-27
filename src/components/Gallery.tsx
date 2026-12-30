/**
 * A clue's pictures.
 *
 * One picture is drawn full size. Two or more switch on gallery mode and are
 * badged 1, 2, 3… so teams can match them — and where the clue is made of
 * sets rather than one run, the sets are drawn on their own lines: a second
 * set carrying its own "A", "B", "C" labels, so 1 sits above A instead of A
 * landing beside 6, or the sets the data names with `group`, so a rebus
 * breaks where its words do.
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
import type { ImageFit, ImageLayout, ImageRole, MediaImageData } from '../engine';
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
  /**
   * Whether these pictures pose the question or only illustrate it. Passed
   * through as a data attribute; what it means on screen is the theme's.
   */
  role?: ImageRole;
  /**
   * Whether a single picture is cropped to the design's frame or shown
   * whole. Passed through as a data attribute; a gallery ignores it, since
   * its boxes already show their pictures entire.
   */
  fit?: ImageFit;
  /** The audio block, when the clue has one: it shares the media row. */
  children?: ReactNode;
}

export function Gallery({ images, layout, role = 'clue', fit = 'frame', children }: GalleryProps) {
  const isGallery = images.length > 1;
  const groups = isGallery ? galleryGroups(images) : [];
  return (
    <div
      className={isGallery ? 'question-view__media question-view__media--gallery' : 'question-view__media'}
      data-image-count={images.length || undefined}
      data-image-layout={isGallery ? layout : undefined}
      data-image-role={role === 'clue' ? undefined : role}
      data-image-fit={isGallery || fit === 'frame' ? undefined : fit}
      data-groups={isGallery ? groups.length : undefined}
    >
      {isGallery
        ? groups.map((group, g) => (
            <div
              className="question-view__gallery-group"
              /* Two sets of a rebus are both numbered, so the label style is
                 no longer a name that tells one from the other. */
              key={g}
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
