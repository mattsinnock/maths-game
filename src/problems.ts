export interface AdditionProblem {
  kind: 'addition'
  a: number
  b: number
  sum: number
}

export interface SubtractionProblem {
  kind: 'subtraction'
  a: number
  b: number
  diff: number
}

export type Problem = AdditionProblem | SubtractionProblem

export function targetValue(problem: Problem): number {
  return problem.kind === 'addition' ? problem.sum : problem.diff
}

export function generateAddition(maxSum: number): AdditionProblem {
  let a = 1
  let b = 1
  let sum = 2
  let attempts = 0
  do {
    a = randomInt(1, maxSum - 1)
    b = randomInt(1, maxSum - 1)
    sum = a + b
    attempts++
  } while ((sum < 2 || sum > maxSum) && attempts < 200)

  if (sum < 2 || sum > maxSum) {
    a = Math.min(3, maxSum - 2)
    b = Math.min(5, maxSum - a)
    sum = a + b
  }

  return { kind: 'addition', a, b, sum }
}

export function generateSubtraction(maxSum: number): SubtractionProblem {
  let a = 2
  let b = 1
  let diff = 1
  let attempts = 0
  do {
    a = randomInt(2, maxSum)
    b = randomInt(1, a)
    diff = a - b
    attempts++
  } while ((diff < 1 || diff > maxSum) && attempts < 200)

  return { kind: 'subtraction', a, b, diff }
}

export function generateProblem(
  mode: 'addition' | 'subtraction',
  maxSum: number,
): Problem {
  return mode === 'addition'
    ? generateAddition(maxSum)
    : generateSubtraction(maxSum)
}

function randomInt(min: number, max: number): number {
  return Math.floor(Math.random() * (max - min + 1)) + min
}

export function problemLabel(problem: Problem): string {
  if (problem.kind === 'addition') {
    return `${problem.a} + ${problem.b}`
  }
  return `${problem.a} − ${problem.b}`
}
