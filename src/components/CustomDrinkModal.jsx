import { useEffect, useRef, useState } from 'react'
import {
  Button,
  Chip,
  Group,
  Modal,
  NumberInput,
  SegmentedControl,
  Stack,
  Text,
  TextInput,
} from '@mantine/core'
import {
  CUSTOM_EMOJIS,
  MAX_CUSTOM_LABEL_LENGTH,
  WEIGHT_OPTIONS,
  weightHint,
} from '../config/drinks.js'

const EMPTY_DRAFT = {
  label: '',
  emoji: CUSTOM_EMOJIS[0],
  standardVolume: 250,
  weight: 1,
}

function draftFrom(drink) {
  if (!drink) return { ...EMPTY_DRAFT }
  return {
    label: drink.label ?? '',
    emoji: drink.emoji ?? CUSTOM_EMOJIS[0],
    standardVolume: drink.standardVolume ?? 250,
    weight: drink.weight ?? 1,
  }
}

function validate(draft, customs, editingId) {
  const errors = {}
  const label = draft.label.trim()

  if (!label) {
    errors.label = 'Дай ему имя — иначе потеряем в списке.'
  } else if (label.length > MAX_CUSTOM_LABEL_LENGTH) {
    errors.label = `Не больше ${MAX_CUSTOM_LABEL_LENGTH} символов. Коротко и ясно.`
  } else if (
    customs.some(
      (custom) => custom.id !== editingId && custom.label.trim().toLowerCase() === label.toLowerCase(),
    )
  ) {
    errors.label = 'Такой уже есть. Придумай другое название.'
  }

  if (!CUSTOM_EMOJIS.includes(draft.emoji)) {
    errors.emoji = 'Выбери значок — без него не узнаем.'
  }

  const volume = Number(draft.standardVolume)
  if (!Number.isInteger(volume) || volume < 10 || volume > 1000) {
    errors.standardVolume = 'Нужно от 10 до 1000 мл.'
  }

  return errors
}

export default function CustomDrinkModal({
  opened,
  onClose,
  onSave,
  customs = [],
  editing = null,
}) {
  const [draft, setDraft] = useState(() => draftFrom(editing))
  const [errors, setErrors] = useState({})
  const [saving, setSaving] = useState(false)
  const [submitError, setSubmitError] = useState(null)
  const nameRef = useRef(null)

  useEffect(() => {
    if (!opened) return
    setDraft(draftFrom(editing))
    setErrors({})
    setSaving(false)
    setSubmitError(null)
    const frame = requestAnimationFrame(() => nameRef.current?.focus())
    return () => cancelAnimationFrame(frame)
  }, [opened, editing])

  function setField(field, value) {
    setDraft((prev) => ({ ...prev, [field]: value }))
    setErrors((prev) => ({ ...prev, [field]: undefined }))
    setSubmitError(null)
  }

  async function handleSubmit(event) {
    event.preventDefault()
    const found = validate(draft, customs, editing?.id)
    setErrors(found)
    if (Object.keys(found).length) return

    setSaving(true)
    setSubmitError(null)

    try {
      await onSave({
        ...(editing ? { id: editing.id } : {}),
        label: draft.label.trim(),
        emoji: draft.emoji,
        standardVolume: Number(draft.standardVolume),
        weight: Number(draft.weight),
      })
    } catch {
      // Введённые значения остаются в форме — можно спокойно повторить.
      setSubmitError('Не удалось сохранить. Проверь соединение и попробуй ещё раз.')
    } finally {
      setSaving(false)
    }
  }

  return (
    <Modal
      opened={opened}
      onClose={onClose}
      title={editing ? 'Правим свой напиток' : 'Свой напиток'}
      centered
      size="sm"
      closeOnClickOutside={!saving}
      closeOnEscape={!saving}
      classNames={{ content: 'custom-modal-content', header: 'custom-modal-header' }}
    >
      <form onSubmit={handleSubmit} noValidate>
        <Stack gap={16}>
          <div>
            <Text component="label" htmlFor="custom-name" className="field-label">
              Название
            </Text>
            <TextInput
              id="custom-name"
              ref={nameRef}
              value={draft.label}
              maxLength={MAX_CUSTOM_LABEL_LENGTH}
              placeholder="Например, домашний морс"
              onChange={(event) => setField('label', event.currentTarget.value)}
              aria-invalid={Boolean(errors.label)}
            />
            {errors.label && (
              <Text className="form-error form-error-inline" role="alert" mt={4}>
                {errors.label}
              </Text>
            )}
          </div>

          <fieldset className="chip-block">
            <legend className="field-label">Эмодзи</legend>
            <Chip.Group
              value={draft.emoji}
              onChange={(value) => {
                if (value) setField('emoji', value)
              }}
            >
              <div className="emoji-grid">
                {CUSTOM_EMOJIS.map((emoji) => (
                  <Chip
                    key={emoji}
                    value={emoji}
                    className="emoji-chip"
                    aria-label={`Выбрать ${emoji}`}
                  >
                    <span aria-hidden="true">{emoji}</span>
                  </Chip>
                ))}
              </div>
            </Chip.Group>
            {errors.emoji && (
              <Text className="form-error form-error-inline" role="alert" mt={4}>
                {errors.emoji}
              </Text>
            )}
          </fieldset>

          <div>
            <Text component="label" htmlFor="custom-volume" className="field-label">
              Стандартная порция, мл
            </Text>
            <NumberInput
              id="custom-volume"
              value={draft.standardVolume}
              onChange={(value) => setField('standardVolume', value ?? '')}
              min={10}
              max={1000}
              step={10}
              decimalScale={0}
              allowNegative={false}
              hideControls
              placeholder="250"
              aria-invalid={Boolean(errors.standardVolume)}
            />
            {errors.standardVolume && (
              <Text className="form-error form-error-inline" role="alert" mt={4}>
                {errors.standardVolume}
              </Text>
            )}
          </div>

          <div>
            <Text component="span" className="field-label">
              Тяжесть порции
            </Text>
            <SegmentedControl
              fullWidth
              aria-label="Тяжесть порции"
              value={String(draft.weight)}
              onChange={(value) => setField('weight', Number(value))}
              data={WEIGHT_OPTIONS.map((option) => ({
                value: String(option.value),
                label: option.label,
              }))}
            />
            <Text className="tile-phrase" fz={13} mt={8}>
              {weightHint(Number(draft.weight))}
            </Text>
          </div>

          <Text className="tile-phrase" fz={13} mt={4}>
            Баллы = вес × (объём порции / стандартная порция) × количество. Как у остальных.
          </Text>

          {submitError && (
            <Text className="form-error" role="alert">
              {submitError}
            </Text>
          )}

          <Group gap={8} grow wrap="nowrap">
            <Button variant="white" type="button" onClick={onClose} disabled={saving}>
              Отмена
            </Button>
            <Button type="submit" loading={saving}>
              Сохранить
            </Button>
          </Group>
        </Stack>
      </form>
    </Modal>
  )
}
