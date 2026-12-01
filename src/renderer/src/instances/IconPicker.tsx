import { INSTANCE_ICONS, type InstanceIcon } from '../../../shared/instances'
import { ICON_LABELS, InstanceIconView } from './InstanceIcons'

export function IconPicker({
  value,
  onChange
}: {
  value: InstanceIcon
  onChange: (icon: InstanceIcon) => void
}): React.JSX.Element {
  return (
    <fieldset className="field">
      <legend className="field__label">Icon</legend>
      <div className="icon-picker">
        {INSTANCE_ICONS.map((option) => (
          <button
            key={option}
            type="button"
            className="icon-picker__option"
            aria-pressed={value === option}
            aria-label={ICON_LABELS[option]}
            title={ICON_LABELS[option]}
            onClick={() => onChange(option)}
          >
            <InstanceIconView icon={option} size={36} />
          </button>
        ))}
      </div>
    </fieldset>
  )
}
