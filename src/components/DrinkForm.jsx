import { useEffect, useRef, useState } from 'react'
import {
  ActionIcon,
  Button,
  Chip,
  Group,
  NumberInput,
  Paper,
  Stack,
  Text,
} from '@mantine/core'
import {
  DRINK_TYPES,
  MAX_CUSTOM_DRINKS,
  MAX_PORTIONS,
  customTypeId,
  getDrinkType,
  getPreset,
  makeCustomSnapshot,
} from '../config/drinks.js'
import { pointsLabel, portionScoreForDrink, round } from '../lib/score.js'
import ChevronIcon from './ChevronIcon.jsx'
import { PencilIcon, TrashIcon } from './DrinkIcons.jsx'

const CREATE_VALUE = '__create_custom__'

export default function DrinkForm({
  onAdd,
  customDrinks = [],
  onCreateCustom,
  onEditCustom,
  onDeleteCustom,
}) {
  const [typeId, setTypeId] = useState(DRINK_TYPES[0].id)
  const [presetKey, setPresetKey] = useState(DRINK_TYPES[0].presets[0].key)
  const [portions, setPortions] = useState(1)
  const [error, setError] = useState('')
  const [limitNote, setLimitNote] = useState(false)
  const [confirmingDeleteId, setConfirmingDeleteId] = useState(null)
  const [customsOpen, setCustomsOpen] = useState(false)
  const prevCustomCount = useRef(customDrinks.length)

  const type = getDrinkType(typeId) ?? DRINK_TYPES[0]
  const custom = type.custom ? customDrinks.find((item) => item.id === type.customId) : null
  const count = Number(portions)
  const previewDrink = custom
    ? {
        typeId,
        presetKey,
        volume: type.standardVolume,
        snapshot: makeCustomSnapshot(custom),
      }
    : { typeId, presetKey }
  const preview = round(portionScoreForDrink(previewDrink) * (Number.isFinite(count) ? count : 0), 2)

  useEffect(() => {
    if (!getDrinkType(typeId)) {
      setTypeId(DRINK_TYPES[0].id)
      setPresetKey(DRINK_TYPES[0].presets[0].key)
    }
  }, [customDrinks, typeId])

  // После создания своего напитка блок сразу раскрывается — его можно выбрать.
  useEffect(() => {
    if (customDrinks.length > prevCustomCount.current) setCustomsOpen(true)
    prevCustomCount.current = customDrinks.length
  }, [customDrinks.length])

  useEffect(() => {
    if (customDrinks.length < MAX_CUSTOM_DRINKS) setLimitNote(false)
  }, [customDrinks.length])

  function stepCount(delta) {
    const base = Number.isFinite(count) && count >= 1 ? Math.round(count) : 1
    setPortions(Math.min(MAX_PORTIONS, Math.max(1, base + delta)))
    setError('')
  }

  function handleTypeChange(value) {
    if (!value) return
    if (value === CREATE_VALUE) {
      handleCreateClick()
      return
    }
    const next = getDrinkType(value)
    if (!next) return
    setTypeId(next.id)
    setPresetKey(next.presets[0].key)
    setError('')
  }

  function handleCustomSelect(item) {
    setTypeId(customTypeId(item.id))
    setPresetKey('custom-std')
    setError('')
  }

  function handleSubmit(event) {
    event.preventDefault()
    if (!Number.isInteger(count) || count < 1) {
      setError('Количество — целое число, минимум 1.')
      return
    }
    if (count > MAX_PORTIONS) {
      setError(`Максимум ${MAX_PORTIONS} порций за одну запись.`)
      return
    }

    const drink = { typeId, presetKey, portions: count, addedAt: Date.now() }
    if (custom) {
      drink.volume = custom.standardVolume
      drink.snapshot = makeCustomSnapshot(custom)
    }
    onAdd(drink)
    setPortions(1)
    setError('')
  }

  function handleCreateClick() {
    if (!onCreateCustom) return
    if (customDrinks.length >= MAX_CUSTOM_DRINKS) {
      setLimitNote(true)
      return
    }
    setLimitNote(false)
    onCreateCustom()
  }

  const customEnabled = Boolean(onCreateCustom)

  return (
    <form className="drink-form" onSubmit={handleSubmit} noValidate>
      <fieldset className="chip-block">
        <legend className="field-label">Что пьём</legend>
        <Chip.Group value={typeId} onChange={handleTypeChange}>
          <div className="chip-row">
            {DRINK_TYPES.map((item) => (
              <Chip key={item.id} value={item.id} className="nt-chip" aria-label={item.label}>
                <span aria-hidden="true">{item.emoji}</span> {item.label}
              </Chip>
            ))}
            {customEnabled && (
              <Chip value={CREATE_VALUE} className="nt-chip" aria-label="Свой напиток">
                <span aria-hidden="true">✏️</span> Свой напиток
              </Chip>
            )}
          </div>
        </Chip.Group>
      </fieldset>

      {customEnabled && (
        <Stack gap={8}>
          {limitNote && (
            <Paper bg="lavender.5" p={14} radius="xl" role="status">
              <Text fz={13} fw={600}>
                {MAX_CUSTOM_DRINKS} напитков — уже целая карта бара. Убери один, чтобы добавить новый.
              </Text>
            </Paper>
          )}

          <div className="custom-block">
            <button
              type="button"
              className="custom-block-toggle"
              onClick={() => setCustomsOpen((open) => !open)}
              aria-expanded={customsOpen}
            >
              <ChevronIcon expanded={customsOpen} />
              <Text component="span" className="custom-block-title">
                Мои напитки
              </Text>
              {customDrinks.length > 0 && (
                <Text component="span" className="custom-count">
                  {customDrinks.length}
                </Text>
              )}
            </button>

            {customsOpen && (
              <Stack gap={4} mt={8}>
                {customDrinks.length === 0 ? (
                  <Text className="tile-phrase" fz={13}>
                    Пока пусто. Нажми «✏️ Свой напиток», чтобы добавить.
                  </Text>
                ) : (
                  customDrinks.map((item) => (
                    <div key={item.id}>
                      <Group gap={4} wrap="nowrap" className="custom-row">
                        <button
                          type="button"
                          className="custom-select"
                          aria-pressed={typeId === customTypeId(item.id)}
                          onClick={() => handleCustomSelect(item)}
                        >
                          <span aria-hidden="true">{item.emoji}</span> {item.label}{' '}
                          <Text component="span" className="custom-row-meta">
                            · {item.standardVolume} мл · свой
                          </Text>
                        </button>
                        <ActionIcon
                          className="icon-btn"
                          variant="transparent"
                          size={28}
                          type="button"
                          onClick={() => onEditCustom?.(item)}
                          aria-label={`Править: ${item.label}`}
                          title="Править"
                        >
                          <PencilIcon />
                        </ActionIcon>
                        <ActionIcon
                          className="icon-btn"
                          variant="transparent"
                          size={28}
                          type="button"
                          onClick={() => setConfirmingDeleteId(item.id)}
                          aria-label={`Удалить: ${item.label}`}
                          title="Удалить"
                        >
                          <TrashIcon />
                        </ActionIcon>
                      </Group>
                      {confirmingDeleteId === item.id && (
                        <Paper className="custom-delete-confirm" p={14} radius="xl" component="section">
                          <Stack gap={8}>
                            <Text fz={13} fw={600}>
                              Удалить «{item.label}»?
                            </Text>
                            <Text className="tile-phrase" fz={13}>
                              Из списка исчезнет, но старые вечера и история останутся как были.
                            </Text>
                            <Group gap={8} wrap="nowrap">
                              <Button
                                className="confirm-btn"
                                onClick={() => {
                                  onDeleteCustom?.(item.id)
                                  setConfirmingDeleteId(null)
                                }}
                              >
                                Удалить
                              </Button>
                              <Button className="confirm-btn" variant="white" onClick={() => setConfirmingDeleteId(null)}>
                                Отмена
                              </Button>
                            </Group>
                          </Stack>
                        </Paper>
                      )}
                    </div>
                  ))
                )}
              </Stack>
            )}
          </div>
        </Stack>
      )}

      <fieldset className="chip-block">
        <legend className="field-label">Порция</legend>
        <Chip.Group
          value={presetKey}
          onChange={(value) => {
            if (!value) return
            setPresetKey(value)
            setError('')
          }}
        >
          <div className="chip-row">
            {type.presets.map((preset) => (
              <Chip key={preset.key} value={preset.key} className="nt-chip">
                {getPreset(type.id, preset.key)?.label ?? preset.label}
              </Chip>
            ))}
          </div>
        </Chip.Group>
      </fieldset>

      <div className="qty-block">
        <Text component="label" htmlFor="drink-portions" className="field-label">
          Количество
        </Text>
        <div className="stepper">
          <ActionIcon
            className="stepper-btn"
            variant="transparent"
            size={44}
            type="button"
            aria-label="Уменьшить количество"
            onClick={() => stepCount(-1)}
            disabled={count <= 1}
          >
            −
          </ActionIcon>
          <NumberInput
            id="drink-portions"
            className="stepper-input"
            variant="unstyled"
            min={1}
            max={MAX_PORTIONS}
            step={1}
            hideControls
            clampBehavior="none"
            value={portions}
            onChange={(value) => {
              setPortions(value ?? '')
              setError('')
            }}
          />
          <ActionIcon
            className="stepper-btn"
            variant="transparent"
            size={44}
            type="button"
            aria-label="Увеличить количество"
            onClick={() => stepCount(1)}
            disabled={count >= MAX_PORTIONS}
          >
            +
          </ActionIcon>
        </div>
      </div>

      <Button type="submit" fullWidth>
        Добавить
      </Button>

      <Group justify="space-between" gap="sm" wrap="nowrap">
        <Text className="preview">≈ {pointsLabel(preview)} к утру</Text>
      </Group>

      {error && (
        <Text component="p" className="form-error" role="alert" m={0}>
          {error}
        </Text>
      )}
    </form>
  )
}
