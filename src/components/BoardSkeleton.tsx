import { SrOnly } from '../styles/layout.styles'
import {
  SkeletonCard,
  SkeletonColumn,
  SkeletonFooter,
  SkeletonGrid,
  SkeletonLaneHead,
  SkeletonMeta,
} from '../styles/skeleton.styles'
import {
  SkeletonButton,
  SkeletonChip,
  SkeletonDot,
  SkeletonLine,
  SkeletonPill,
} from '../styles/skeletonPrimitives.styles'

export function BoardSkeleton() {
  return (
    <SkeletonGrid className="rb-skeleton-grid" role="status" aria-live="polite" aria-busy="true">
      <SrOnly className="rb-sr-only">Загружаем поручения…</SrOnly>
      {[0, 1, 2].map(column => (
        <SkeletonColumn key={column} className="rb-skeleton-col" aria-hidden="true">
          <SkeletonLaneHead className="rb-skeleton-lane-head">
            <SkeletonDot className="rb-skeleton-dot" />
            <SkeletonLine className="rb-skeleton-line rb-skeleton-lane-title" $width="44%" $height={14} />
            <SkeletonPill className="rb-skeleton-pill" />
          </SkeletonLaneHead>
          {[0, 1].map(card => (
            <SkeletonCard key={card} className="rb-skeleton-card">
              <SkeletonLine className="rb-skeleton-line rb-skeleton-title" $width="84%" $height={15} />
              <SkeletonLine className="rb-skeleton-line rb-skeleton-title-short" $width="56%" $height={15} />
              <SkeletonMeta className="rb-skeleton-meta">
                <SkeletonLine className="rb-skeleton-line rb-skeleton-meta-row" $width="72%" $height={11} />
                <SkeletonLine className="rb-skeleton-line rb-skeleton-meta-row-short" $width="48%" $height={11} />
              </SkeletonMeta>
              <SkeletonFooter className="rb-skeleton-footer">
                <SkeletonChip className="rb-skeleton-chip" />
                <SkeletonButton className="rb-skeleton-btn" />
              </SkeletonFooter>
            </SkeletonCard>
          ))}
        </SkeletonColumn>
      ))}
    </SkeletonGrid>
  )
}
