import { test } from 'node:test'
import assert from 'node:assert/strict'
import { calculateWorkedMinutes, formatMinutes } from '../src/utils/timeCalculations.ts'

test('subtracts the default 60-minute break', () => {
  // Arrange
  const shift = ['08:00', '17:00', 60]

  // Act
  const workedMinutes = calculateWorkedMinutes(...shift)

  // Assert
  assert.equal(workedMinutes, 480)
})

test('calculates integer minutes across hour boundaries', () => {
  // Arrange
  const shift = ['08:47', '10:13', 15]

  // Act
  const workedMinutes = calculateWorkedMinutes(...shift)

  // Assert
  assert.equal(workedMinutes, 71)
})

test('allows zero break and a one-minute shift', () => {
  // Arrange
  const shift = ['00:00', '00:01', 0]

  // Act
  const workedMinutes = calculateWorkedMinutes(...shift)

  // Assert
  assert.equal(workedMinutes, 1)
})

test('accepts the last minute of the day', () => {
  // Arrange
  const shift = ['00:00', '23:59', 0]

  // Act
  const workedMinutes = calculateWorkedMinutes(...shift)

  // Assert
  assert.equal(workedMinutes, 1439)
})

for (const [start, end] of [['08:00', '08:00'], ['17:00', '08:00'], ['23:00', '01:00']]) {
  test('rejects zero, reversed or overnight shift ' + start + '-' + end, () => {
    // Arrange
    const breakMinutes = 0

    // Act
    const calculateShift = () => calculateWorkedMinutes(start, end, breakMinutes)

    // Assert
    assert.throws(calculateShift)
  })
}

for (const value of ['', '8:00', '24:00', '12:60', 'aa:bb', '08:00:00', ' 08:00']) {
  test('rejects invalid time ' + JSON.stringify(value), () => {
    // Arrange
    const breakMinutes = 0

    // Act
    const calculateWithInvalidStart = () => calculateWorkedMinutes(value, '17:00', breakMinutes)
    const calculateWithInvalidEnd = () => calculateWorkedMinutes('08:00', value, breakMinutes)

    // Assert
    assert.throws(calculateWithInvalidStart)
    assert.throws(calculateWithInvalidEnd)
  })
}

for (const value of [-1, 0.5, 60, 61, NaN, Infinity]) {
  test('rejects invalid break ' + value, () => {
    // Arrange
    const shift = ['08:00', '09:00', value]

    // Act
    const calculateShift = () => calculateWorkedMinutes(...shift)

    // Assert
    assert.throws(calculateShift)
  })
}

test('allows break one minute shorter than shift', () => {
  // Arrange
  const shift = ['08:00', '09:00', 59]

  // Act
  const workedMinutes = calculateWorkedMinutes(...shift)

  // Assert
  assert.equal(workedMinutes, 1)
})

test('formats zero, partial hours and summed time', () => {
  // Arrange
  const zeroMinutes = 0
  const partialHourMinutes = 71
  const summedMinutes = 1500

  // Act
  const zero = formatMinutes(zeroMinutes)
  const partial = formatMinutes(partialHourMinutes)
  const summed = formatMinutes(summedMinutes)

  // Assert
  assert.equal(zero, '0 h 0 min')
  assert.equal(partial, '1 h 11 min')
  assert.equal(summed, '25 h 0 min')
})
