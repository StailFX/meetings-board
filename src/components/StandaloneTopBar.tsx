import { Select } from '@replica/ui'
import { initialFor } from '../model/permissions'
import { AvatarChip } from '../styles/avatar.styles'
import { ActorControl, ActorLabel, ActorLabelText, BrandMark, BrandMarkBar } from '../styles/brand.styles'
import { StandaloneBrand, StandaloneHeader } from '../styles/header.styles'

export function StandaloneTopBar({
  homeHref,
  actor,
  actors,
  onSelectActor,
}: {
  homeHref: string
  actor: string
  actors: readonly string[]
  onSelectActor: (name: string) => void
}) {
  return (
    <StandaloneHeader className="rb-standalone-bar">
      <StandaloneBrand className="rb-standalone-brand" href={homeHref}>
        <BrandMark className="rb-standalone-mark" aria-hidden="true">
          <BrandMarkBar className="rb-mark-bar rb-mark-bar-1" $height={8} />
          <BrandMarkBar className="rb-mark-bar rb-mark-bar-2" $height={16} />
          <BrandMarkBar className="rb-mark-bar rb-mark-bar-3" $height={11} />
          <BrandMarkBar className="rb-mark-bar rb-mark-bar-4" $height={18} />
        </BrandMark>
        <span>Реплика</span>
      </StandaloneBrand>
      <ActorLabel className="rb-standalone-actor">
        <ActorLabelText className="rb-standalone-actor-label">Участник</ActorLabelText>
        <ActorControl className="rb-standalone-actor-control">
          <AvatarChip className="rb-avatar rb-avatar-dark" $variant="dark" aria-hidden="true">
            {initialFor(actor)}
          </AvatarChip>
          <Select
            aria-label="Участник"
            size="sm"
            value={actor}
            onChange={onSelectActor}
            options={actors.map(name => ({ value: name, label: name }))}
          />
        </ActorControl>
      </ActorLabel>
    </StandaloneHeader>
  )
}
